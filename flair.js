// Smoke, fire and blasts made of loose bricks, blasts that light what is near them, ribbons off the wingtips and the round map
import * as T from 'three'
import { brick1, tinted } from './bricks.js'

const V = () => new T.Vector3(), a = V(), b = V(), size = V(), turn = new T.Quaternion(), axis = V(), m = new T.Matrix4(), tone = new T.Color(), all = new T.Group(); export default all

// Each puff is one brick. It tumbles and shrinks in five steps, as if someone swapped it for a smaller one between photographs
const N = 700, puffs = Array.from({ length: N }, () => ({ t: 0 })), bricks = new T.InstancedMesh(brick1, tinted, N); let next = 0
bricks.setColorAt(0, tone); bricks.count = 0; bricks.frustumCulled = false; all.add(bricks)
const FLAME = [0xfff3b0, 0xffc42e, 0xff8a1f, 0xe23b2e, 0x39434f], BURNER = [0xfff3b0, 0xffc42e, 0xffc42e, 0xff8a1f, 0xff5a1f] // the colour at each step
// size: about how far across the puff is, halved. Big puffs are several small bricks. fire: 0 smoke, 1 flame, 2 the burner
export const smoke = (p, v, size, life, color = 0xffffff, fire = 0, wait = 0) => { const many = size > .5 ? Math.min(6, Math.ceil(size * 3)) : 1, off = size * .8, r = () => many > 1 ? (Math.random() * 2 - 1) * off : 0
  for (let i = 0; i < many; i++) Object.assign(puffs[next++ % N], { x: p.x + r(), y: p.y + r(), z: p.z + r(), u: v.x + r(), v: v.y + r(), w: v.z + r(), size: many > 1 ? .3 + Math.random() * .25 : size, life, wait, t: life, seed: Math.random() * 6, fire, color }) }
export const ring = (p, r) => { for (let i = 0; i < 24; i++) smoke(p, b.randomDirection().multiplyScalar(r * 2.5), .3, .5) } // the plane passes the speed of sound

const glow = new T.PointLight(0xff7a30, 0, 1, 1); all.add(glow) // always there, only dark: adding a light later would rebuild every shader
export function boom(p, r) { // r: about how far the fire reaches
  a.copy(p).normalize(); glow.position.copy(p).addScaledVector(a, r * .4); glow.intensity = 60 + r * 25; glow.distance = r * 7
  for (let i = 0; i < 9; i++) smoke(b.randomDirection().multiplyScalar(r * .35).add(p), V().randomDirection().multiplyScalar(r * 1.5).addScaledVector(a, r), r * (.35 + Math.random() * .35), .5 + Math.random() * .5, 0, 1)
  for (let i = 0; i < 9; i++) smoke(b.randomDirection().multiplyScalar(r * .5).add(p), V().randomDirection().multiplyScalar(r * .7).addScaledVector(a, r * .8), r * (.16 + Math.random() * .2), .9 + Math.random() * 1.1, i % 3 ? 0x8d97a3 : 0xf2f4f5, 0, .1 + Math.random() * .25) } // the fire is seen before the smoke

// Ribbons: the air off the wingtips in a hard turn, two seconds of it
const LONG = 110, ribbon = [-1, 1].map(() => { const g = new T.BufferGeometry(), idx = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(LONG * 6), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(LONG * 8).fill(1.2), 4)); for (let i = 0; i < LONG - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx)
  const o = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, fog: false })); o.frustumCulled = o.visible = false; all.add(o); return { o, pts: Array.from({ length: LONG }, () => ({ p: V(), a: 0 })) } })
let fed = false; export function tip(i, p, pull) { fed = true; const { pts } = ribbon[i], head = pts.pop(); pts.unshift(head); head.p.copy(p); head.a = pull }
export const cut = () => { for (const r of ribbon) for (const p of r.pts) p.a = 0 }

export function step(dt, eye) {
  let n = 0; const slow = Math.exp(-dt * 2)
  for (const o of puffs) { if (o.t <= 0 || (o.wait -= dt) > 0 || (o.t -= dt) <= 0) continue; const s = 1 / Math.hypot(o.x, o.y, o.z), rise = o.fire ? 0 : dt * 2.4 * s; o.u = o.u * slow + o.x * rise; o.v = o.v * slow + o.y * rise; o.w = o.w * slow + o.z * rise; o.x += o.u * dt; o.y += o.v * dt; o.z += o.w * dt
    const k = Math.floor((1 - o.t / o.life) * 5); axis.set(Math.sin(o.seed), Math.cos(o.seed), Math.sin(o.seed * 3)).normalize(); bricks.setMatrixAt(n, m.compose(a.set(o.x, o.y, o.z), turn.setFromAxisAngle(axis, o.seed + o.t * 3), size.setScalar(o.size * (1.15 - k * .17)))); bricks.setColorAt(n++, o.fire ? tone.setHex((o.fire > 1 ? BURNER : FLAME)[k]).multiplyScalar(k < 4 || o.fire > 1 ? 1.8 : 1) : tone.setHex(o.color)) }
  bricks.count = n; if (n) bricks.instanceMatrix.needsUpdate = bricks.instanceColor.needsUpdate = true
  glow.intensity *= Math.exp(-dt * 5); if (glow.intensity < .5) glow.intensity = 0
  if (!fed) for (const r of ribbon) for (const p of r.pts) p.a = p.a > .02 ? p.a * Math.exp(-dt * 3) : 0; fed = false // no plane: what is left fades
  for (const r of ribbon) { if (!(r.o.visible = r.pts.some(p => p.a > 0))) continue; const p = r.o.geometry.attributes.position, c = r.o.geometry.attributes.color
    r.pts.forEach((e, i) => { const t = i / LONG; a.subVectors(r.pts[Math.max(0, i - 1)].p, r.pts[Math.min(LONG - 1, i + 1)].p).cross(b.subVectors(eye, e.p)); const l = a.length(); a.multiplyScalar(l > 1e-5 ? (.035 + t * .06) / l : 0); p.setXYZ(i * 2, e.p.x + a.x, e.p.y + a.y, e.p.z + a.z); p.setXYZ(i * 2 + 1, e.p.x - a.x, e.p.y - a.y, e.p.z - a.z); const k = e.a * (1 - t) ** 1.2; c.setW(i * 2, k); c.setW(i * 2 + 1, k) }); p.needsUpdate = c.needsUpdate = true }
}

// The round map: the bricks of the ground about you, the way you face at the top
const SIZE = 64, REACH = 62, side = V(), dir = V()
export function radar(canvas, here, pos, fwd, blips) {
  const c = canvas.ctx ||= Object.assign(canvas, { width: SIZE, height: SIZE }).getContext('2d'), im = canvas.im ||= c.createImageData(SIZE, SIZE), px = im.data, up = a.copy(pos).normalize(), H = SIZE / 2, r = pos.length(); b.copy(fwd).addScaledVector(up, -fwd.dot(up)).normalize(); side.crossVectors(b, up); px.fill(0)
  for (let y = 0; y < SIZE; y += 2) for (let x = 0; x < SIZE; x += 2) { const u = x + 1 - H, v = H - y - 1, l = Math.hypot(u, v); if (l > H - 1) continue; const k = REACH / H / 100, h = l > H - 4 ? 0x1f262b : here.tint(dir.copy(up).addScaledVector(side, Math.tan(u * k)).addScaledVector(b, Math.tan(v * k)).normalize()); for (const o of [0, 1, SIZE, SIZE + 1]) { const n = (y * SIZE + x + o) * 4; px[n] = (h >> 16) * .8; px[n + 1] = (h >> 8 & 255) * .8; px[n + 2] = (h & 255) * .85; px[n + 3] = 255 } }
  c.putImageData(im, 0, 0); for (const [p, color, s] of blips) { dir.copy(p).normalize(); const far = dir.angleTo(up) * 100 / REACH, x = dir.dot(side), y = dir.dot(b), l = Math.hypot(x, y) || 1, k = Math.min(far, .84) * H; c.fillStyle = color; c.fillRect(Math.round(H + x / l * k - s / 2), Math.round(H - y / l * k - s / 2), s, s) }
  c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) c.fillRect(H - 1 - (i >> 1), H - 4 + i * 2, 2 + (i >> 1) * 2, 2)
}
