// Everything made of plastic: the part shapes, the brick shapes and the real-world rare things.
import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Edges that turn away from you catch the sky, so machines and trees stand out from what is behind them
export const plastic = new T.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: 0, envMapIntensity: .46 })
plastic.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lamp;varying float vLamp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp=lamp;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLamp;').replace('#include <opaque_fragment>', `#ifdef USE_FOG
  outgoingLight+=pow(sky[1],vec3(2.2))*(.12+diffuseColor.rgb)*.6*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=vLamp*sky[13].x*vec3(1.7,.95,.35);
  #endif
  #include <opaque_fragment>`) } // lamp: a window, lit after dark. Shapes without one read 0
export const tinted = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: 0, envMapIntensity: .42 }) // for instances, coloured one by one

export const hull = plastic.clone(); hull.onBeforeCompile = s => { plastic.onBeforeCompile(s); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=.5;') }; hull.customProgramCacheKey = () => 'hull' // machines and planes: the .5 tells painter() in sky.js to draw a dark line round them

const tint = (g, c) => {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); c = new T.Color(c)
  const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3)
  return g.setAttribute('color', new T.BufferAttribute(a, 3))
}
const box = (w, h, d, c, x = 0, y = 0, z = 0, r = .05) => tint(new RoundedBoxGeometry(w, h, d, 1, r), c).translate(x, y, z)
const cyl = (r1, r2, h, c, x = 0, y = 0, z = 0, axis = 'y', n = 14) => { const g = new T.CylinderGeometry(r1, r2, h, n); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); return tint(g, c).translate(x, y, z) }
const ball = (r, c, x, y, z) => tint(new T.SphereGeometry(r, 14, 10), c).translate(x, y, z)
const PITCH = 1 / 3, nub = (c, x, y, z) => cyl(.1, .1, .075, c, x, y + .0375, z, 'y', 10)
const stud = (c, x = 0, y = .49, z = 0) => mergeGeometries([-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => nub(c, x + i * PITCH, y, z + j * PITCH)))) // the nine studs on top of a cell
const wall = c => [box(1 - .012, .238, 1 - .012, c, 0, -.375, 0, .022), box(PITCH * 2 - .012, .238, .988, c, -PITCH / 2, -.125, 0, .022), box(PITCH - .012, .238, .988, c, PITCH, -.125, 0, .022), box(.988, .238, PITCH * 2 - .012, c, 0, .125, PITCH / 2, .022), box(.988, .238, PITCH - .012, c, 0, .125, -PITCH, .022), box(PITCH - .012, .238, .988, c, -PITCH, .375, 0, .022), box(PITCH * 2 - .012, .238, .988, c, PITCH / 2, .375, 0, .022)] // four courses, joints staggered

const DARK = 0x262b33, GREY = 0x8d97a3, PALE = 0xdfe5ea, GOLD = 0xe9a21b, FIRE = 0xff7a1a
const wheel = (r, w, hub) => [cyl(r, r, w, 0x1d2026, 0, 0, 0, 'x', 20), cyl(r * .62, r * .62, w + .06, hub, 0, 0, 0, 'x'), cyl(r * .22, r * .22, w + .16, DARK, 0, 0, 0, 'x', 8), ...Array.from({ length: 10 }, (_, i) => box(w + .04, .16, .2, 0x2c3038, 0, r - .02, 0, .02).rotateX(i * Math.PI / 5))]
const cell = c => [...wall(c), stud(c)]
// shape: c is the paint. hp, mass, cost in bricks. note: what the parts tray says
export const PARTS = {
  seat: { name: 'Cockpit', hp: 14, mass: 1, cost: 0, shape: c => [box(.988, .238, .988, c, 0, -.375, 0, .022), box(PITCH * 2 - .012, .238, .988, c, -PITCH / 2, -.125, 0, .022), box(PITCH - .012, .238, .988, c, PITCH, -.125, 0, .022), ...[.125, .375, .625].map(y => box(.988, .238, .2, c, 0, y, .4, .022)), ...[-1, 0, 1].map(x => nub(c, x * PITCH, .74, .4)), ...[-.4, .4].map(x => box(.18, .238, .7, c, x, .125, 0, .022)), box(.8, .07, .07, PALE, 0, .2, -.44), cyl(.25, .34, .52, FIRE, 0, .28, .04), cyl(.07, .07, .4, FIRE, -.33, .32, -.12, 'z', 8), cyl(.07, .07, .4, FIRE, .33, .32, -.12, 'z', 8), ball(.31, 0xf3d3a8, 0, .78, .04), cyl(.325, .325, .18, DARK, 0, .81, .03, 'y', 20), box(.36, .15, .08, 0x67d3e8, 0, .81, -.29, .03), cyl(.025, .025, .3, DARK, 0, 1.18, .04, 'y', 6), ball(.065, FIRE, 0, 1.35, .04)] },
  frame: { name: 'Brick', hp: 3, mass: .6, cost: 1, note: 'Light and cheap', shape: cell },
  heavy: { name: 'Armour', hp: 9, mass: 1.8, cost: 3, note: 'Takes a beating', shape: c => [...wall(c), box(1.03, .2, 1.03, GREY, 0, -.375), box(1.03, .2, 1.03, GREY, 0, .375), stud(GREY)] },
  slope: { name: 'Slope', hp: 3, mass: .4, cost: 1, note: 'Looks fast', turns: true, shape: c => [0, 1, 2, 3].flatMap(i => [box(.988, .238, 1 - i * .25 - .012, c, 0, -.375 + i * .25, i * .125, .022), ...i < 3 ? [-1, 0, 1].map(x => nub(c, x * PITCH, -.255 + i * .25, -.375 + i * .25)) : [-1, 0, 1].map(x => nub(c, x * PITCH, .495, .375))]) },
  wheel: { name: 'Wheel', hp: 4, mass: .5, cost: 2, r: .58, wheels: 1, spin: true, note: 'Lose one and you limp', shape: c => wheel(.58, .7, c) },
  bigwheel: { name: 'Big wheel', hp: 7, mass: 1, cost: 4, r: .92, wheels: 2, spin: true, note: 'Carries heavy builds', shape: c => wheel(.92, .86, c) },
  engine: { name: 'Engine', hp: 5, mass: 1.4, cost: 4, power: 2, note: 'More speed', shape: c => [box(.985, .6, .985, DARK, 0, -.19), ...[-.25, .25].flatMap(x => [-.24, .1].map(z => cyl(.15, .15, .4, PALE, x, .24, z))), cyl(.1, .13, .5, GREY, .3, .25, .4), cyl(.1, .13, .5, GREY, -.3, .25, .4), box(1.01, .14, 1.01, c, 0, -.1)] },
  cannon: { name: 'Cannon', hp: 4, mass: .9, cost: 3, gun: { dmg: 2.2, wait: .42, kick: .5 }, note: 'Slow, hits hard', shape: c => [box(.985, .5, .985, c, 0, -.24), cyl(.34, .4, .34, GREY, 0, .14, .1), cyl(.17, .17, 1.3, DARK, 0, .26, -.5, 'z'), cyl(.24, .24, .24, GREY, 0, .26, -1.08, 'z')] },
  gatling: { name: 'Gatling', hp: 4, mass: 1, cost: 4, gun: { dmg: .75, wait: .11, kick: .1 }, note: 'Fast, light hits', shape: c => [box(.985, .5, .985, c, 0, -.24), box(.5, .46, .6, GREY, 0, .2, .1), ...[0, 1, 2, 3, 4].map(i => cyl(.07, .07, 1.05, DARK, Math.cos(i * 1.257) * .16, .24 + Math.sin(i * 1.257) * .16, -.55, 'z', 6)), cyl(.27, .27, .12, c, 0, .24, -.9, 'z')] },
  jets: { name: 'Jump jets', hp: 4, mass: .7, cost: 3, jets: 1, note: 'Hold to lift off', shape: c => [box(.985, .5, .985, c, 0, .24), stud(c), ...[-.25, .25].map(x => cyl(.18, .27, .5, DARK, x, -.24)), ...[-.25, .25].map(x => cyl(.2, .2, .06, FIRE, x, -.49))] },
  wing: { name: 'Wing', hp: 3, mass: .3, cost: 2, wings: 1, note: 'Glide further', side: true, shape: c => [box(.985, .4, .985, c), ...[0, 1, 2, 3].map(i => box(.52, .15, .92, c, .75 + i * .53, .05, 0, .02)), ...[0, 1, 2, 3, 4, 5].flatMap(i => [-1, 0, 1].map(j => nub(c, .67 + i * PITCH, .125, j * .28))), box(.7, .14, .6, PALE, 2.6, .05, .12)] },
  ram: { name: 'Ram', hp: 8, mass: 1.1, cost: 3, ram: 1, note: 'Drive into things', shape: c => [box(.985, .985, .5, c, 0, 0, .24), ...[[-.25, -.22], [.25, -.22], [0, .24]].map(([x, y]) => tint(new T.ConeGeometry(.2, .8, 10).rotateX(-Math.PI / 2), PALE).translate(x, y, -.35))] },
  dish: { name: 'Scanner', hp: 2, mass: .3, cost: 3, scan: 1, note: 'Points at rare things', shape: c => [box(.985, .4, .985, c, 0, -.29), cyl(.06, .06, .5, GREY, 0, .1), tint(new T.SphereGeometry(.42, 14, 6, 0, 6.3, 0, 1.2), PALE).rotateX(2.2).translate(0, .62, .1), ball(.08, FIRE, 0, .5, -.22)] },
  rocket: { name: 'Rocket', hp: 10, mass: 1.6, cost: 6, rocket: 1, power: 1, trophy: true, note: 'Gets you off the planet', shape: c => [cyl(.44, .44, .9, PALE, 0, 0, -.05, 'z', 18), cyl(.46, .46, .16, c, 0, 0, -.25, 'z', 18), cyl(.46, .46, .16, c, 0, 0, .15, 'z', 18), cyl(.5, .26, .55, DARK, 0, 0, .66, 'z', 18), cyl(.4, .4, .05, FIRE, 0, 0, .92, 'z', 18), box(.2, .2, .7, GREY, 0, .5, 0), box(.2, .2, .7, GREY, 0, -.5, 0)] },
  hyper: { name: 'Hyperdrive', hp: 10, mass: 1.4, cost: 8, hyper: 1, trophy: true, note: 'Jumps to other stars', shape: () => [ball(.34, 0x4fe3ff, 0, 0, 0), ...[0, 1, 2].map(i => tint(new T.TorusGeometry(.62, .09, 8, 24), i ? PALE : GOLD).rotateY(i * Math.PI / 3)), box(.3, .3, .3, DARK, 0, -.55)] },
  goldgun: { name: 'Star cannon', hp: 9, mass: 1.2, cost: 8, gun: { dmg: 5, wait: .34, kick: .5 }, trophy: true, note: 'Punches through legs', shape: () => [box(.985, .5, .985, GOLD, 0, -.24), box(.5, .5, .8, DARK, 0, .24, .1), ...[-.18, .18].map(x => cyl(.13, .16, 1.4, GOLD, x, .26, -.6, 'z')), ...[-.18, .18].map(x => cyl(.1, .1, .05, 0x4fe3ff, x, .26, -1.31, 'z'))] },
  goldjets: { name: 'Storm jets', hp: 8, mass: .7, cost: 8, jets: 2.6, trophy: true, note: 'Lifts nearly anything', shape: () => [box(.985, .5, .985, GOLD, 0, .24), stud(GOLD), cyl(.28, .46, .55, DARK, 0, -.24), cyl(.36, .36, .06, 0x4fe3ff, 0, -.5)] },
  goldwheel: { name: 'Comet wheel', hp: 14, mass: .8, cost: 8, r: .92, wheels: 3, power: 1, spin: true, trophy: true, note: 'Grips and drives itself', shape: () => wheel(.92, .86, GOLD) }
}
const cache = {}
export const partGeo = (t, c) => cache[t + c] ||= mergeGeometries(PARTS[t].shape(c))
export const beamGeo = (len, w, c, c2) => mergeGeometries([...Array.from({ length: Math.round(len / .4) }, (_, i, n = Math.round(len / .4)) => box(w, len / n * .97, w, i >> 1 & 1 ? c2 : c, 0, -len * (i + .5) / n, 0, .03)), cyl(w * .7, w * .7, w * 1.25, GREY, 0, 0, 0, 'x')])
export const footGeo = c => mergeGeometries([box(2.6, .8, 2.6, c, 0, .4), box(1.8, .5, 1.8, DARK, 0, 1), ...[-1, 1].flatMap(s => [-3, -2, -1, 0, 1, 2, 3].flatMap(i => [nub(c, i * .34, .8, s * 1.1), nub(c, s * 1.1, .8, i * .34)]))])

// Bricks drawn by the thousand carry no colours of their own
const lid = (r, h, x, y, z, n) => { const g = new T.CylinderGeometry(r, r, h, n, 1).toNonIndexed(); const p = g.attributes.position, keep = []; for (let i = 0; i < p.count; i += 3) if (p.getY(i) + p.getY(i + 1) + p.getY(i + 2) > -h * 1.2) keep.push(i, i + 1, i + 2) // no underside
  const o = new T.BufferGeometry(); for (const k of ['position', 'normal']) { const s = g.attributes[k], a = new Float32Array(keep.length * 3); keep.forEach((i, j) => a.set([s.getX(i), s.getY(i), s.getZ(i)], j * 3)); o.setAttribute(k, new T.BufferAttribute(a, 3)) } return o.translate(x, y, z) }
const block = (w, h, d, y = 0, open) => { let g = new T.BoxGeometry(w, h, d); if (open) g.setIndex([...g.index.array].filter((_, i) => i < 18 || i > 23)); g = g.toNonIndexed(); g.deleteAttribute('uv'); return g.translate(0, y, 0) }
const shade = list => { list.forEach((g, n) => { const p = g.attributes.position, m = g.attributes.normal, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) a.fill(n ? m.getY(i) > .5 ? 1.08 : .92 : m.getY(i) > .5 ? .86 : .96, i * 3, i * 3 + 3); g.setAttribute('color', new T.BufferAttribute(a, 3)) }); return mergeVertices(mergeGeometries(list)) } // corners are shared, so each is worked out once. Flat tops sit a little darker than their studs
export const brick1 = shade([block(.985, .985, .985), lid(.3, .2, 0, .59, 0, 8)])
export const DEEP = 2 // a column of ground: unit footprint, its top at 0, this deep
export const column = shade([block(1, 1, 1, -.5, true), lid(.3, .16 / DEEP, 0, .08 / DEEP, 0, 8)]) // one big stud, and no gaps: in big pixels small studs are lost and gaps sparkle
export const columnFar = shade([block(1, 1, 1, -.5, true)]), cloudBrick = shade([block(1, 1, 1)])
// Far off, studs are only painted on: n studs along each side of a tile, and joints between smaller bricks when it stands for several
export const painted = (n, joints) => { const m = tinted.clone(); m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position+vec3(.5,0.,.5);vF=normal;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vF;').replace('#include <color_fragment>', `#include <color_fragment>
  ${joints ? 'totalEmissiveRadiance*=pow(sky[7],vec3(2.2))*(1.-.8*sky[13].x);' : ''}
  { vec2 u=vL.xz*float(${n}),w=fwidth(u);float far=1.-smoothstep(.25,.9,max(w.x,w.y));
    {vec2 g=abs(fract(vL.xz)-.5),h=fwidth(vL.xz);vec2 k=smoothstep(.5-h*1.2-.008,vec2(.5),g)*(1.-smoothstep(.05,.3,h));if(vF.y>.5)diffuseColor.rgb*=1.-.4*max(k.x,k.y);}
    if(vF.y>.5){vec2 p=fract(u)-.5;float r=length(p),b=max(w.x,w.y)*.7+.02;float top=1.-smoothstep(.3-b,.3+b,r),rim=smoothstep(.28,.32,r)*(1.-smoothstep(.36,.46+b,r));diffuseColor.rgb*=mix(1.,1.+.22*top-.3*rim*(.6+.6*dot(p/max(r,.01),vec2(.7,.7))),far);}
    ${joints ? `vec3 q=vL*vec3(2.,2.,2.);q.xz+=.5*mod(floor(q.y+.001),2.);vec3 e=abs(fract(q)-.5),f=fwidth(q);vec3 l=smoothstep(.5-f*1.4-.018,vec3(.5),e)*(1.-smoothstep(.1,.5,f));float j=abs(vF.y)>.5?max(l.x,l.z):max(l.y,abs(vF.x)>.5?l.z:l.x);diffuseColor.rgb*=1.-.28*j;` : ''} }`) }; m.customProgramCacheKey = () => `painted${n}${joints}`; if (joints) { m.emissive.setHex(0xffffff); m.emissiveIntensity = .22 } return m }
// The sea: see-through bricks that ride up and down. swell() in planet.js is the same sum, so what floats sits on what you see
export const SEA = { t: { value: 0 }, foam: { value: new T.Color() }, glow: { value: 0 } }
const wavy = m => { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.transparent = true; m.onBeforeCompile = s => { was(s); Object.assign(s.uniforms, SEA)
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;varying float vH;varying vec3 vG;').replace('#include <begin_vertex>', `#include <begin_vertex>
  {vec3 c=instanceMatrix[3].xyz;float r=length(c);c*=${RADIUS}./r;float s=.1*sin(dot(c,vec3(.31,.17,.23))+t*1.3)+.07*sin(dot(c,vec3(-.19,.37,.29))+t*1.9)+.035*sin(dot(c,vec3(.9,-.7,.6))+t*2.7);transformed.y+=s/${DEEP}.;vH=s+r-${RADIUS}.;vG=vec3(position.xz+.5,normal.y>.5?fract(sin(dot(floor(c*3.),vec3(12.99,78.23,37.72)))*4375.85):-1.);}`)
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 foam;uniform float glow,t;varying float vH;varying vec3 vG;').replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*glow;float edge=pow(1.-saturate(dot(normal,normalize(vViewPosition))),4.);diffuseColor.a=min(1.,diffuseColor.a+edge*.3);
  {float fogD_=length(vFogP);vec3 d=vFogP/fogD_,n=transpose(mat3(viewMatrix))*normal,r=reflect(d,n);r+=sky[12]*max(0.,.05-dot(r,sky[12]));
    outgoingLight=mix(outgoingLight,skyCol(normalize(r)),(1.-glow)*.65*pow(1.-saturate(-dot(d,n)),3.)); // the sky lies on the water
    float moon=step(.5,sky[13].x),path=smoothstep(.86,1.,dot(flatten(d),flatten(moon>.5?sky[11]:sky[10])));path*=path*(1.-glow)*(1.-sky[13].y);
    if(vG.z>=0.){vec2 stud=floor(vG.xy);float id=floor(vG.z*997.+.5)/997.;float w=fract(id*7.+dot(stud,vec2(.37,.61))),tw=fract(sin((w+floor(t*2.2+w*7.)*.61)*127.1)*43758.5),top=smoothstep(.34,.28,length(fract(vG.xy)-.5)); // glints: Pixel Jet's, one to a stud
      float on=step(.994-.34*path*smoothstep(3.,28.,fogD_),tw)*max(top,smoothstep(.2,.6,fwidth(vG.x)));outgoingLight+=on*mix(pow(sky[7],vec3(2.2)),vec3(1.,.86,.55),path*(1.-moon))*(.5+1.3*path);diffuseColor.a=max(diffuseColor.a,on);}}
  #include <opaque_fragment>`).replace('#include <color_fragment>', `#include <color_fragment>
  {float k=smoothstep(.14,.5,vH);diffuseColor.rgb=mix(diffuseColor.rgb*(1.+.9*clamp(vH,-.3,.2)),foam,k*.8);diffuseColor.a=min(1.,diffuseColor.a+k*.3);}`) }; m.customProgramCacheKey = () => 'sea' + key; return m }
export const RADIUS = 100, water = wavy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .14, envMapIntensity: .7 })), waterFar = wavy(painted(1))
// Things that stand about are worked out as little cubes, laid as long bricks with staggered joints, and only the sides you can see are kept
export const BIT = .36, PANE = 0x9fe3f2
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
export function lay(cubes) { // cubes: Map of 'x,y,z' to a colour. Returns one shape, and the bricks it falls into
  const pos = [], nor = [], col = [], lamp = [], idx = [], bricks = [], used = new Set(), has = (x, y, z) => cubes.has(x + ',' + y + ',' + z), c = new T.Color(), list = [...cubes.keys()].map(k => k.split(',').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2])
  let dim = 1, lit = 0; const close = (x, y, z) => SIDES.reduce((n, [a, b, c]) => n + has(x + a, y + b, z + c), -1), shut = (f, n) => { dim = 1 - .055 * (close(...f(0)) + close(...f(n - 1))) } // corners and hollows get less light
  const quad = (p, n, k) => { k *= dim; const o = pos.length / 3; idx.push(o, o + 1, o + 2, o, o + 2, o + 3); for (const v of p) { pos.push(v[0] * BIT, v[1] * BIT, v[2] * BIT); nor.push(...n); col.push(c.r * k, c.g * k, c.b * k); lamp.push(lit) } }
  const nubs = Array.from({ length: 7 }, (_, i) => [Math.cos(i / 6 * 6.2832) * .3, Math.sin(i / 6 * 6.2832) * .3])
  for (const [x, y, z] of list) { const key = x + ',' + y + ',' + z; if (used.has(key)) continue; const color = cubes.get(key); lit = +(color === PANE); const along = y & 1 ? 0 : 2; let n = 1; const want = (x * 7 + y * 3 + z * 5 & 3) + 1; while (n < want) { const k = along ? `${x},${y},${z + n}` : `${x + n},${y},${z}`; if (cubes.get(k) !== color || used.has(k)) break; n++ } for (let i = 0; i < n; i++) used.add(along ? `${x},${y},${z + i}` : `${x + i},${y},${z}`)
    const g = .02, X = along ? 1 : n, Z = along ? n : 1, x0 = x - .5 + g, x1 = x - .5 + X - g, y0 = y + g, y1 = y + 1 - g, z0 = z - .5 + g, z1 = z - .5 + Z - g, open = f => { for (let i = 0; i < n; i++) if (!has(...f(along ? x : x + i, along ? z + i : z))) return true; return false }; c.setHex(color).multiplyScalar(.94 + ((x * 31 + y * 17 + z * 13) & 7) * .014); let shown = false
    if (open((a, b) => [a, y + 1, b])) { shown = true; shut(i => along ? [x, y + 1, z + i] : [x + i, y + 1, z], n); quad([[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [0, 1, 0], .9); for (let i = 0; i < n; i++) { const a = along ? x : x + i, b = along ? z + i : z; if (has(a, y + 1, b)) continue; const h = y1 + .2; for (let k = 0; k < 6; k++) { const [p, q] = nubs[k], [r, s] = nubs[k + 1]; quad([[a + p, y1, b + q], [a + p, h, b + q], [a + r, h, b + s], [a + r, y1, b + s]], [(p + r) * 1.7, 0, (q + s) * 1.7], .94) } for (const [i0, i1, i2, i3] of [[0, 3, 2, 1], [0, 5, 4, 3]]) quad([i0, i1, i2, i3].map(k => [a + nubs[k][0], h, b + nubs[k][1]]), [0, 1, 0], 1.08) } }
    if (y > 0 && open((a, b) => [a, y - 1, b])) { shown = true; dim = .8; quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], .9) }
    for (const s of [-1, 1]) { if (open((a, b) => along ? [a + s, y, b] : [a, y, b + s])) { shown = true; shut(i => along ? [x + s, y, z + i] : [x + i, y, z + s], n); dim *= y ? 1 : .8; if (along) quad(s > 0 ? [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]] : [[x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]], [s, 0, 0], .97); else quad(s > 0 ? [[x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]] : [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]], [0, 0, s], .97) }
      if (along ? !has(x, y, s > 0 ? z + n : z - 1) : !has(s > 0 ? x + n : x - 1, y, z)) { shown = true; shut(() => along ? [x, y, s > 0 ? z + n : z - 1] : [s > 0 ? x + n : x - 1, y, z], 1); dim *= y ? 1 : .8; if (along) quad(s > 0 ? [[x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]] : [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]], [0, 0, s], .97); else quad(s > 0 ? [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]] : [[x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]], [s, 0, 0], .97) } }
    if (shown) for (let i = 0; i < n; i++) bricks.push([(along ? x : x + i) * BIT, (y + .5) * BIT, (along ? z + i : z) * BIT, color]) }
  const g = new T.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('lamp', new T.Float32BufferAttribute(lamp, 1)); return { geo: g, bricks }
}

// Rare things are real: metal, print and glass from a world where people are giants
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t }
const steel = o => new T.MeshPhysicalMaterial({ color: 0xd8dce0, metalness: 1, roughness: .3, envMapIntensity: 1.3, ...o })
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }
const noise = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '20,25,30'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 14, 1) } }

function seal() { // a squeezed aluminium tube, lying along x: the cap at +x, the crimp at -x
  const g = new T.Group(), L = 5.2, R = 1, SEG = 64, RING = 40, pos = [], uv = [], idx = []
  for (let i = 0; i <= RING; i++) { const u = i / RING, flat = T.MathUtils.smoothstep(u, .35, 1) // round at the shoulder, flat at the crimp
    for (let j = 0; j <= SEG; j++) { const a = j / SEG * Math.PI * 2, ry = R * (1 - flat * .95), rz = R * (1 + flat * .5), dent = .075 * Math.sin(u * 17 + Math.cos(a) * 3) * Math.sin(a * 2 + u * 5) * Math.sin(u * Math.PI)
      const thumb = -.26 * Math.exp(-((u - .55) ** 2) / .012 - (a - Math.PI / 2 - .25) ** 2 / .3) // where someone squeezed it
      pos.push(L / 2 - u * L, Math.sin(a) * (ry + dent + thumb), Math.cos(a) * (rz + dent)); uv.push(1 - u, j / SEG); if (i < RING && j < SEG) { const k = i * (SEG + 1) + j; idx.push(k, k + SEG + 1, k + 1, k + 1, k + SEG + 1, k + SEG + 2) } } }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); b.setIndex(idx); b.computeVertexNormals()
  const print = canvas(2048, 1024, (c, w, h) => {
    c.fillStyle = '#c3c8cc'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f1e6'; c.fillRect(150, 0, 1720, h)
    const face = y => { c.save(); c.translate(0, y); c.fillStyle = '#12324a'; c.fillRect(150, 0, 1720, 300); c.fillStyle = '#e8501c'; c.fillRect(150, 300, 1720, 26); c.fillStyle = '#fff'; c.font = '900 190px Archivo,Arial,sans-serif'; c.fillText('SPACE SEAL', 250, 215); c.fillStyle = '#12324a'; c.font = '700 44px Archivo,Arial,sans-serif'; c.fillText('Clear vacuum-grade adhesive', 250, 395); c.font = '500 32px Arial'; c.fillText('Bonds cockpits, hatches and helmets', 250, 440); c.font = '700 40px Arial'; c.fillText('40 ml  1.35 fl oz', 1430, 395); c.restore() }
    face(0); face(512) // printed twice, so one of them always faces up
    for (let i = 0, x = 1500; i < 40; i++) { const k = 2 + (i * 7 % 5) * 2; c.fillStyle = '#111'; c.fillRect(x, 415, k, 70); x += k + 3 + i * 3 % 5 }
    c.fillStyle = '#c3c8cc'; for (let i = 0; i < 90; i++) { c.globalAlpha = .75; c.beginPath(); c.ellipse(150 + Math.random() * 1720, Math.random() * h, Math.random() * 13, Math.random() * 3, Math.random() * 3, 0, 7); c.fill() } c.globalAlpha = 1; noise(c, w, h, 1500, .09) })
  const metal = canvas(1024, 64, (c, w, h) => { c.fillStyle = '#004cff'; c.fillRect(0, 0, w, h); c.fillStyle = '#006a00'; c.fillRect(75, 0, 860, h) }); metal.colorSpace = T.NoColorSpace // green: roughness, blue: metal
  g.add(mesh(b, new T.MeshPhysicalMaterial({ map: print, metalnessMap: metal, roughnessMap: metal, metalness: 1, roughness: 1, clearcoat: .35, clearcoatRoughness: .3, envMapIntensity: 1.2, side: T.DoubleSide })))
  g.add(mesh(new T.LatheGeometry([[1, 0], [.97, .1], [.5, .42], [.42, .46], [.42, .62]].map(p => new T.Vector2(...p)), 48).rotateZ(-Math.PI / 2), steel({ roughness: .25, side: T.DoubleSide }), L / 2))
  for (let i = 0; i < 3; i++) g.add(mesh(new RoundedBoxGeometry(.2, .16 + i * .05, 3, 2, .05), steel({ roughness: .38 }), -L / 2 + .06 - i * .17)) // the crimp, folded over
  const cap = new T.Shape(), n = 72; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, r = .6 + (i % 2 ? .035 : 0); cap[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) }
  g.add(mesh(new T.ExtrudeGeometry(cap, { depth: 1, bevelSize: .05, bevelThickness: .07, bevelSegments: 3, curveSegments: 1 }).rotateY(Math.PI / 2), new T.MeshPhysicalMaterial({ color: 0xe8501c, roughness: .42, clearcoat: .25 }), L / 2 + .58))
  const glue = new T.MeshPhysicalMaterial({ color: 0xfff6dc, roughness: .04, clearcoat: 1, transparent: true, opacity: .62, envMapIntensity: 1.6 }); for (const [x, y, z, r] of [[L / 2 + .52, -.38, .3, .2], [L / 2 + .5, -.62, .34, .13]]) g.add(mesh(new T.SphereGeometry(r, 20, 14).scale(1, 1.3, 1), glue, x, y, z))
  return g
}
function battery() { // one double-A cell, lying along x
  const g = new T.Group(), wrap = canvas(1024, 512, (c, w, h) => { c.fillStyle = '#16181b'; c.fillRect(0, 0, w, h); const k = c.createLinearGradient(700, 0, 1024, 0); k.addColorStop(0, '#b0683a'); k.addColorStop(.5, '#e0a070'); k.addColorStop(1, '#a85f33'); c.fillStyle = k; c.fillRect(720, 0, 304, h); for (const y of [0, 256]) { c.fillStyle = '#fff'; c.font = '900 96px Archivo,Arial,sans-serif'; c.fillText('VOLTMOOR', 90, y + 120); c.font = '600 30px Arial'; c.fillText('AA  LR6  1.5 V  alkaline', 94, y + 172); c.font = '900 110px Arial'; c.fillText('+', 900, y + 140) } noise(c, w, h, 700, .1) })
  const m = new T.MeshPhysicalMaterial({ map: wrap, metalness: .55, roughness: .3, clearcoat: .7, clearcoatRoughness: .15 }), tube = new T.CylinderGeometry(1, 1, 6, 56, 1, true).rotateZ(-Math.PI / 2), uv = tube.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), 1 - uv.getX(i)); g.add(mesh(tube, m))
  g.add(mesh(new T.CylinderGeometry(.96, 1, .14, 48).rotateZ(-Math.PI / 2), steel(), 3.05), mesh(new T.CylinderGeometry(.33, .36, .4, 32).rotateZ(-Math.PI / 2), steel({ roughness: .18 }), 3.28), mesh(new T.CylinderGeometry(.9, .9, .1, 48).rotateZ(-Math.PI / 2), steel(), -3.03)); return g
}
function marble() {
  const swirl = canvas(1024, 512, (c, w, h) => { c.fillStyle = '#bfe6e2'; c.fillRect(0, 0, w, h); for (let k = 0; k < 7; k++) { c.strokeStyle = ['#0f6f86', '#f08a24', '#ffffff', '#0b3b57'][k % 4]; c.lineWidth = 16 + k * 9; c.globalAlpha = .75; c.beginPath(); for (let x = -40; x < w + 40; x += 16) c.lineTo(x, k * 80 + Math.sin(x / w * 6.283 * 2 + k) * 60); c.stroke() } })
  const g = new T.Group(); g.add(mesh(new T.SphereGeometry(1.5, 48, 32), new T.MeshPhysicalMaterial({ map: swirl, roughness: .3 })), mesh(new T.SphereGeometry(1.9, 48, 32), new T.MeshPhysicalMaterial({ color: 0xe8fffb, roughness: .02, clearcoat: 1, transparent: true, opacity: .32, envMapIntensity: 2.2 }))); return g
}
function key() {
  const g = new T.Group(), b = steel({ color: 0xc79a45, roughness: .32 }), s = new T.Shape(); s.absarc(0, 0, 1.4, 0, 7); const h = new T.Path(); h.absarc(-.5, 0, .5, 0, 7); s.holes.push(h); g.add(mesh(new T.ExtrudeGeometry(s, { depth: .3, bevelSize: .06, bevelThickness: .06, curveSegments: 40 }).rotateX(Math.PI / 2), b, -2))
  const k = new T.Shape(); [[0, -.5], [4.2, -.5], [4.7, 0], [4.3, .4], [3.9, .1], [3.4, .45], [3, .1], [2.5, .45], [2, .05], [1.5, .45], [1, .2], [.6, .5], [0, .5]].forEach((p, i) => k[i ? 'lineTo' : 'moveTo'](...p)); g.add(mesh(new T.ExtrudeGeometry(k, { depth: .22, bevelSize: .04, bevelThickness: .04 }).rotateX(Math.PI / 2), b, -.8, -.04)); return g
}
export const RARE = {
  seal: { name: 'Space Seal', text: 'A real tube of glue, bigger than your car. Run it round the cockpit and no air gets out.', go: 'Seal the cockpit', make: seal },
  battery: { name: 'AA battery', text: 'A real one, still charged. It has enough kick to wake a hyperdrive.', go: 'Wire it in', make: battery },
  marble: { name: 'Glass marble', text: 'Somebody big lost this. Melted over your machine, it makes every part tougher.', go: 'Toughen every part', make: marble },
  key: { name: 'Brass key', text: 'It opens nothing here, but it winds your engines tighter.', go: 'Wind the engines', make: key }
}
