// The jet and the propeller plane: Pixel Jet's Su-27 and P-51D, one stud to a cube
import * as T from 'three'
import { hull, lay, BIT, PANE } from './bricks.js'

const ORANGE = 0xff5a1f, WHITE = 0xf2f4f5, INK = 0x39434f, GREY = 0x8d97a3, SUN = 0xffc42e, TEAL = 0x12a08c, RED = 0xe23b2e
const cubes = draw => { const m = new Map(), box = (x0, x1, y0, y1, z0, z1, col) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (const s of [1, -1]) m.set(`${x * s},${y},${z}`, col) }; draw(box); return { ...lay(m), map: m } }
export const KINDS = [
  { name: 'Jet', spec: {}, guns: 2.5, body: box => { // Pixel Jet's Su-27
    box(0, 0, 2, 2, -10, -8, INK); box(0, 0, 2, 3, -7, -7, WHITE); box(0, 1, 2, 3, -6, 5, ORANGE); box(0, 1, 2, 2, -6, 5, WHITE); box(0, 0, 4, 4, -6, -6, INK); box(0, 0, 4, 4, -5, -3, PANE); box(0, 0, 4, 4, -2, 2, ORANGE)
    box(2, 2, 1, 2, -1, 6, INK); box(2, 2, 3, 3, 0, 6, ORANGE); box(2, 2, 1, 2, 7, 7, SUN); box(0, 0, 2, 3, 6, 8, ORANGE)
    for (let z = -2; z <= 4; z++) { const w = Math.min(9, 3 + (z + 2) * 2); box(3, w, 2, 2, z, z, z > 2 ? WHITE : ORANGE) } box(9, 9, 2, 2, 3, 5, INK); box(3, 5, 2, 2, 7, 8, WHITE); box(5, 5, 2, 2, 9, 9, ORANGE); box(3, 3, 4, 5, 5, 7, ORANGE); box(3, 3, 6, 7, 6, 8, WHITE) } },
  { name: 'Prop', spec: { thrust: .85, slow: .75, prop: true, sit: .1 }, guns: 4.5, prop: -8, body: box => { // Pixel Jet's P-51D
    box(0, 0, 2, 4, -7, -7, SUN); box(0, 1, 2, 4, -6, -4, SUN); box(0, 1, 2, 4, -3, 2, TEAL); box(0, 1, 2, 2, -3, 2, WHITE); box(0, 0, 5, 5, -3, -3, INK); box(0, 0, 5, 5, -2, 0, PANE); box(0, 0, 5, 5, 1, 3, TEAL); box(0, 0, 2, 4, 3, 5, TEAL); box(0, 0, 3, 4, 6, 8, TEAL)
    box(2, 8, 2, 2, -3, -1, TEAL); box(2, 6, 2, 2, 0, 0, TEAL); box(6, 6, 2, 2, -3, 0, WHITE); box(9, 9, 2, 2, -2, -1, SUN); box(1, 3, 4, 4, 7, 8, SUN); box(0, 0, 5, 6, 7, 8, TEAL); box(0, 0, 7, 7, 8, 8, SUN) } }]
const legs = cubes(box => { box(0, 0, 1, 2, -5, -5, GREY); box(0, 0, 0, 0, -5, -5, 0x1d2026); box(3, 3, 1, 2, 2, 2, GREY); box(3, 3, 0, 0, 1, 2, 0x1d2026) }).geo, blades = cubes(box => { box(0, 0, 1, 7, 0, 0, INK) }).geo.translate(0, -4.5 * BIT, 0)
export const SCALE = .5, UNIT = BIT * SCALE, craft = new T.Group(), body = new T.Group(); body.position.y = -3 * UNIT; body.scale.setScalar(SCALE); craft.add(body); craft.visible = false
const mesh = g => { const o = new T.Mesh(g, hull); o.castShadow = o.receiveShadow = true; body.add(o); return o }, gear = mesh(legs), rotor = mesh(blades); for (const k of KINDS) { const o = cubes(k.body); k.bricks = k.left = o.bricks; k.map = k.whole = o.map; k.geo = o.geo; k.mesh = mesh(o.geo) }
const shape = (k, map, o) => { if (k.mesh.geometry !== k.geo) k.mesh.geometry.dispose(); k.map = map; k.left = o.bricks; k.mesh.geometry = o.geo }
export const mend = k => { if (k.map !== k.whole) shape(k, k.whole, k) }
export function chip(k, side, n) { // knock n studs off, from one wingtip inwards. Returns them as crash() wants its bricks
  const off = [...k.map].map(([at, col]) => { const [x, y, z] = at.split(',').map(Number); return { at, far: x * side + Math.random() * 2, brick: [x * BIT, y * BIT, z * BIT, col] } }).sort((p, q) => q.far - p.far).slice(0, n)
  const map = new Map(k.map); for (const o of off) map.delete(o.at); shape(k, map, lay(map)); return off.map(o => o.brick) }
export const rocketGeo = cubes(box => { box(0, 0, 1, 1, -2, 1, WHITE); box(0, 0, 1, 1, -3, -3, RED); box(1, 1, 1, 1, 1, 1, RED) }).geo.translate(0, -1.5 * BIT, 0).scale(SCALE, SCALE, SCALE)
export function dressPlane(kind, f, inside) { for (const k of KINDS) k.mesh.visible = k === KINDS[kind] && !inside; gear.visible = f.gear > 0 && !inside; gear.scale.y = f.gear; gear.position.y = 2.5 * BIT * (1 - f.gear); rotor.visible = !!f.spec.prop && !inside; rotor.position.set(0, 3.5 * BIT, -8 * BIT); rotor.rotation.z += (.1 + f.throttle) * .7 }
