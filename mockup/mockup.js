// A mockup: the real planet and sky of Loose Bricks, drawn in Pixel Jet's pixels and flown with Pixel Jet's flight model.
// Three things keep studs readable at 360 lines: one big stud to a brick, a palette made of brick colours, and a dark line round whatever stands in front.
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { column, cloudBrick, brick1, tinted, plastic, painted, lay, BIT, DEEP, PANE } from '../bricks.js'
import { Planet, R } from '../planet.js'
import { heaven, setSky, painter, clock as hours } from '../sky.js'
import * as sfx from '../sound.js'
import { Flight, flyTo, clamp, DT } from './flight.js'

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { lerp, smoothstep } = T.MathUtils, rand = (a = 1, b = 0) => b + Math.random() * (a - b)
const a = V(), b = V(), c = V(), d = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), m4 = new T.Matrix4(), e1 = new T.Euler(0, 0, 0, 'YXZ'), tone = new T.Color(), Y = V(0, 1, 0), ZERO = new T.Matrix4().makeScale(0, 0, 0)
const S = .15 // one of Pixel Jet's units, in bricks' units

// ---------------------------------------------------------------- the picture
const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }), view = renderer.domElement; document.body.prepend(view)
renderer.toneMapping = T.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap
const scene = new T.Scene(), camera = new T.PerspectiveCamera(52, 1, .2, 9000); scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .42; scene.fog = new T.Fog(0xffffff, 60, 400)
const sun = new T.DirectionalLight(0xffe9c8, 3.3), fill = new T.HemisphereLight(0xbcdcff, 0x9a8f80, 1.4), sunDir = V(.5, .75, .35).normalize(); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 10, far: 190 }); scene.add(sun, sun.target, fill, heaven)

// The palette: every brick colour in six steps, violet in the shade and warm in the light, then Pixel Jet's own skies
const RAMP = [0xff5a1f, 0xffc42e, 0x12a08c, 0x1f6fd0, 0x1b7fd6, 0xe23b2e, 0x5fb548, 0x46a83c, 0x2e7f35, 0xe9c469, 0xf2f4f5, 0x4a5560, 0x7a4a26, 0x8d97a3, 0x9fe3f2, 0xf08a24], SHADE = new T.Color(0x241a4a), GLOW = new T.Color(0xfff3cf), COOL = new T.Color(0xd4efff)
const SKIES = 'f9f4f3 dbd2d0 e9c49b cfada1 6e9eab d18f67 a1c0c6 b39ca5 4d7792 686077 4c495d 4a3b53 375982 713649 3f3958 32496e 333045 242133 1d1a2c f3e4cf f5d6a1 cbd5db eecd9a e6c8b2 d7b5ad 9eb6bc c19da5 a089a4 7197a5 9380a1 507392 55597a 425f85 34507a 3b436d 273663 202f5b 181d39 fcc566 f6d08c dc9058 ffe9a0 fffdf5 c5cad6 3f9be8 6cb4ea 98cdf0 c4e4f6 2f7fcb 5aa6e6 84bfec aed6f2 dcebf2'
const lut = (() => { const list = SKIES.split(' ').map(h => parseInt(h, 16)).flatMap(h => [h >> 16, h >> 8 & 255, h & 255])
  for (const h of RAMP) for (const k of [-.72, -.48, -.24, 0, .25, .5]) { tone.setHex(h).lerp(k < 0 ? SHADE : tone.b > tone.r * 1.5 ? COOL : GLOW, Math.abs(k)); const n = tone.getHex(); list.push(n >> 16, n >> 8 & 255, n & 255) }
  const N = 40, px = new Uint8Array(N ** 3 * 4), k = 255 / (N - 1); for (let z = 0, n = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, n += 4) { let best = 1e9, o = 0; for (let i = 0; i < list.length; i += 3) { const r = x * k - list[i], g = y * k - list[i + 1], u = z * k - list[i + 2], m = r * r + 1.6 * g * g + .8 * u * u; if (m < best) { best = m; o = i } } px[n] = list[o]; px[n + 1] = list[o + 1]; px[n + 2] = list[o + 2]; px[n + 3] = 255 }
  const t = new T.Data3DTexture(px, N, N, N); t.needsUpdate = true; return t })()
const target = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(8, 8) }), page = new T.Scene(), flatCam = new T.Camera(), tile = { value: 0 }
page.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: target.texture }, z: { value: target.depthTexture }, lut: { value: lut }, tile }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `precision highp sampler3D;uniform sampler2D t,z;uniform sampler3D lut;uniform float tile;
  float bayer(vec2 f){ivec2 p=ivec2(f);int x=p.x&3,y=p.y&3,q=x^y;return float(((q&1)<<3)|((y&1)<<2)|(q&2)|((y&2)>>1))/16.+.03;}
  ivec2 in_(ivec2 p){return clamp(p,ivec2(0),textureSize(t,0)-1);}
  float far(ivec2 p){return .2*9000./(9000.-texelFetch(z,in_(p),0).r*(9000.-.2));}
  float jet(ivec2 p){return step(abs(texelFetch(t,in_(p),0).a-.5),.02);} // the plane writes alpha .5
  void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);vec2 cell=gl_FragCoord.xy;vec3 c;float line=1.;
    if(tile>0.){cell=floor(gl_FragCoord.xy/tile);p=ivec2(cell)*3;c=vec3(0.);for(int i=0;i<9;i++)c+=min(texelFetch(t,in_(p+ivec2(i%3,i/3)),0).rgb,2.)/9.;}
    else{c=texelFetch(t,p,0).rgb;float d=far(p),n=min(min(far(p+ivec2(1,0)),far(p-ivec2(1,0))),min(far(p+ivec2(0,1)),far(p-ivec2(0,1))));
      line=1.-.45*smoothstep(.12,.3,(d-n)/n)*(1.-smoothstep(30.,80.,n));
      if(jet(p)<.5&&jet(p+ivec2(1,0))+jet(p-ivec2(1,0))+jet(p+ivec2(0,1))+jet(p-ivec2(0,1))>0.)line=.12;}
    gl_FragColor=vec4(c*line,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    c=gl_FragColor.rgb+(bayer(cell)-.5)*(tile>0.?.02:.045);c=texelFetch(lut,ivec3(clamp(c,0.,1.)*39.+.5),0).rgb;
    if(tile>0.){vec2 f=fract(gl_FragCoord.xy/tile)-.5;float l=length(f),e=1.5/tile;c*=1.+.13*smoothstep(.31+e,.31,l)-.3*smoothstep(.31-e,.33,l)*smoothstep(.47,.36,l)*step(.05,dot(f,vec2(.7,-.7)))+.2*smoothstep(.31-e,.31,l)*smoothstep(.33+e,.33,l)*step(.1,dot(f,vec2(-.7,.7)));c*=1.-.35*step(.5-1./tile,max(abs(f.x),abs(f.y)));}
    gl_FragColor=vec4(c,1.);
  }` })))
page.children[0].frustumCulled = false
const smooth = painter(renderer, 4), LOOKS = ['Pixel', 'Studs', 'Smooth']; let look = 0
// One big stud a brick for the pixel looks. Smooth keeps the four small ones the game has now
const small = { ...column.attributes }, big = brick1.clone().attributes, oneStud = painted(1); { const p = big.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) < .4925 + 1e-4 ? p.getY(i) - .4925 : (p.getY(i) - .49) / .2 * .16 / DEEP); for (const o of [p, cloudBrick.attributes.position]) for (let i = 0; i < o.count; i++) for (const k of ['X', 'Y', 'Z']) if ((k !== 'Y' || o !== p) && Math.abs(o['get' + k](i)) > .49) o['set' + k](i, Math.sign(o['get' + k](i)) * .5) } // no gaps: without smoothing they sparkle
function fit() {
  const w = innerWidth, h = innerHeight, s = Math.min(w, h * 16 / 9 < w ? h * 16 / 9 : w) / 640, k = h > w ? w / 360 : s, W = Math.round(w / k), H = Math.round(h / k)
  view.className = look < 2 ? 'px' : ''; tile.value = look === 1 ? 8 : 0; renderer.setPixelRatio(look === 2 ? Math.min(devicePixelRatio, 2) : 1)
  if (look === 1) { const n = Math.ceil(W / 3), m = Math.ceil(H / 3); target.setSize(n * 3, m * 3); renderer.setSize(n * 8, m * 8, false) } else { target.setSize(W, H); look ? renderer.setSize(w, h, false) : renderer.setSize(W, H, false) }
  camera.aspect = w / h; for (const k in small) column.setAttribute(k, (look === 2 ? small : big)[k])
}
const draw = () => { if (look === 2) return smooth(scene, camera); renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(page, flatCam) }

// ---------------------------------------------------------------- the planet, with a runway
const here = new Planet({ name: 'Tansy', seed: 11, pal: 'green', at: V(), i: 0 }), N = 240
{ // the runway runs along the top of the planet's cube, so its bricks are square to it. toDir in planet.js, for that one face
  const Q = Math.PI / 4; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + .5) * 2 / N - 1, v = (j + .5) * 2 / N - 1, x = Math.abs(v * Q * R), z = Math.abs(u * Q * R), n = 2 * N * N + j * N + i, k = smoothstep(Math.max((x - 4) / 6, (z - 30) / 26), 0, 1); if (k >= 1) continue; const wet = here.bed[n] < 0
    here.bed[n] = here.level_[n] = Math.round(lerp(4, Math.max(here.bed[n], 1), k)); if (wet) here.shade[n] = here.look.shore[n & 1]; if (k === 0) here.shade[n] = x > 3.2 ? 0xf2f4f5 : x < .4 && (i >> 2) % 2 ? 0xffc42e : (i >> 1) + (j >> 1) & 1 ? 0x5a6570 : 0x646f7a } }
scene.add(here.group); here.wake(); here.halo.visible = false
for (const o of [...here.props]) if (o.at.y > 0 && Math.abs(o.at.z) < 48 && Math.abs(o.at.x) < 9) here.smash(o, () => {})
for (const k of here.kinds) if (k.small) k.list = k.list.filter(o => o.at.y < 0 || Math.abs(o.at.z) > 34 || Math.abs(o.at.x) > 5)

// ---------------------------------------------------------------- planes, one stud to a cube
const ORANGE = 0xff5a1f, WHITE = 0xf2f4f5, INK = 0x39434f, GREY = 0x8d97a3, SUN = 0xffc42e, TEAL = 0x12a08c, RED = 0xe23b2e
const paint = plastic.clone(); paint.onBeforeCompile = s => { plastic.onBeforeCompile(s); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=.5;') }; paint.customProgramCacheKey = () => 'plane'
const cubes = draw => { const m = new Map(), box = (x0, x1, y0, y1, z0, z1, col) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (const s of [1, -1]) m.set(`${x * s},${y},${z}`, col) }; draw(box); return lay(m) }
const KINDS = [
  { name: 'Jet', spec: {}, guns: 2.5, body: box => { // Pixel Jet's Su-27
    box(0, 0, 2, 2, -10, -8, INK); box(0, 0, 2, 3, -7, -7, WHITE); box(0, 1, 2, 3, -6, 5, ORANGE); box(0, 1, 2, 2, -6, 5, WHITE); box(0, 0, 4, 4, -6, -6, INK); box(0, 0, 4, 4, -5, -3, PANE); box(0, 0, 4, 4, -2, 2, ORANGE)
    box(2, 2, 1, 2, -1, 6, INK); box(2, 2, 3, 3, 0, 6, ORANGE); box(2, 2, 1, 2, 7, 7, SUN); box(0, 0, 2, 3, 6, 8, ORANGE)
    for (let z = -2; z <= 4; z++) { const w = Math.min(9, 3 + (z + 2) * 2); box(3, w, 2, 2, z, z, z > 2 ? WHITE : ORANGE) } box(9, 9, 2, 2, 3, 5, INK); box(3, 5, 2, 2, 7, 8, WHITE); box(5, 5, 2, 2, 9, 9, ORANGE); box(3, 3, 4, 5, 5, 7, ORANGE); box(3, 3, 6, 7, 6, 8, WHITE) } },
  { name: 'Prop', spec: { thrust: .85, slow: .75, prop: true, sit: .1 }, guns: 4.5, prop: -8, body: box => { // Pixel Jet's P-51D
    box(0, 0, 2, 4, -7, -7, SUN); box(0, 1, 2, 4, -6, -4, SUN); box(0, 1, 2, 4, -3, 2, TEAL); box(0, 1, 2, 2, -3, 2, WHITE); box(0, 0, 5, 5, -3, -3, INK); box(0, 0, 5, 5, -2, 0, PANE); box(0, 0, 5, 5, 1, 3, TEAL); box(0, 0, 2, 4, 3, 5, TEAL); box(0, 0, 3, 4, 6, 8, TEAL)
    box(2, 8, 2, 2, -3, -1, TEAL); box(2, 6, 2, 2, 0, 0, TEAL); box(6, 6, 2, 2, -3, 0, WHITE); box(9, 9, 2, 2, -2, -1, SUN); box(1, 3, 4, 4, 7, 8, SUN); box(0, 0, 5, 6, 7, 8, TEAL); box(0, 0, 7, 7, 8, 8, SUN) } }]
const legs = cubes(box => { box(0, 0, 1, 2, -5, -5, GREY); box(0, 0, 0, 0, -5, -5, 0x1d2026); box(3, 3, 1, 2, 2, 2, GREY); box(3, 3, 0, 0, 1, 2, 0x1d2026) }).geo, blades = cubes(box => { box(0, 0, 1, 7, 0, 0, INK) }).geo.translate(0, -4.5 * BIT, 0)
const SCALE = .5, UNIT = BIT * SCALE, ship = new T.Group(), body = new T.Group(); body.position.y = -3 * UNIT; body.scale.setScalar(SCALE); ship.add(body); scene.add(ship)
const mesh = g => { const o = new T.Mesh(g, paint); o.castShadow = o.receiveShadow = true; body.add(o); return o }, gear = mesh(legs), rotor = mesh(blades); for (const k of KINDS) { const o = cubes(k.body); k.bricks = o.bricks; k.mesh = mesh(o.geo) }

// ---------------------------------------------------------------- loose bricks, sparks and what is fired
const pool = (geo, mat, n) => { const o = new T.InstancedMesh(geo, mat, n); o.frustumCulled = false; for (let i = 0; i < n; i++) { o.setMatrixAt(i, ZERO); o.setColorAt(i, tone) } scene.add(o); return Object.assign(o, { next: 0, list: Array.from({ length: n }, () => ({ t: 0, life: 1, p: V(), v: V(), w: V(), q: new T.Quaternion(), s: 1 })) }) }
const loose = pool(brick1, tinted, 600), puffs = pool(new T.CylinderGeometry(.5, .5, .5, 8), new T.MeshBasicMaterial({ toneMapped: false }), 500); loose.castShadow = true
const toss = (o, p, v, col, s, t) => { const i = o.next++ % o.list.length, x = o.list[i]; x.t = x.life = t; x.s = s; x.still = false; x.p.copy(p); x.v.copy(v); x.q.random(); x.w.randomDirection().multiplyScalar(7); o.setColorAt(i, tone.setHex(col)); o.instanceColor.needsUpdate = true }
const spray = (p, k, up) => V().randomDirection().multiplyScalar(k * rand(1, .4)).addScaledVector(b.copy(p).normalize(), up), fire = () => [0xfff3b0, 0xffc42e, 0xff8a1f, 0xff5a1f][Math.random() * 4 | 0], pop = (p, n, k, s) => { for (let i = 0; i < n; i++) toss(puffs, p, spray(p, k, 1), fire(), rand(s * 1.4, s * .6), rand(.6, .25)) }
function stepLoose() { loose.list.forEach((o, i) => { if (!o.t) return; o.t = Math.max(0, o.t - DT); if (!o.still) { const l = o.p.length(); a.copy(o.p).divideScalar(l); o.v.addScaledVector(a, -20 * DT); o.p.addScaledVector(o.v, DT); q1.setFromAxisAngle(b.copy(o.w).normalize(), o.w.length() * DT); o.q.premultiply(q1); const g = here.top(a) + o.s / 2; if (o.p.length() < g) { o.p.setLength(g); const n = o.v.dot(a); o.v.addScaledVector(a, -n * 1.4).multiplyScalar(.6); o.w.multiplyScalar(.6); if (Math.abs(n) < 2) { o.still = true; o.q.setFromUnitVectors(Y, a) } } } loose.setMatrixAt(i, o.t ? m4.compose(o.p, o.q, b.setScalar(o.s * Math.min(1, o.t * 3))) : ZERO) }); loose.instanceMatrix.needsUpdate = true
  puffs.list.forEach((o, i) => { if (!o.t) return; o.t = Math.max(0, o.t - DT); o.p.addScaledVector(o.v, DT); puffs.setMatrixAt(i, o.t ? m4.compose(o.p, q1.setFromUnitVectors(Y, a.copy(o.p).normalize()), b.setScalar(o.s * o.t / o.life)) : ZERO) }); puffs.instanceMatrix.needsUpdate = true }
const wreck = (o, v) => { here.smash(o, (p, col) => toss(loose, p, spray(p, 5, 6).addScaledVector(v, .25), col, .36, rand(16, 9))); sfx.crumble() }
const prop = (p, r) => here.props.find(o => { const h = a.copy(p).sub(o.at).dot(o.d); return h > -1 && h < o.tall + r && a.addScaledVector(o.d, -h).length() < o.r + r })
const shots = [], bolts = new T.InstancedMesh(new T.BoxGeometry(.16, .16, 1), new T.MeshBasicMaterial({ color: 0xffe07a, toneMapped: false }), 80); bolts.frustumCulled = false; scene.add(bolts)
const rockets = [], rocketGeo = cubes(box => { box(0, 0, 1, 1, -2, 1, WHITE); box(0, 0, 1, 1, -3, -3, RED); box(1, 1, 1, 1, 1, 1, RED) }).geo.translate(0, -1.5 * BIT, 0).scale(SCALE, SCALE, SCALE)
function boom(p) { pop(p, 40, 11, .9); sfx.boom(.8); shake = Math.max(shake, clamp(24 / p.distanceTo(ship.position), 0, 1)); here.poke(p, -14, 4); for (const o of [...here.props]) if (o.at.distanceTo(p) < 5.5) wreck(o, a.copy(o.at).sub(p).multiplyScalar(4).clone()) }
function stepShots() {
  for (let i = shots.length; i--;) { const s = shots[i]; let gone = (s.t -= DT) < 0; for (let k = 0; k < 2 && !gone; k++) { s.p.addScaledVector(s.v, DT / 2); const o = prop(s.p, .3); if (o) { gone = true; pop(s.p, 3, 5, .4); if ((o.hp -= 1.5) <= 0) wreck(o, s.v) } else if (s.p.length() < here.top(a.copy(s.p).normalize())) { gone = true; pop(s.p, 3, 4, .3); here.poke(s.p, -3, 1) } } if (gone) shots.splice(i, 1) }
  shots.forEach((s, i) => bolts.setMatrixAt(i, m4.compose(s.p, q1.setFromUnitVectors(c.set(0, 0, 1), a.copy(s.v).normalize()), b.set(1, 1, 1)))); bolts.count = shots.length; bolts.instanceMatrix.needsUpdate = true
  for (let i = rockets.length; i--;) { const m = rockets[i], p = m.o.position; m.t -= DT; m.fast = Math.min(46, m.fast + 40 * DT); if (m.to && !m.to.gone) { a.copy(m.to.at).addScaledVector(m.to.d, 1.5).sub(p).normalize(); m.dir.lerp(a, 1 - Math.exp(-5 * DT)).normalize() } p.addScaledVector(m.dir, m.fast * DT); m.o.quaternion.setFromUnitVectors(a.set(0, 0, -1), m.dir); toss(puffs, p, spray(p, .6, 0), Math.random() < .5 ? fire() : WHITE, .4, .7)
    if (m.t < 0 || prop(p, .5) || p.length() < here.top(a.copy(p).normalize())) { boom(p); scene.remove(m.o); rockets.splice(i, 1) } } }

// ---------------------------------------------------------------- flying. The flight model's flat world is laid against the planet where the plane is, and rolled along under it
let kind = 0, f = new Flight(KINDS[0].spec), dead = 0, shake = 0, reload = 0, rearm = 0, target_ = null; const frame = new T.Quaternion(), nose = V(), input = {}
const spot = (x, z, o) => { const l = Math.hypot(x, z), k = l * S / R; return (l ? o.set(x / l * Math.sin(k), Math.cos(k), z / l * Math.sin(k)) : o.set(0, 1, 0)).applyQuaternion(frame) }, ground = (x, z) => (here.ground(spot(x, z, d)) - R) / S, floor = (x, z) => Math.max(ground(x, z), 0)
const out = v => v.applyQuaternion(frame).multiplyScalar(S) // the model's directions and speeds, in the planet's
function runway() { frame.setFromAxisAngle(a.set(1, 0, 0), 26 / R); f.reset(0); f.settle(0); f.pos.y = ground(0, 0) + f.spec.stand; dead = 0; ship.visible = true; snap = true; orbit.x = orbit.y = 0 }
function crash() { const wet = ground(0, 0) < 0; out(b.copy(f.vel)); const v = b.clone(); for (const [x, y, z, col] of KINDS[kind].bricks) { c.set(x, y, z).multiplyScalar(SCALE); c.y -= 3 * UNIT; toss(loose, c.applyQuaternion(ship.quaternion).add(ship.position), spray(ship.position, 5, 7).addScaledVector(v, .35), col, UNIT * 1.3, rand(9, 5)) } boom(ship.position.clone()); if (wet) sfx.splash(1); ship.visible = false; dead = 2.2; f.vel.set(0, 0, 0); say('Back to loose bricks') }
function fly() {
  if (dead) { if ((dead -= DT) <= 0) { dead = 0; const { x, z } = a.set(0, 0, -1).applyQuaternion(f.q); f.reset(floor(0, 0) + 75, Math.atan2(x, -z)); ship.visible = true; snap = true } return }
  const was = f.landed; f.landed ? f.taxi(input, ground) : f.step(input); if (was && !f.landed) { f.away = 2.5; say('Wheels up') } // half of Pixel Jet's climb: the clouds are lower here
  const { x, z } = f.pos, l = Math.hypot(x, z); if (l) frame.multiply(q1.setFromAxisAngle(a.set(z / l, 0, -x / l), l * S / (R + f.pos.y * S))).normalize(); f.pos.x = f.pos.z = 0
  if (f.pos.y > 230) { f.vel.y -= (f.pos.y - 230) * (f.vel.y > 0 ? 3 : .6) * DT; if (f.hold?.y) f.hold.y = 225 } // the air ends here
  if (f.landed) { if (ground(0, 0) < -.5) return place(), crash() } else if (f.away < .5 && f.touch(ground)) { sfx.thud(.5); shake = .25; say('Down in one piece') } else if (f.pos.y - 2.2 < floor(0, 0)) return place(), crash()
  place(); const hit = prop(ship.position, .7); if (hit) { out(b.copy(f.vel)); wreck(hit, b.multiplyScalar(3).clone()); f.vel.multiplyScalar(.9); if (f.landed) f.v *= .9; shake = Math.max(shake, .5); sfx.thud(.6) }
  // wingtips leave a line of studs in a hard turn, the burner leaves fire, and low over the sea the water gives way
  if (!f.landed && (Math.abs(f.g) > 3.6 || f.barrel > 0)) for (const s of [-1, 1]) toss(puffs, body.localToWorld(c.set(s * 9 * BIT, 2.5 * BIT, 4 * BIT)), V(), WHITE, .24, .9)
  if (!f.spec.prop && f.burn() > .15) for (const s of [-1, 1]) toss(puffs, body.localToWorld(c.set(s * 2 * BIT, 2 * BIT, 8.4 * BIT)), out(b.copy(f.vel)).multiplyScalar(.6), fire(), .16 + f.burn() * .2, .05 + f.burn() * .12)
  if (ground(0, 0) < 0 && f.pos.y < 45) { here.poke(ship.position, -f.speed * .03 * (1 - f.pos.y / 45), 1.6); if (f.pos.y < 22 && Math.random() < .6) toss(loose, c.copy(ship.position).setLength(R + .3), spray(ship.position, 2, 5), Math.random() < .5 ? WHITE : 0x1b7fd6, .2, 1.5) }
}
function place() { ship.position.copy(spot(0, 0, a)).multiplyScalar(R + f.pos.y * S); ship.quaternion.copy(frame).multiply(f.q); ship.updateMatrixWorld(); nose.set(0, 0, -1).applyQuaternion(ship.quaternion) }
function arms() {
  reload -= DT; rearm -= DT; target_ = null; if (dead) return; let best = .3; for (const o of here.props) if (o.k.name === 'house' || o.k.name === 'rock') { a.copy(o.at).sub(ship.position); if (a.length() < 60 && o.at.dot(ship.position) > R * R * .8) { const k = a.angleTo(nose); if (k < best) { best = k; target_ = o } } }
  if (input.fire && reload <= 0) { reload = .09; const g = KINDS[kind].guns; for (const s of [-1, 1]) { if (shots.length > 78) shots.shift(); const p = body.localToWorld(V(s * g * BIT, 2.5 * BIT, -5 * BIT)); shots.push({ p, v: out(V().copy(f.vel)).addScaledVector(nose, 75), t: 1 }); toss(puffs, p, out(b.copy(f.vel)), 0xfff3b0, .3, .06) } sfx.shot(.1, .5) } }
function missile() { if (dead || rearm > 0) return; rearm = .7; const o = new T.Mesh(rocketGeo, plastic); o.position.copy(ship.position).addScaledVector(nose, .5); scene.add(o); rockets.push({ o, dir: nose.clone(), fast: f.speed * S + 6, to: target_, t: 2.6 }); sfx.shot(.8) }

// ---------------------------------------------------------------- hands: Pixel Jet's keys, stick and controller
const keys = new Set(), tapped = {}, pad = { on: false, x: 0, y: 0, sliding: false, fire: false }; let t = 0, cockpit = false, sayT = 0, playing = false
const on = (p, m) => keys.has(p) - keys.has(m), say = s => { $('say').textContent = s; $('say').hidden = false; sayT = 2.2 }
const next = () => { kind = (kind + 1) % KINDS.length; f = new Flight(KINDS[kind].spec); $('plane').textContent = 'Plane: ' + KINDS[kind].name; runway() }, relook = () => { look = (look + 1) % 3; $('look').textContent = 'Look: ' + LOOKS[look]; fit() }, menu = open => { $('menu').hidden = !open; $('hud').hidden = open; $('help').hidden = open; playing = !open; if (open) sfx.engine(0, 0); keys.clear() }
const once = { KeyF: missile, KeyC: () => { cockpit = !cockpit }, KeyR: runway, KeyL: relook, KeyN: next, KeyM: () => say(sfx.toggle() ? 'Sound on' : 'Sound off'), KeyP: () => menu(true) }
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (!playing) { if (e.code === 'KeyL' && !e.repeat) relook(); return } if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return; sfx.wake(); keys.add(e.code); once[e.code]?.(); if (e.code === 'KeyA' || e.code === 'KeyD') { if (t - (tapped[e.code] ?? -9) < .28) f.startBarrel(e.code === 'KeyD' ? 1 : -1); tapped[e.code] = t } })
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear())
const touchy = () => { pad.on = true; document.body.classList.add('touch') }; if (matchMedia('(pointer:coarse)').matches) touchy(); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchy(); sfx.wake() }, true)
const hold = (el, down, move, up) => { let id = null; el.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; el.setPointerCapture(id); el.classList.add('down'); down?.(e); move?.(e) }); el.addEventListener('pointermove', e => { if (e.pointerId === id) move?.(e) }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { if (e.pointerId === id) { id = null; el.classList.remove('down'); up?.(e) } }) }
{ const o = $('stick'), REACH = 54, dz = (v, d) => { v = clamp(v, -1, 1); return Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d) }, put = (k, v) => o.style.setProperty(k, v); let ox = 0, oy = 0, down = -1e9, end = -1e9 // it starts wherever the thumb lands
  hold(o, e => { ox = e.clientX; oy = e.clientY; if (end - down < 200 && e.timeStamp - end < 250) f.startBarrel(e.clientX < o.getBoundingClientRect().left + 92 ? -1 : 1); down = e.timeStamp },
    e => { const l = Math.hypot(e.clientX - ox, e.clientY - oy) / REACH, k = Math.max(0, 1 - 1 / (l || 1)); ox += (e.clientX - ox) * k; oy += (e.clientY - oy) * k; const r = o.getBoundingClientRect(), x = (e.clientX - ox) / REACH, y = (e.clientY - oy) / REACH; pad.x = dz(x, .1); pad.y = -dz(y, .14); put('--x', ox - r.left + 'px'); put('--y', oy - r.top + 'px'); put('--dx', x * REACH + 'px'); put('--dy', y * REACH + 'px') },
    e => { end = e.timeStamp; pad.x = pad.y = 0; o.removeAttribute('style') }) }
hold($('lever'), () => { pad.sliding = true }, e => { const r = $('lever').getBoundingClientRect(); f.throttle = clamp((r.bottom - e.clientY) / r.height * 1.12 - .06, 0, 1) }, () => { pad.sliding = false }); hold($('guns'), () => { pad.fire = true }, null, () => { pad.fire = false }); hold($('missile'), missile)
const orbit = { x: 0, y: 0, idle: 9, drag: false }; let px = 0, py = 0; hold(view, e => { orbit.drag = true; px = e.clientX; py = e.clientY }, e => { orbit.x -= (e.clientX - px) * .007; orbit.y = clamp(orbit.y + (e.clientY - py) * .006, -1.2, 1); px = e.clientX; py = e.clientY }, () => { orbit.drag = false; orbit.idle = 0 })
for (const [k, g] of [['look', relook], ['plane', next], ['help', () => menu(true)]]) $(k).onclick = e => { g(); e.currentTarget.blur() }
$('go').onclick = () => { menu(false); say(pad.on ? 'Slide the bar up to take off' : 'Hold E to take off') }
let padWas = []; function hands() {
  Object.assign(input, { pitch: on('KeyS', 'KeyW'), roll: on('KeyD', 'KeyA'), yaw: on('ArrowRight', 'ArrowLeft'), throttle: clamp(on('KeyE', 'KeyQ') + on('ArrowUp', 'ArrowDown'), -1, 1), load: undefined, fire: keys.has('Space') || pad.fire })
  const g = [...navigator.getGamepads?.() || []].find(Boolean); if (g) { const z = i => { const v = g.axes[i] || 0; return Math.abs(v) > .12 ? v * Math.abs(v) : 0 }, now = g.buttons.map(o => o.pressed), hit = i => now[i] && !padWas[i]; input.roll = clamp(input.roll + z(0), -1, 1); input.pitch = clamp(input.pitch + z(1), -1, 1); input.throttle = clamp(input.throttle + (g.buttons[7]?.value || 0) - (g.buttons[6]?.value || 0), -1, 1); input.yaw = clamp(input.yaw + (now[15] || 0) - (now[14] || 0), -1, 1); input.fire ||= now[0]; if (hit(1)) f.startBarrel(g.axes[0] < -.05 ? -1 : 1); if (hit(2)) missile(); if (hit(3)) once.KeyC(); if (hit(8)) runway(); if (z(2) || z(3)) { orbit.x -= z(2) * .045; orbit.y = clamp(orbit.y + z(3) * .03, -1.2, 1); orbit.idle = 0 } padWas = now }
  if (pad.on && !input.pitch && !input.roll && !input.yaw && !dead) flyTo(f, pad.x, pad.y, input, floor) }

// ---------------------------------------------------------------- the eye: Pixel Jet's chase camera, tipped further down because a small planet's horizon is low
const rig = new T.Quaternion(), want = new T.Quaternion(), up = V(), off = V(), eye = V(); let snap = true, fov = 52, lean = 0
function watch() {
  const fast = clamp((f.speed - 90) / 150, 0, 1) + clamp((f.speed - 260) / 500, 0, 1) * .9, tall = camera.aspect < 1; fov += (52 + fast * 14 + (f.kick > 0 ? 8 : 0) - fov) * (snap ? 1 : .06); camera.fov = tall ? Math.atan(Math.tan(fov * Math.PI / 360) * 1.5) * 360 / Math.PI : fov; camera.updateProjectionMatrix()
  if (!dead) { a.set(0, 0, -1).applyQuaternion(f.q); up.set(0, 1, 0).applyQuaternion(f.q); const steep = smoothstep(Math.abs(a.y), .75, .97); off.set(0, 1, 0).lerp(up, .12 + .88 * steep); want.setFromRotationMatrix(m4.lookAt(b.set(0, 0, 0), a, off)); rig.slerp(want, snap ? 1 : 1 - Math.exp(-3.4 * DT)) }
  orbit.idle += DT; if (!orbit.drag && orbit.idle > 2) { orbit.x = Math.atan2(Math.sin(orbit.x), Math.cos(orbit.x)) * .95; orbit.y *= .95 }
  lean += (clamp(Math.sin(f.bank) * Math.max(0, Math.abs(f.g) - 1.5) * .07, -.4, .4) - lean) * .08
  const dip = Math.acos(R / (R + 2 + Math.max(0, f.pos.y) * S)), down = Math.max(.16, dip * .72), elev = clamp(down + .2 + orbit.y, -1.4, 1.4), dist = 3.4 / (tall ? .3 : .19) / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.aspect), free = Math.min(1, Math.hypot(orbit.x, orbit.y) * 2)
  if (cockpit && !dead) { eye.copy(body.localToWorld(c.set(0, 6.2 * BIT, -3 * BIT))); camera.quaternion.copy(ship.quaternion).multiply(q1.setFromEuler(e1.set(-.25, 0, 0))) }
  else { off.set(0, 0, dist).applyQuaternion(q1.setFromEuler(e1.set(-elev, orbit.x, 0))).applyQuaternion(rig).applyQuaternion(frame); eye.copy(ship.position).add(off); const l = here.top(a.copy(eye).normalize()) + .8; if (eye.length() < l) eye.setLength(l); camera.quaternion.copy(frame).multiply(rig).multiply(q1.setFromEuler(e1.set(-elev + .2 * (1 - free), orbit.x, -lean))) }
  camera.position.copy(eye); if (shake > .01) camera.position.add(b.randomDirection().multiplyScalar(shake * .2)); shake *= Math.exp(-DT * 5); camera.updateMatrixWorld(); snap = false
}
function light(first) { const e = camera.position, alt = e.length() - R; a.copy(e).normalize(); heaven.position.copy(e); scene.fog.near = 45 + alt * 4; scene.fog.far = 260 + alt * 14; const steep = sunDir.dot(a); if (steep < .45 || steep > .8) sunDir.addScaledVector(a, (steep < .45 ? 1 : -1) * (DT * 1.5 + first * 2)).normalize()
  setSky(DT, { up: a, out: 0, look: here.look, sunDir, sun, fill, scene, eye: e.length(), R, flash: 0 }); sun.target.position.copy(ship.position); sun.position.copy(ship.position).addScaledVector(sunDir, 95); fill.position.copy(a)
  here.see(e, first); for (const k of here.chunks) if (k.far) { k.old ||= k.far.material; k.far.material = look === 2 ? k.old : oneStud } }

const put = (o, p) => { b.copy(p).project(camera); o.hidden = b.z > 1 || Math.abs(b.x) > 1 || Math.abs(b.y) > 1; o.style.transform = `translate(${(b.x + 1) / 2 * innerWidth}px,${(1 - b.y) / 2 * innerHeight}px)` }
function words() { if (sayT > 0 && (sayT -= 1 / 60) <= 0) $('say').hidden = true; $('kn').textContent = Math.round(f.speed * 3); $('ft').textContent = Math.max(0, Math.round((f.pos.y - f.spec.stand - floor(0, 0)) * 3.3)); $('gas').firstChild.style.width = $('lever').firstChild.style.height = f.throttle * 100 + '%'; put($('aim'), c.copy(ship.position).addScaledVector(nose, 45)); if (dead) $('aim').hidden = true; if (target_) put($('lock'), c.copy(target_.at).addScaledVector(target_.d, 2)); else $('lock').hidden = true }
function step() {
  t += DT; if (playing) { hands(); fly(); arms(); sfx.engine(dead ? 0 : .15 + f.burn() * .85, 0) } else { orbit.x += DT * .12; orbit.idle = 0 }
  for (const k of KINDS) k.mesh.visible = k === KINDS[kind] && !(cockpit && playing); gear.visible = f.gear > 0 && !cockpit; gear.scale.y = f.gear; gear.position.y = 2.5 * BIT * (1 - f.gear); rotor.visible = !!f.spec.prop && !cockpit; rotor.position.set(0, 3.5 * BIT, -8 * BIT); rotor.rotation.z += (.1 + f.throttle) * .7
  here.waves(DT); stepShots(); stepLoose(); here.drift(DT, ship.position, (p, col) => { toss(loose, p, spray(p, 6, 2), col, .5, 2.5); sfx.click(rand(.9, .6)) }); here.drift(0, eye, () => {}); watch(); light(0)
}
let last = 0, owed = 0; const loop = now => { requestAnimationFrame(loop); if (MOCK.manual) return; owed = Math.min(.05, owed + (now - last) / 1000); last = now; if (owed < DT * .9) return; while (owed >= DT * .9) { step(); owed -= DT } words(); draw() }
const MOCK = window.MOCK = { manual: false, step, draw, words, keys, pad, hours, runway, fit, ground, floor, frame, ship, here, renderer, camera, orbit, input, once, menu, get f() { return f }, get dead() { return dead }, set look(n) { look = n; fit() } } // for tests and filming
addEventListener('resize', () => { fit(); snap = true }); hours.t = 560; fit(); runway(); place(); orbit.x = 2.6; watch(); light(1); step(); draw(); $('go').textContent = 'Fly'; $('go').disabled = false; requestAnimationFrame(loop)
