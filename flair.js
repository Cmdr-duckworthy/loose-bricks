// What Pixel Jet does around its planes (its src/fx.js): banded smoke and fire, blasts that light what is near them, shock shells, ribbons off the wingtips and the round map
import * as T from 'three'
import { clock } from './sky.js'

const V = () => new T.Vector3(), a = V(), b = V(), tone = new T.Color(), all = new T.Group(); export default all
const BAYER = 'float bayer(vec2 f){ivec2 p=ivec2(f);int x=p.x&3,y=p.y&3,q=x^y;return float(((q&1)<<3)|((y&1)<<2)|(q&2)|((y&2)>>1))/16.+.03;}'

// Smoke and fire are flat discs facing the camera: hard bands of colour that break up into dots, no blending
const N = 700, puffs = Array.from({ length: N }, () => ({ t: 0 })), g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2)), at = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), info = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3), col = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3), sun = { value: V() }, day = { value: 1 }; let next = 0
g.setAttribute('at', at); g.setAttribute('info', info); g.setAttribute('col', col); g.instanceCount = 0
const discs = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { sun, day }, vertexShader: 'attribute vec4 at;attribute vec3 info,col;uniform vec3 sun;varying vec2 p;varying vec3 i,c,s;void main(){p=position.xy;i=info;c=col;s=mat3(viewMatrix)*sun;vec4 m=viewMatrix*vec4(at.xyz,1.);m.xy+=p*at.w;gl_Position=projectionMatrix*m;}',
  fragmentShader: `varying vec2 p;varying vec3 i,c,s;uniform float day;${BAYER}
  void main(){float t=i.x,k=1.-t,n=atan(p.y,p.x),b=bayer(gl_FragCoord.xy),r=length(p)*(1.+(sin(n*5.+i.y)+sin(n*8.-i.y*2.)*.6)*(i.z>.5?.025:.06))*1.08;if(r>1.)discard;vec3 o;
    if(i.z>1.5){o=r<.5*k?vec3(4.,3.2,2.):r<.75?vec3(3.,1.5,.35):vec3(1.8,.5,.1);if(b>k*1.6)discard;} // the burner
    else if(i.z>.5){o=r<.16*k||t<.07?vec3(3.,2.3,1.):r<.55*k?vec3(1.6,.42,.12):r<.84*k+.1?vec3(.42,.05,.08):vec3(.06,.05,.1);if(b>k*2.2-smoothstep(.75,1.,r)*.5)discard;}
    else{float l=dot(vec3(p,sqrt(max(0.,1.-r*r))),s)*.5+.5+(b-.5)*.3;o=c*(l>.62?vec3(1.05):l>.38?vec3(.55,.42,.58):vec3(.2,.15,.27))*day;if(b>k*1.7-smoothstep(.7,1.,r)*.35)discard;}
    gl_FragColor=vec4(o,1.);}` })); discs.frustumCulled = false; all.add(discs)
export const smoke = (p, v, size, life, color = 0xffffff, fire = 0, wait = 0) => { const o = puffs[next++ % N]; tone.setHex(color); Object.assign(o, { x: p.x, y: p.y, z: p.z, u: v.x, v: v.y, w: v.z, size, life, wait, t: life, seed: Math.random() * 6, fire, r: tone.r, g: tone.g, b: tone.b }) }

// A thin shell that races out from a blast, and from the plane as it passes the speed of sound
const shells = Array.from({ length: 5 }, () => { const o = new T.Mesh(new T.SphereGeometry(1, 20, 12), new T.ShaderMaterial({ side: T.DoubleSide, depthWrite: false, uniforms: { t: { value: 1 } }, vertexShader: 'varying float e;void main(){vec4 m=modelViewMatrix*vec4(position,1.);e=1.-abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `uniform float t;varying float e;${BAYER}void main(){if(bayer(gl_FragCoord.xy)>pow(e,3.)*(1.-t)*1.1)discard;gl_FragColor=vec4(1.3,1.25,1.1,1.);}` })); o.visible = false; all.add(o); return { o, r: 1 } }); let wave = 0
export const shell = (p, r) => { const s = shells[wave++ % shells.length]; s.o.position.copy(p); s.o.scale.setScalar(.1); s.r = r; s.o.material.uniforms.t.value = 0; s.o.visible = true }
const glow = new T.PointLight(0xff7a30, 0, 1, 1); all.add(glow) // always there, only dark: adding a light later would rebuild every shader
export function boom(p, r) { // r: about how far the fire reaches
  a.copy(p).normalize(); shell(p, r * 2.2); glow.position.copy(p).addScaledVector(a, r * .4); glow.intensity = 60 + r * 25; glow.distance = r * 7
  for (let i = 0; i < 9; i++) smoke(b.randomDirection().multiplyScalar(r * .35).add(p), V().randomDirection().multiplyScalar(r * 1.5).addScaledVector(a, r), r * (.35 + Math.random() * .35), .5 + Math.random() * .5, 0, 1)
  for (let i = 0; i < 9; i++) smoke(b.randomDirection().multiplyScalar(r * .5).add(p), V().randomDirection().multiplyScalar(r * .7).addScaledVector(a, r * .8), r * (.3 + Math.random() * .35), 1.4 + Math.random() * 1.6, i % 3 ? 0x8a8094 : 0xd8c4bc, 0, .1 + Math.random() * .25) } // the fire is seen before the smoke

// Ribbons: the air off the wingtips in a hard turn, two seconds of it
const LONG = 110, ribbon = [-1, 1].map(() => { const g = new T.BufferGeometry(), idx = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(LONG * 6), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(LONG * 8).fill(1.2), 4)); for (let i = 0; i < LONG - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx)
  const o = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, fog: false })); o.frustumCulled = o.visible = false; all.add(o); return { o, pts: Array.from({ length: LONG }, () => ({ p: V(), a: 0 })) } })
let fed = false; export function tip(i, p, pull) { fed = true; const { pts } = ribbon[i], head = pts.pop(); pts.unshift(head); head.p.copy(p); head.a = pull }
export const cut = () => { for (const r of ribbon) for (const p of r.pts) p.a = 0 }

export function step(dt, sunDir, eye) {
  let n = 0; sun.value.copy(sunDir); day.value = 1 - clock.dark * .65; const slow = Math.exp(-dt * 2)
  for (const o of puffs) { if (o.t <= 0 || (o.wait -= dt) > 0 || (o.t -= dt) <= 0) continue; const s = 1 / Math.hypot(o.x, o.y, o.z), rise = o.fire ? 0 : dt * 2.4 * s; o.u = o.u * slow + o.x * rise; o.v = o.v * slow + o.y * rise; o.w = o.w * slow + o.z * rise; o.x += o.u * dt; o.y += o.v * dt; o.z += o.w * dt
    const t = 1 - o.t / o.life; at.setXYZW(n, o.x, o.y, o.z, o.size * (.45 + .55 * Math.sqrt(t))); info.setXYZ(n, t, o.seed, o.fire); col.setXYZ(n++, o.r, o.g, o.b) }
  g.instanceCount = n; discs.visible = n > 0; if (n) at.needsUpdate = info.needsUpdate = col.needsUpdate = true
  for (const s of shells) if (s.o.visible) { const u = s.o.material.uniforms.t; u.value += dt / .55; s.o.scale.setScalar(Math.max(.1, s.r * (1 - (1 - u.value) ** 2))); if (u.value >= 1) s.o.visible = false }
  glow.intensity *= Math.exp(-dt * 5); if (glow.intensity < .5) glow.intensity = 0
  if (!fed) for (const r of ribbon) for (const p of r.pts) p.a = p.a > .02 ? p.a * Math.exp(-dt * 3) : 0; fed = false // no plane: what is left fades
  for (const r of ribbon) { if (!(r.o.visible = r.pts.some(p => p.a > 0))) continue; const p = r.o.geometry.attributes.position, c = r.o.geometry.attributes.color
    r.pts.forEach((e, i) => { const t = i / LONG; a.subVectors(r.pts[Math.max(0, i - 1)].p, r.pts[Math.min(LONG - 1, i + 1)].p).cross(b.subVectors(eye, e.p)); const l = a.length(); a.multiplyScalar(l > 1e-5 ? (.035 + t * .06) / l : 0); p.setXYZ(i * 2, e.p.x + a.x, e.p.y + a.y, e.p.z + a.z); p.setXYZ(i * 2 + 1, e.p.x - a.x, e.p.y - a.y, e.p.z - a.z); const k = e.a * (1 - t) ** 1.2; c.setW(i * 2, k); c.setW(i * 2 + 1, k) }); p.needsUpdate = c.needsUpdate = true }
}

// The round map: the bricks of the ground about you, the way you face at the top
const SIZE = 64, REACH = 62, side = V(), dir = V()
export function radar(canvas, here, pos, fwd, blips) {
  const c = canvas.ctx ||= Object.assign(canvas, { width: SIZE, height: SIZE }).getContext('2d'), im = canvas.im ||= c.createImageData(SIZE, SIZE), px = im.data, up = a.copy(pos).normalize(), H = SIZE / 2, r = pos.length(); b.copy(fwd).addScaledVector(up, -fwd.dot(up)).normalize(); side.crossVectors(b, up); px.fill(0)
  for (let y = 0; y < SIZE; y += 2) for (let x = 0; x < SIZE; x += 2) { const u = x + 1 - H, v = H - y - 1, l = Math.hypot(u, v); if (l > H - 1) continue; const k = REACH / H / 100, h = l > H - 4 ? 0x1d1a2c : here.tint(dir.copy(up).addScaledVector(side, Math.tan(u * k)).addScaledVector(b, Math.tan(v * k)).normalize()); for (const o of [0, 1, SIZE, SIZE + 1]) { const n = (y * SIZE + x + o) * 4; px[n] = (h >> 16) * .8; px[n + 1] = (h >> 8 & 255) * .8; px[n + 2] = (h & 255) * .85; px[n + 3] = 255 } }
  c.putImageData(im, 0, 0); for (const [p, color, s] of blips) { dir.copy(p).normalize(); const far = dir.angleTo(up) * 100 / REACH, x = dir.dot(side), y = dir.dot(b), l = Math.hypot(x, y) || 1, k = Math.min(far, .84) * H; c.fillStyle = color; c.fillRect(Math.round(H + x / l * k - s / 2), Math.round(H - y / l * k - s / 2), s, s) }
  c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) c.fillRect(H - 1 - (i >> 1), H - 4 + i * 2, 2 + (i >> 1) * 2, 2)
}
