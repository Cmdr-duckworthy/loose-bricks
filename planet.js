// Small round planets laid out in bricks, the things that stand on them, and Pixel Jet's clouds rebuilt from bricks.
import * as T from 'three'
import { column, columnFar, cloudBrick, tinted, plastic, painted, lay, BIT, PANE, DEEP, SEA, RADIUS, water, waterFar } from './bricks.js'

export const R = RADIUS, STEP = .26, N = 240, ROCK = 40
export const detail = { fine: 19 } // how far off the studs are real ones
const CH = 15, SIZE = N / CH, Q = Math.PI / 4, { clamp, smoothstep, lerp } = T.MathUtils
const V = (x, y, z) => new T.Vector3(x, y, z), v1 = V(), v2 = V(), v3 = V(), from = V(), m4 = new T.Matrix4(), tone = new T.Color(), hue = new T.Color()
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const hash = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ Math.imul(s + 1983, 69069); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
const vn = (x, y, z, s) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), l = (y, z) => lerp(hash(X, y, z, s), hash(X + 1, y, z, s), a); return lerp(lerp(l(Y, Z), l(Y + 1, Z), b), lerp(l(Y, Z + 1), l(Y + 1, Z + 1), b), c) }
const fbm = (d, k, s, n = 4) => { let a = .5, t = 0, w = 0; for (let i = 0; i < n; i++) { t += a * vn(d.x * k + 40, d.y * k + 40, d.z * k + 40, s + i); w += a; a *= .5; k *= 2.1 } return t / w }

const FACES = [[V(1, 0, 0), V(0, 1, 0)], [V(-1, 0, 0), V(0, 0, 1)], [V(0, 1, 0), V(0, 0, 1)], [V(0, -1, 0), V(1, 0, 0)], [V(0, 0, 1), V(1, 0, 0)], [V(0, 0, -1), V(0, 1, 0)]].map(([n, a]) => ({ n, a, b: V().crossVectors(a, n) }))
const toDir = (f, u, v, o) => { const { n, a, b } = FACES[f]; return o.copy(n).addScaledVector(a, Math.tan(u * Q)).addScaledVector(b, Math.tan(v * Q)).normalize() }
const toCell = d => { let f = 0, best = -1; for (let i = 0; i < 6; i++) { const k = d.dot(FACES[i].n); if (k > best) { best = k; f = i } } const { a, b } = FACES[f]; return [f, Math.atan(d.dot(a) / best) / Q, Math.atan(d.dot(b) / best) / Q] }
const cellAt = d => { const [f, u, v] = toCell(d), k = x => clamp(Math.floor((x + 1) * N / 2), 0, N - 1); return (f * N + k(v)) * N + k(u) }
const swell = ({ x, y, z }) => { const t = SEA.t.value; return .1 * Math.sin((x * .31 + y * .17 + z * .23) * R + t * 1.3) + .07 * Math.sin((y * .37 - x * .19 + z * .29) * R + t * 1.9) + .035 * Math.sin((x * .9 - y * .7 + z * .6) * R + t * 2.7) } // the same sum as in bricks.js
function cellMatrix(f, i, j, n, r, deep, o) { // one tile of the sphere: its edges are the brick's own, so the bricks meet all the way round
  const e = 1 / n, u = (i + .5) * 2 * e - 1, v = (j + .5) * 2 * e - 1
  v1.copy(toDir(f, u + e, v, v2)).sub(toDir(f, u - e, v, v3)).multiplyScalar(r); const x = v1.clone(); v1.copy(toDir(f, u, v + e, v2)).sub(toDir(f, u, v - e, v3)).multiplyScalar(r); const z = v1; toDir(f, u, v, v2)
  return o.makeBasis(x, v3.copy(v2).multiplyScalar(deep), z).setPosition(v2.multiplyScalar(r))
}

export const PALS = {
  green: { home: true, sky: 0x3f9be8, haze: 0xcfeaf6, cloud: 0xffffff, sea: [0x1673c9, 0x1b7fd6], shore: [0xf0cf7a, 0xe9c469], low: [0x46a83c, 0x55b848, 0x3c9a35], high: [0x2e7f35, 0x398c3d], peak: [0xf4f6f7, 0xe4eaee], props: ['tree', 'tree', 'pine', 'rock', 'house'], leaf: [0x2f8f3a, 0x67b83f, 0xf08a24] },
  ember: { sky: 0xd9682e, haze: 0xffd3a0, cloud: 0x6a5f5c, foam: 0xffe07a, sea: [0xff7a12, 0xffa01f], shore: [0x3a3536, 0x443e3f], low: [0xa8412a, 0xb84c2f, 0x99391f], high: [0x6f2f27, 0x7d372c], peak: [0x2b2a2d, 0x363438], props: ['spire', 'rock', 'cactus', 'rock', 'house'], leaf: [0xffb02e, 0xe3532a] },
  ice: { sky: 0x7fc4e6, haze: 0xf0fbff, cloud: 0xffffff, sea: [0x5fd0e0, 0x74dbe8], shore: [0xdff2f7, 0xcfe9f1], low: [0xf6fafc, 0xe9f2f6, 0xffffff], high: [0xa9cfe0, 0x9ac3d6], peak: [0x3f7fa6, 0x4a8cb3], props: ['pine', 'spire', 'pine', 'rock', 'house'], leaf: [0x1f7a78, 0x2f918c] },
  sand: { sky: 0xe8b765, haze: 0xfff0cf, cloud: 0xfff3da, sea: [0x1f9d93, 0x27aba0], shore: [0xfaf0d0, 0xf2e5bd], low: [0xe6b34d, 0xefc05c, 0xdca640], high: [0xc27a35, 0xb56f2f], peak: [0x8c4a26, 0x99542d], props: ['cactus', 'cactus', 'rock', 'spire', 'house'], leaf: [0x3f8f45, 0x57a350] },
  coral: { sky: 0x2fb7b0, haze: 0xffe3d6, cloud: 0xffffff, sea: [0x10807f, 0x158c8a], shore: [0xffffff, 0xf6ece6], low: [0xff7f66, 0xff8f76, 0xf4715a], high: [0xd94b52, 0xe35a5d], peak: [0xffd34d, 0xffdc6e], props: ['tree', 'spire', 'tree', 'rock', 'house'], leaf: [0xffd34d, 0xffffff, 0x10807f] }
}

const flat = painted(1), fluff = painted(4, true)
function shape(name, p, r) { // the trees, rocks and houses, as little cubes
  const m = new Map(), put = (x, y, z, c) => m.set(`${x},${y},${z}`, c), pick = a => a[Math.floor(r() * a.length)], leaf = pick(p.leaf), dark = new T.Color(leaf).multiplyScalar(.8).getHex(), big = (v, k) => Math.floor(r() * (k - v + 1)) + v
  const blob = (X, Y, Z, w, h, c) => { for (let x = -Math.ceil(w); x <= w; x++) for (let y = -Math.ceil(h); y <= h; y++) for (let z = -Math.ceil(w); z <= w; z++) if ((x * x + z * z) / (w * w) + y * y / (h * h) < .95 + r() * .18 && Y + y >= 0) put(X + x, Y + y, Z + z, typeof c === 'function' ? c(x, y, z) : c) }, post = (x, z, y0, y1, c, w = 2) => { for (let y = y0; y < y1; y++) for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) put(x + a, y, z + b, c) }
  const leafy = (x, y) => r() < .16 ? dark : y < -1 ? dark : leaf
  if (name === 'tree') { const h = big(6, 9); blob(0, h + 3, 0, big(5, 6), 3.6, leafy); blob(big(2, 4), h + 1, big(-3, 3), 3.4, 2.6, leafy); blob(-big(2, 4), h + 2, big(-3, 3), 3.4, 2.6, leafy); blob(big(-1, 1), h + 6, big(-1, 1), 3.4, 2.6, leafy); post(0, 0, 0, h + 2, 0x7a4a26); put(-1, 0, 0, 0x6a3f20); put(2, 0, 1, 0x6a3f20); put(0, 0, 2, 0x6a3f20); return { ...lay(m), hp: 3, r: 1.7, tall: 5 } }
  if (name === 'pine') { const h = big(15, 20); post(0, 0, 0, 5, 0x6a4022); for (let y = 3; y < h; y++) { const w = (h - y) / (h - 3) * 5.2 * (y % 3 === 0 ? 1 : y % 3 === 1 ? .78 : .6) + .5; for (let x = -6; x < 7; x++) for (let z = -6; z < 7; z++) if (x * x + z * z < w * w) put(x, y, z, y > h - 4 ? 0xf6f9fa : x * x + z * z > (w - 1.2) ** 2 && y % 3 === 0 && r() < .22 ? 0xf6f9fa : r() < .15 ? dark : leaf) } return { ...lay(m), hp: 3, r: 1.5, tall: 6 } }
  if (name === 'rock') { const c = [0x7d8790, 0x8a949c, 0x6c757d], g = () => pick(c); blob(0, 1, 0, 4.6, 3.4, g); blob(3, 1, 2, 3.2, 2.4, g); blob(-1, 4, 1, 2.8, 2.6, g); return { ...lay(m), hp: 6, r: 1.8, tall: 2.6 } }
  if (name === 'cactus') { const h = big(9, 13); post(0, 0, 0, h, leaf, 3); for (const [s, y] of [[1, big(3, 5)], [-1, big(5, 7)]]) { for (let x = 0; x < 3; x++) for (let z = 0; z < 2; z++) put(s > 0 ? 3 + x : -1 - x, y, z, leaf); post(s > 0 ? 4 : -3, 0, y, y + big(3, 5), leaf) } for (const [x, z] of [[1, 1], [0, 1], [2, 1], [1, 0], [1, 2]]) put(x, h, z, 0xff5f7a); return { ...lay(m), hp: 3, r: 1.5, tall: 4.6 } }
  if (name === 'spire') { for (const [x, z, h, w] of [[0, 0, big(12, 18), 2.6], [3, 1, big(6, 9), 1.9], [-2, 2, big(4, 7), 1.7]]) for (let y = 0; y < h; y++) blob(x + Math.round(y * .1), y, z, Math.max(.6, w * (1 - y / h * .85)), .5, () => r() < .25 ? dark : leaf); return { ...lay(m), hp: 4, r: 1.5, tall: 5 } }
  if (name === 'house') { const c = pick([0xf3efe2, 0xe9573f, 0x2a7fc0, 0xf2b632]), t = pick([0x2b3440, 0xa33a2a]), W = 6, D = 5, H = 9; for (let y = 0; y < H; y++) for (let x = -W; x <= W; x++) for (let z = -D; z <= D; z++) { const ex = Math.abs(x) === W, ez = Math.abs(z) === D; if (!ex && !ez) continue; const door = z === -D && Math.abs(x) < 2 && y < 6, pane = y > 2 && y < 7 && (ez && Math.abs(Math.abs(x) - 4) < 1.1 || ex && Math.abs(z) < 2); put(x, y, z, door ? 0x7a4a26 : pane ? PANE : ex && ez || !y ? 0xdfe5ea : c) }
    for (let k = 0; k <= D + 1; k++) for (let x = -W - 1; x <= W + 1; x++) for (const s of [-1, 1]) { put(x, H + k, s * (D + 1 - k), t); if (Math.abs(x) === W) for (let z = 0; z < D + 1 - k; z++) put(x, H + k, s * z, c) } for (let y = H; y < H + 9; y++) for (const [x, z] of [[3, 2], [4, 2], [3, 3], [4, 3]]) put(x, y, z, 0x8a949c); return { ...lay(m), hp: 9, r: 2.9, tall: 5.6 } }
  const k = r(); if (k < .5) { for (let i = big(2, 4); i--;) { const x = big(-1, 1), z = big(-1, 1); post(x, z, 0, big(1, 3), pick([leaf, dark]), 1) } } else { const c = pick([0xffd34d, 0xffffff, 0xff5f7a, 0x4fa8ff]); for (const [x, z] of [[0, 0], [2, 1], [-1, 2]]) { post(x, z, 0, 2, dark, 1); put(x, 2, z, c) } } return { ...lay(m), hp: 1, r: .4, tall: 1 }
}
const glow = new T.SphereGeometry(1, 48, 32)
const strip = (d, x, z) => d.y > 0 && Math.abs(d.x) * R < x && Math.abs(d.z) * R < z // on the runway
export class Planet {
  constructor(def) { // def: name, seed, pal, at (place in its system), level, prize, rare
    Object.assign(this, def); this.look = PALS[this.pal]; this.group = new T.Group(); this.place(this.at); this.level_ = new Int8Array(6 * N * N); this.shade = new Uint32Array(6 * N * N); this.bed = new Int8Array(6 * N * N) // the bed is the level, but below nought where there is sea
    const r = rng(this.seed); this.pad = V(0, 1, 0); this.den = V(Math.sin(1.25), Math.cos(1.25), 0).applyAxisAngle(this.pad, r() * 6.28); this.spot = V(Math.sin(1.9), Math.cos(1.9), 0).applyAxisAngle(this.pad, r() * 6.28); while (this.spot.angleTo(this.den) < .8) this.spot.applyAxisAngle(this.pad, .5)
    const p = this.look, d = V(), pick = (a, k) => a[Math.floor(k * a.length)], M = N / 5, big = new Float32Array((M + 1) ** 2)
    for (let f = 0, n = 0; f < 6; f++) { for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) big[j * (M + 1) + i] = fbm(toDir(f, i * 2 / M - 1, j * 2 / M - 1, d), 1.7, this.seed, 3) // the lie of the land needs few samples; only the detail is asked brick by brick
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, n++) { toDir(f, (i + .5) * 2 / N - 1, (j + .5) * 2 / N - 1, d); const x = (i + .5) / 5, y = (j + .5) / 5, X = Math.floor(x), Y = Math.floor(y), o = Y * (M + 1) + X, u = x - X, v = y - Y, lie = lerp(lerp(big[o], big[o + 1], u), lerp(big[o + M + 1], big[o + M + 2], u), v), rough = vn(d.x * 21 + 50, d.y * 21 + 50, d.z * 21 + 50, this.seed + 5) - .5
        let e = (lie - .46) * 44 + rough * 1.5; if (e > 5) e = 5 + (e - 5) * 1.3 + rough * 1.6; for (const [c, w] of [[this.pad, .3], [this.den, .4], [this.spot, .14]]) e = lerp(1.3 + rough * .4, e, smoothstep(d.angleTo(c), w * .55, w * 1.5))
        const h = this.level_[n] = clamp(Math.round(e * 3), 0, ROCK), k = hash(i >> 1, j, f, this.seed), t = h === 0 ? 'sea' : h < 5 && lie < .55 && d.angleTo(this.pad) > .3 ? 'shore' : h < 16 ? 'low' : h < 26 ? 'high' : 'peak'; this.shade[n] = pick(p[t], k); this.bed[n] = h || -clamp(Math.round(e * -1.6), 1, 8)
        if (f === 2) { const x = Math.abs(((j + .5) * 2 / N - 1) * Q * R), z = Math.abs(((i + .5) * 2 / N - 1) * Q * R), s = smoothstep(Math.max((x - 4) / 6, (z - 30) / 26), 0, 1); if (s < 1) { if (!h) this.shade[n] = p.shore[n & 1]; this.bed[n] = this.level_[n] = Math.round(lerp(4, Math.max(h, 1), s)); if (!s) this.shade[n] = x > 3.2 ? 0xf2f4f5 : x < .4 && (i >> 2) % 2 ? 0xffc42e : (i >> 1) + (j >> 1) & 1 ? 0x5a6570 : 0x646f7a } } } } // the runway, through the pad and square to the bricks
    this.faces = FACES.map((_, f) => this.shell(f)); this.group.add(...this.faces)
    const halo = new T.Mesh(glow, new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(p.haze) } }, vertexShader: 'varying vec3 n,e;void main(){n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);e=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec3 c;varying vec3 n,e;void main(){float k=max(0.,-dot(n,e));gl_FragColor=vec4(c,pow(smoothstep(0.,.6,k),2.2)*.45);}' })); halo.scale.setScalar(R * 1.2); this.halo = halo; this.group.add(halo); this.clouds()
  }
  place(p) { const g = this.group; g.matrixAutoUpdate = false; g.position.copy(p); g.updateMatrix() } // it holds thousands of things that never move by themselves, so nothing in it is worked out again until it does
  shell(f) { // from afar: one bent sheet a face, with a pixel for every brick
    const M = N / 4, g = new T.PlaneGeometry(1, 1, M, M), p = g.attributes.position, uv = g.attributes.uv, px = new Uint8Array(N * N * 4), v = V()
    for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) { const n = j * (M + 1) + i, c = f * N * N + Math.min(N - 1, j * 4) * N + Math.min(N - 1, i * 4); toDir(f, i * 2 / M - 1, j * 2 / M - 1, v).multiplyScalar(R + this.level_[c] * STEP); p.setXYZ(n, v.x, v.y, v.z); uv.setXY(n, i / M, j / M) }
    for (let i = 0; i < N * N; i++) { const h = this.shade[f * N * N + i]; px[i * 4] = h >> 16; px[i * 4 + 1] = h >> 8 & 255; px[i * 4 + 2] = h & 255; px[i * 4 + 3] = 255 }
    const t = new T.DataTexture(px, N, N); t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; g.computeVertexNormals(); return new T.Mesh(g, new T.MeshStandardMaterial({ map: t, roughness: .8, envMapIntensity: .3, side: T.DoubleSide })) }
  chunk(c) { // laid the first time it is seen
    this.laid++; const { f, i0, j0 } = c; let sunk = true; for (let j = j0; sunk && j < j0 + SIZE; j++) for (let i = i0; i < i0 + SIZE; i++) if (this.bed[f * N * N + j * N + i] >= 0) sunk = false // all under the sea: painted studs will do
    const a = new T.InstancedMesh(sunk ? columnFar : column, sunk ? flat : tinted, SIZE * SIZE), b = new T.InstancedMesh(columnFar, flat, SIZE * SIZE), wet = []; let k = 0
    for (let j = j0; j < j0 + SIZE; j++) for (let i = i0; i < i0 + SIZE; i++, k++) { const n = f * N * N + j * N + i, y = this.bed[n]; let o = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) o += clamp(this.bed[f * N * N + clamp(j + v, 0, N - 1) * N + clamp(i + u, 0, N - 1)] - y, -3, 4) // bricks at the foot of a step sit darker, bricks on the edge of one lighter
      a.setMatrixAt(k, cellMatrix(f, i, j, N, R + y * STEP, DEEP, m4)); a.setColorAt(k, tone.setHex(y < 0 ? this.look.shore[n & 1] : this.shade[n]).multiplyScalar(clamp(1 - o * .024, .55, 1.1) * (y < 0 ? 1 + y * .06 : 1))); if (y < 0) wet.push(n) }
    b.instanceMatrix = a.instanceMatrix; b.instanceColor = a.instanceColor; a.receiveShadow = b.receiveShadow = true; a.computeBoundingSphere(); b.boundingSphere = a.boundingSphere; c.near = a; c.far = b; a.visible = b.visible = a.matrixAutoUpdate = b.matrixAutoUpdate = false; this.group.add(a, b); if (wet.length) this.fill(c, wet) }
  fill(c, wet) { // the sea on top: each brick knows the four beside it, over the cube's edges too
    const { f } = c, a = new T.InstancedMesh(column, water, wet.length), b = new T.InstancedMesh(columnFar, waterFar, wet.length), side = new Int32Array(wet.length * 4), look = this.look
    wet.forEach((n, k) => { const i = n % N, j = Math.floor(n / N) % N; a.setMatrixAt(k, cellMatrix(f, i, j, N, R, DEEP, m4)); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([u, v], s) => { const o = cellAt(toDir(f, (i + u + .5) * 2 / N - 1, (j + v + .5) * 2 / N - 1, v1)); side[k * 4 + s] = this.bed[o] < 0 ? o : n })
      const y = -this.bed[n]; tone.setHex(this.shade[n]).multiplyScalar(1.35 - y * .05); if (y < 2) tone.lerp(hue.setHex(look.foam || 0xffffff), .3 + hash(i, j, f, 7) * .3); a.setColorAt(k, tone) })
    b.instanceMatrix = a.instanceMatrix; b.instanceColor = a.instanceColor; a.receiveShadow = b.receiveShadow = true; a.computeBoundingSphere(); b.boundingSphere = a.boundingSphere; a.visible = b.visible = a.matrixAutoUpdate = b.matrixAutoUpdate = false; this.group.add(a, b); c.sea = { near: a, far: b, wet, side, rest: a.instanceMatrix.array.slice(), awake: false } }
  waves(dt) { // water passes its height on to the water beside it. Only worked out near you
    if (!this.chunks) return; SEA.t.value += dt; const { high, rise } = this, sea = this.chunks.filter(c => c.sea).map(c => c.sea), ease = Math.exp(-dt * 1.1)
    for (const s of sea) if (s.near.visible !== s.awake) { s.awake = s.near.visible; for (const n of s.wet) high[n] = rise[n] = 0; s.moved = true } // nothing is left half way up when you drive off
    for (const s of sea) if (s.awake) for (let k = 0; k < s.wet.length; k++) { const n = s.wet[k], o = s.side, q = k * 4; rise[n] = clamp((rise[n] + (high[o[q]] + high[o[q + 1]] + high[o[q + 2]] + high[o[q + 3]] - 4 * high[n]) * 70 * dt) * ease, -7, 7) }
    for (const s of sea) { let top = 0; if (s.awake) for (const n of s.wet) { high[n] = clamp(high[n] + rise[n] * dt, -.8, .9); top = Math.max(top, Math.abs(high[n])) } if (top < .003 && !s.moved) continue
      const m = s.near.instanceMatrix, o = m.array; for (let k = 0; k < s.wet.length; k++) for (let i = 12; i < 15; i++) o[k * 16 + i] = s.rest[k * 16 + i] * (1 + high[s.wet[k]] / R); m.needsUpdate = true; s.moved = top >= .003 }
  }
  poke(p, push, wide = 1.2) { // press on the sea, or lift it
    if (!this.chunks) return; const n = cellAt(v1.copy(p).normalize()), i = n % N, j = Math.floor(n / N) % N, o = n - i - j * N, w = Math.ceil(wide / .65); for (let v = Math.max(0, j - w); v <= Math.min(N - 1, j + w); v++) for (let u = Math.max(0, i - w); u <= Math.min(N - 1, i + w); u++) { const k = 1 - Math.hypot(u - i, v - j) * .65 / wide; if (k > 0) this.rise[o + v * N + u] += push * k }
  }
  ground(d) { return R + STEP * this.blend(d, this.bed) } // how far out the ground lies in this direction, under the sea if there is one
  water(d) { return this.chunks && this.bed[cellAt(d)] < 0 ? R + swell(d) + this.blend(d, this.high) : 0 } // and the top of the sea, or 0 on land
  tint(d) { const n = cellAt(d); return this.bed[n] < 0 ? this.look.sea[0] : this.shade[n] }
  top(d) { return Math.max(this.ground(d), this.water(d)) }
  blend(d, h) { // smoothed between bricks so wheels roll
    const [f, u, v] = toCell(d), x = clamp((u + 1) * N / 2 - .5, 0, N - 1.001), y = clamp((v + 1) * N / 2 - .5, 0, N - 1.001), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, o = f * N * N + j * N + i
    return ((h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + N] * (1 - a) + h[o + N + 1] * a) * b)
  }
  wake() { // the one you are at gets real bricks, its trees and its houses
    if (this.chunks) return; this.chunks = []; this.laid = 0; this.high = new Float32Array(6 * N * N); this.rise = new Float32Array(6 * N * N); SEA.foam.value.setHex(this.look.foam || 0xffffff); SEA.glow.value = this.look.foam ? .45 : 0; water.opacity = waterFar.opacity = this.look.foam ? .96 : .62; for (let f = 0; f < 6; f++) for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) this.chunks.push({ f, i0: i * SIZE, j0: j * SIZE, d: toDir(f, (i + .5) * 2 / CH - 1, (j + .5) * 2 / CH - 1, V()) }); this.plant()
  }
  sleep() { if (!this.chunks) return; for (const c of this.chunks) if (c.near) { this.group.remove(c.near, c.far); c.near.dispose(); if (c.sea) { this.group.remove(c.sea.near, c.sea.far); c.sea.near.dispose() } } for (const k of this.kinds) { this.group.remove(k.mesh); k.mesh.dispose(); k.mesh.geometry.dispose() } this.chunks = null; this.props = []; for (const f of this.faces) f.scale.setScalar(1) }
  see(eye, all) { // which bricks are above the horizon, and which are near enough for real studs. all: lay every one at once, for films
    if (!this.chunks) return; const l = eye.length(), h = Math.max(l, R + 3), near = l < R + 85, reach = Math.acos(R / h) + .3, close = Math.max(0, detail.fine - (l - R) * .5) / R; from.copy(eye).normalize(); let left = all ? 9999 : this.laid < 60 ? 14 : 3; // the first picture may take a moment; after that a few at a time, so driving never stutters
    for (const f of this.faces) f.scale.setScalar(near ? .97 : 1)
    if (near && left) for (const c of this.chunks) if (!c.near && c.d.dot(from) > Math.cos(Math.min(reach, .32))) { if (!left--) break; this.chunk(c) }
    for (const c of this.chunks) { const a = c.d.angleTo(from), on = near && a < reach; if (on && !c.near && left > 0) { left--; this.chunk(c) } if (c.near) { c.near.visible = on && a < close + .07; c.far.visible = on && !c.near.visible; if (c.sea) { c.sea.near.visible = c.near.visible; c.sea.far.visible = c.far.visible } } }
    if (!this.was || this.was.angleTo(from) > .03 || this.stale || Math.abs(this.from - l) > 6) { (this.was ||= V()).copy(from); this.from = l; this.stale = false; for (const k of this.kinds) { let n = 0; if (l < R + 240) for (const o of k.list) if (!o.gone && o.d.angleTo(from) < (k.small ? .34 : reach)) k.mesh.setMatrixAt(n++, o.m); k.mesh.count = n; k.mesh.instanceMatrix.needsUpdate = true } }
    const wide = Math.acos(R / h) + 1; from.applyAxisAngle(v2.set(0, 1, 0), -this.sky.rotation.y); for (const o of this.sky.children) o.visible = o.userData.d.angleTo(from) < wide
  }
  plant() {
    const r = rng(this.seed + 9), p = this.look, pick = a => a[Math.floor(r() * a.length)]; this.props = []; this.felled = []; this.kinds = []; this.was = null
    for (const name of [...new Set(p.props)]) for (let i = 0; i < 3; i++) this.kinds.push({ name, ...shape(name, p, r), list: [] }); for (let i = 0; i < 5; i++) this.kinds.push({ name: 'small', small: true, ...shape('small', p, r), list: [] })
    // everything is pressed onto the studs: square to the bricks under it, turned by quarters only
    const stand = (k, d) => { const [f, u, v] = toCell(d), i = Math.floor((u + 1) * N / 2), j = Math.floor((v + 1) * N / 2); cellMatrix(f, i, j, N, 1, 1, m4); const x = V(), z = V(), y = toDir(f, (i + .5) * 2 / N - 1, (j + .5) * 2 / N - 1, V()); x.setFromMatrixColumn(m4, 0).addScaledVector(y, -x.dot(y)).normalize(); z.crossVectors(x, y)
      const at = y.clone().multiplyScalar(this.ground(y) - (k.small ? 0 : .1)), q = new T.Quaternion().setFromRotationMatrix(m4.makeBasis(x, y, z)).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.floor(r() * 4) * Math.PI / 2)), o = { d: y, at, q, k, m: new T.Matrix4().compose(at, q, v3.setScalar(k.small ? .62 : 1)), hp: k.hp, r: k.r, tall: k.tall }; k.list.push(o); return o }
    const any = () => V(r() - .5, r() - .5, r() - .5).normalize(), near = (d, far) => d.clone().addScaledVector(any(), far * Math.sqrt(r())).normalize(), of = name => this.kinds.filter(k => k.name === name)
    // woods of one kind of tree, villages, rocky places, and open ground between them
    for (let t = 0; this.props.length < 230 && t < 90; t++) { const mid = any(), name = pick(p.props), kind = pick(of(name)), many = name === 'house' ? 5 : 11, gap = name === 'house' ? .075 : .046
      for (let i = 0, n = 0; i < many * 4 && n < many; i++) { const d = near(mid, name === 'house' ? .2 : .24); if (d.angleTo(this.pad) < .2 || strip(d, 9, 48) || d.angleTo(this.den) < .3 || d.angleTo(this.spot) < .09 || this.ground(d) < R + 1 || this.props.some(o => o.d.angleTo(d) < Math.max(gap, o.k.name === 'house' ? .06 : 0))) continue; this.props.push(stand(name === 'house' ? pick(of(name)) : kind, d)); n++ } }
    for (let t = 0; t < 300; t++) { const mid = any(), kind = pick(of('small')); for (let i = 0; i < 8; i++) { const d = near(mid, .07); if (this.ground(d) > R + 1 && !strip(d, 5, 34)) stand(kind, d) } } // flowers grow in patches
    for (const k of this.kinds) { k.mesh = new T.InstancedMesh(k.geo, plastic, Math.max(1, k.list.length)); k.mesh.castShadow = !k.small; k.mesh.receiveShadow = true; k.mesh.frustumCulled = false; k.mesh.count = 0; this.group.add(k.mesh) }
  }
  smash(o, spill, most = 70) { // spill(at, colour) for the bricks it was made of
    this.props.splice(this.props.indexOf(o), 1); o.gone = this.stale = true; this.felled.push(o); const b = o.k.bricks, step = Math.max(1, b.length / most); for (let i = 0; i < b.length; i += step) { const [x, y, z, c] = b[Math.floor(i)]; spill(v1.set(x, y, z).applyMatrix4(o.m), c) }
  }
  regrow(p) { this.felled = this.felled.filter(o => { if (o.at.distanceTo(p) < 12) return true; o.gone = false; o.hp = o.k.hp; this.props.push(o) }); this.stale = true } // everything smashed stands again, but not on top of you
  // Pixel Jet's clouds: the same rounded blobs of noise and the same cut-off, asked once per brick instead of once per pixel.
  // Its holes too: what flies through knocks bricks out, and they are back ten seconds later
  clouds() {
    const M = 96, LOW = R + 25, H = 1.05, TALL = 10, list = [], d = V(), a = cells(4, this.seed), b = cells(8, this.seed + 1), t = x => (x + 1) / 2, on = new Set()
    for (let f = 0; f < 6; f++) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { toDir(f, (i + .5) * 2 / M - 1, (j + .5) * 2 / M - 1, d); const x = t(d.x), y = t(d.y), z = t(d.z)
      const c = smoothstep(a(x, y, z) + b(x + .5, y, z) * .6, .8, 1.16); if (c < .02) continue
      for (let n = 0; n < TALL; n++) { const h = n / TALL, top = lerp(.25, 1, c), s = b(x * 1.7, y * 1.7 + h * .3, z * 1.7) * .5 + b(x * 3.1, y * 3.1 + h * .5, z * 3.1) * .3 + .1; if ((s + c * .55 - .72 - smoothstep(h, top * .35, top) * .55 - (h < .12 ? .08 : 0)) * 9 > .3) { list.push([f, i, j, n]); on.add(((f * M + j) * M + i) * TALL + n) } } }
    const has = (f, i, j, n) => i >= 0 && j >= 0 && i < M && j < M && n >= 0 && n < TALL && on.has(((f * M + j) * M + i) * TALL + n), Q4 = M / 4, sets = {}; this.sky = new T.Group(); this.puffs = []; this.away = new Set()
    for (const [f, i, j, n] of list) { if (has(f, i, j, n + 1) && has(f, i, j, n - 1) && has(f, i + 1, j, n) && has(f, i - 1, j, n) && has(f, i, j + 1, n) && has(f, i, j - 1, n)) continue; (sets[[f, Math.floor(i / Q4), Math.floor(j / Q4)]] ||= []).push([f, i, j, n]) } // shut in on every side: never seen, so never drawn
    for (const k in sets) { const l = sets[k], o = new T.InstancedMesh(cloudBrick, fluff, l.length); l.forEach(([f, i, j, y], n) => { const m = cellMatrix(f, i, j, M, LOW + y * H, H, new T.Matrix4()); o.setMatrixAt(n, m); o.setColorAt(n, tone.setHex(this.look.cloud).multiplyScalar(.9 + y * .012 + hash(i, j, y, 3) * .04).lerp(hue.setHex(this.look.sky), Math.max(0, .3 - y * .05))); this.puffs.push({ o, n, m, at: new T.Vector3().setFromMatrixPosition(m), gone: 0 }) }); o.castShadow = true; o.computeBoundingSphere(); o.userData.d = o.boundingSphere.center.clone().normalize(); this.sky.add(o) }
    this.group.add(this.sky)
  }
  drift(dt, who, knock) { // who: something flying, in this planet's space. knock(at, colour) for each brick it hits
    const s = this.sky; s.rotation.y += dt * .006; const l = who.length(), put = (p, m) => { p.o.setMatrixAt(p.n, m); p.o.instanceMatrix.needsUpdate = true }
    if (l > R + 20 && l < R + 42) { v1.copy(who).applyAxisAngle(v2.set(0, 1, 0), -s.rotation.y); for (const p of this.puffs) if (!p.gone && p.at.distanceToSquared(v1) < 26) { p.gone = 10; this.away.add(p); put(p, m4.makeScale(0, 0, 0)); knock(v3.copy(p.at).applyAxisAngle(v2, s.rotation.y), this.look.cloud) } }
    for (const p of this.away) { m4.copy(p.m); if ((p.gone -= dt) < .4) { if (p.gone > 0) m4.scale(v3.setScalar(1 - p.gone / .4)); else { p.gone = 0; this.away.delete(p) } put(p, m4) } }
  }
  free() { this.sleep(); this.sky.children.forEach(o => o.dispose()); this.faces.forEach(f => { f.geometry.dispose(); f.material.map.dispose(); f.material.dispose() }); this.halo.material.dispose() }
}
function cells(n, seed) { // from Pixel Jet's clouds.js: rounded blobs on an n by n by n grid that tiles
  const hash = (x, y, z, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 53.3 + seed) * 43758.5453; return s - Math.floor(s) }, pts = new Float32Array(n ** 3 * 3); for (let i = 0; i < n ** 3; i++) for (let k = 0; k < 3; k++) pts[i * 3 + k] = hash(i % n, Math.floor(i / n) % n, Math.floor(i / n / n), k)
  return (x, y, z) => { x = x * n + n; y = y * n + n; z = z * n + n; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let best = 9
    for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const i = ((X + a) % n + (Y + b) % n * n + (Z + c) % n * n * n) * 3, u = X + a + pts[i] - x, v = Y + b + pts[i + 1] - y, w = Z + c + pts[i + 2] - z, l = u * u + v * v + w * w; if (l < best) best = l }
    return 1 - Math.min(1, Math.sqrt(best)) }
}
