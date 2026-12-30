// Pixel Jet's flight model (its src/flight.js) and its thumb steering (flyTo in its main.js), with only what a plain jet and a propeller plane need.
// The numbers are Pixel Jet's own. It thinks the world is flat: game.js bends that round the planet.
import { Vector3, Quaternion, Matrix4 } from 'three'
export const DT = 1 / 60, G = 20
const LIFT = .0085, A_STALL = .31, A0 = .04, V_STALL = 58, V_LIFT = 68, ROLL_T = 1.1
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) }, sweet = v => ease((v - 88) / 20) * ease((185 - v) / 40) // best turning speed: full between about 105 and 145
const f = new Vector3(), u = new Vector3(), r = new Vector3(), lv = new Vector3(), acc = new Vector3(), axis = new Vector3(), iq = new Quaternion(), dq = new Quaternion(), look = new Matrix4()

export class Flight {
  pos = new Vector3(); vel = new Vector3(); q = new Quaternion()
  constructor(spec) { this.spec = { thrust: 1, roll: 1, pitch: 1, slow: 1, stand: 3.4, ...spec }; this.reset(0) }
  reset(y, heading = 0) {
    this.pos.set(0, y, 0); this.q.setFromAxisAngle(axis.set(0, 1, 0), -heading); this.speed = 140 * this.spec.slow; this.vel.set(0, 0, -this.speed).applyQuaternion(this.q)
    Object.assign(this, { throttle: .55, pr: 0, rr: 0, yr: 0, g: 1, aoa: 0, bank: 0, stalled: false, barrel: 0, barrelDir: 1, gear: 0, wheels: false, landed: false, away: 0, shut: false, kick: 0, hold: null, held: 0, under: false, looping: false })
  }
  power(throttle) { this.throttle = clamp(this.throttle + throttle * .6 * DT, 0, 1) }
  startBarrel(dir) { if (this.barrel <= 0 && !this.landed) { this.barrel = ROLL_T; this.barrelDir = dir } }
  burn() { return this.kick > 0 ? 1 : this.throttle }
  // pitch +1 = nose up, roll +1 = right, yaw +1 = right. load: with no pitch, how many g to pull along the plane's own up
  step({ pitch, roll, yaw, throttle, load: want }) {
    const kept = this.hold, { slow, prop } = this.spec; this.hold = null; this.power(throttle)
    f.set(0, 0, -1).applyQuaternion(this.q); u.set(0, 1, 0).applyQuaternion(this.q); r.set(1, 0, 0).applyQuaternion(this.q)
    if (prop) this.kick = 0 // throttle up from shut in the air: a second of full burner
    else if (this.throttle < .04) { this.shut = true; this.kick = 0 }
    else if (this.shut && this.throttle > (this.wheels || this.speed > 75 ? .5 : .12)) { this.shut = false; this.kick = .9 }
    else this.kick = Math.max(0, this.kick - DT)
    const v = Math.max(this.vel.length(), 1), a = v / slow, W = G, power = 45 * this.spec.thrust * slow // a: the speed the wings feel
    lv.copy(this.vel).applyQuaternion(iq.copy(this.q).invert()); const aoa = Math.atan2(-lv.y, -lv.z), slip = Math.atan2(lv.x, -lv.z)
    const x = (aoa + A0) / A_STALL, cl = x > 1 ? Math.max(.3, 1 - (x - 1) * 1.5) : Math.max(x, -.6), edge = sweet(a), k = LIFT * a * a * slow * (1 + edge * .7 * ease((x - .35) / .45))
    let lift = clamp(k * cl, -5 * G, (9 + 3 * edge - 2.6 * ease((a - 175) / 60)) * G * slow)
    this.bank = Math.atan2(-r.y, u.y); this.stalled = a < V_STALL || x > 1.15
    const auth = clamp(a / 95, .2, 1), handsOff = !pitch && !roll && !yaw, slope = this.vel.y / v
    const keep = this.hold = handsOff && want === undefined && !(this.away > 0 || this.barrel > 0 || this.wheels) ? kept ?? { trim: 0 } : null // hands off and level it keeps its height
    let aim = 0, trim = 0, firm = 4
    if (keep && u.y > .3) {
      if (keep.y === undefined && Math.abs(slope) < .01) keep.y = this.pos.y
      if (keep.near ||= Math.abs(slope) < .09) { firm = Math.max(10, v / 12); const quick = firm * W / v; if (keep.y !== undefined) aim = clamp((keep.y - this.pos.y) / v * Math.min(.5, quick * .25), -.04, .04); trim = keep.trim = clamp(keep.trim + (aim - slope) * firm * quick * .06 * DT, -.6, .6) }
    }
    const path = (lift - W * u.y + (keep ? power * this.burn() ** 1.4 * Math.sin(aoa) : 0)) / (this.kick > 0 ? Math.max(v, 95) : v); let pr
    if (pitch) { pr = pitch * (pitch > 0 ? 1.5 + edge * .7 : 1.1) * auth * this.spec.pitch; pr = clamp(pr, path - 6 * (aoa + .14), path + 6 * (.27 * this.spec.pitch - aoa)) }
    else { let n = u.y > .3 ? 1 / u.y : u.y; if (want !== undefined) n = want; else if (handsOff && u.y > -.4) n += clamp(((this.away > 0 ? .22 : aim) - slope) * firm + trim, -1.5, 3); pr = path + 4 * (clamp(n * W / k * A_STALL - A0, want === undefined ? -.1 : -.17, .24) - aoa) }
    if (a < V_STALL && !this.kick) pr -= (1 - a / V_STALL) * 2.5
    const rr = roll ? roll * 3.3 * auth * this.spec.roll : handsOff ? clamp(-this.bank * .7, -.8, .8) : 0, yr = yaw * .5 * auth + clamp(slip, -.5, .5) * 2.5, s = 1 - Math.exp(-8 * DT)
    this.pr += (pr - this.pr) * s; this.rr += (rr - this.rr) * s; this.yr += (yr - this.yr) * s
    const pull = pitch > .6 && this.throttle > .3 && f.y > .15 && u.y > -.95 && Math.abs(r.y) < .6; let grav = pull ? W * .5 : W // loops carry their speed over the top
    if (this.barrel > 0) { this.rr = this.barrelDir * 2 * Math.PI / ROLL_T; this.pr = 0; lift = 9 * G; grav = 0; this.barrel -= DT; if (this.barrel <= 1e-6) { this.barrel = 0; this.rr = 0 } }
    this.away -= DT; this.g = lift / G; this.aoa = aoa; this.speed = v
    const load = this.barrel > 0 ? 2 : this.g, hold = ease((a - 66) / 26), drag = ((.00078 + .0006 * this.gear) * a * a + .42 * load * load * (1 - .5 * hold) + (x > 1 ? Math.min((x - 1) * 25, 55) : 0)) * slow
    acc.set(0, -grav, 0).addScaledVector(f, power * (pull ? 1 : this.burn()) ** 1.4 + (this.kick > 0 ? clamp((95 - this.vel.dot(f)) * 4, 0, 110) : 0)).addScaledVector(u, lift)
      .addScaledVector(this.vel, (Math.max(lift, 0) * Math.sin(Math.max(aoa, 0)) * .75 * hold - drag) / v).addScaledVector(r, this.barrel > 0 ? 0 : -lv.x * 1.5)
    this.vel.addScaledVector(acc, DT); this.pos.addScaledVector(this.vel, DT)
    axis.set(this.pr, -this.yr, -this.rr); const w = axis.length(); if (w > 1e-6) this.q.multiply(dq.setFromAxisAngle(axis.divideScalar(w), w * DT)).normalize()
  }
  // Wheels drop near dry ground when it is slow or throttled right back. True once they take the weight. ground(x, z): the land, below 0 at sea
  touch(ground) {
    const { pos, vel } = this, y = ground(0, 0), up = pos.y - this.spec.stand - y, v = this.speed / this.spec.slow, dry = y > 1
    if (this.wheels ? up > 85 || !dry || (v > 140 && this.throttle > .3) : up < 60 && dry && vel.y < 5 && (v < 125 || (this.throttle < .25 && v < 175))) this.wheels = !this.wheels
    this.gear = clamp(this.gear + (this.wheels ? 2 : -2) * DT, 0, 1); if (this.gear < 1) return false
    const climb = (ground(vel.x * .1, vel.z * .1) - y) * 10, sink = climb - vel.y
    if (up < 22 && sink > 6) vel.y += (sink - 6) * 5 * DT // the air under it softens the last few metres
    f.set(0, 0, -1).applyQuaternion(this.q); if (up > 0 || sink > 26 || Math.abs(this.bank) > .6 || f.y < -.3 || Math.abs(climb) > this.speed * .35) return false
    this.settle(Math.atan2(f.x, -f.z), Math.hypot(vel.x, vel.z)); return true
  }
  settle(heading, v = 0) { Object.assign(this, { landed: true, wheels: true, gear: 1, barrel: 0, heading, v, shut: false, kick: 0 }); if (!v) { this.throttle = this.speed = 0; this.vel.set(0, 0, 0) } }
  // Rolling: throttle up to go, right down to brake, pull back to lift off
  taxi({ pitch, roll, yaw, throttle }, ground) {
    const { pos, vel, spec } = this, { slow } = spec; this.power(throttle)
    const a = this.heading += clamp(roll + yaw, -1, 1) * Math.min(Math.abs(this.v) / 9, .9 / (1 + Math.abs(this.v) / 40)) * DT, sin = Math.sin(a), cos = Math.cos(a), at = (r, n) => ground(cos * r + sin * n, sin * r - cos * n)
    this.v = Math.max(0, this.v + (45 * spec.thrust * slow * this.throttle ** 1.4 - .00078 * this.v * this.v / slow - (this.throttle < .1 ? 28 : 1)) * DT)
    const lift = clamp((this.v / slow - 40) / 40, 0, 1) * Math.max(pitch, 0) * (this.throttle > .4 ? .2 : .1) + (spec.sit ?? 0) * clamp(1 - this.v / slow / 50, 0, 1)
    f.set(sin, (at(0, 5) - at(0, -5)) / 10 + lift, -cos).normalize(); r.set(cos, (at(3, 0) - at(-3, 0)) / 6, sin).normalize(); u.crossVectors(r, f).normalize(); r.crossVectors(f, u); this.q.slerp(iq.setFromRotationMatrix(look.makeBasis(r, u, f.negate())), 1 - Math.exp(-10 * DT))
    const y0 = pos.y; pos.x = sin * this.v * DT; pos.z = -cos * this.v * DT; const y = ground(pos.x, pos.z) + spec.stand, fall = y0 - y; vel.set(sin * this.v, 0, -cos * this.v)
    Object.assign(this, { speed: this.v, g: 1, aoa: 0, bank: 0, stalled: false, pr: 0, rr: 0, yr: 0 })
    if (this.throttle > .4 && this.v / slow > (pitch > .3 ? V_LIFT : 90) || (fall > .8 && this.v / slow > V_STALL)) { this.landed = false; pos.y = Math.max(y0, y); vel.y = fall > .8 ? 0 : this.v * .14; this.away = 5; return }
    pos.y += (y - pos.y) * (y > pos.y ? 1 : .4)
  }
}

// Phones: the plane banks, turns and climbs towards where the thumb points, by itself. x right, y up, both -1 to 1. floor(x, z): land or sea, whichever is on top
const way = new Vector3(), side = new Vector3(), over = new Vector3(), body = new Vector3(), right = new Vector3()
export function flyTo(p, x, y, input, floor) {
  const k = p.spec.slow, v = Math.max(p.speed, 40 * k), air = v / k, lowest = (x, z) => floor(x, z) + (p.wheels ? p.spec.stand - 3.5 : 20)
  if (p.landed) { p.held = 0; input.roll = x; input.pitch = y > .5 ? 1 : 0; return }
  const go = way.copy(p.vel).divideScalar(v); side.set(-go.z, 0, go.x); if (side.lengthSq() < .06) side.set(1, 0, 0).applyQuaternion(p.q); side.normalize(); over.crossVectors(side, go); body.set(0, 1, 0).applyQuaternion(p.q)
  p.looping = y > .92 && p.away <= 0 && (p.looping && (body.y < .5 || Math.abs(go.y) > .3) || body.y > 0 && p.pos.y - floor(0, 0) > 100) // Pixel Jet asks for 330 here. A small planet has no such room
  if (p.looping) { p.held = 0; input.pitch = 1; p.under = false; return }
  p.held = p.wheels ? 0 : y ? clamp(go.y, -.5, .5) : p.held * Math.exp(-DT / 3)
  let climb = y > 0 ? y * .95 : y * .85 || p.held; if (!y && p.away > 0) climb = .22
  const near = p.wheels || y >= 0 || go.y < -.3 ? 1 : 1 - .45 * clamp(-y * 1.5, 0, 1) * Math.min(1, (150 / v) ** 4) * clamp((p.pos.y - lowest(0, 0)) / 40, 0, 1), slow = p.wheels ? 1.2 : 1.6 + clamp(Math.abs(p.bank) - .9, 0, 1.6) * .5
  for (const s of [.5, .9, slow, 2.4, 3.2]) { const n = s * near, need = (lowest(p.vel.x * n, p.vel.z * n) + 1.5 * !p.wheels - p.pos.y) / (v * n); if (s < 2 || need > 0) climb = Math.max(climb, Math.min(need, .85)) }
  if (!p.wheels && go.y < 0 && p.pos.y - Math.max(...[0, .6, 1.7].map(s => lowest(p.vel.x * s, p.vel.z * s))) < v * v / 85 / k / Math.min(1, p.spec.pitch) * (1 - Math.sqrt(1 - go.y * go.y)) - (.4 + Math.max(0, Math.abs(p.bank) - 1) * .4) * v * go.y) climb = Math.max(climb, 0)
  const most = clamp(.0068 * air * air * k / G * (1 + .7 * sweet(air)), 1.2, (6.5 + 3 * sweet(air)) * k), turn = x * Math.abs(x) ** .3 * most
  let lift = Math.sqrt(Math.max(0, 1 - go.y * go.y)) + clamp((climb - go.y) * 12, -most, most); p.under = lift < 0 && (p.under || Math.abs(x) > .3 || go.y > .8)
  if (p.under) lift = Math.max(lift, -most * clamp((p.pos.y - floor(0, 0) - 90) / 170, 0, 1))
  if (lift < 0 && !p.under) { input.load = lift; input.roll = clamp((x * .8 - p.bank) * 2.5, -1, 1); return }
  const want = way.copy(side).multiplyScalar(turn).addScaledVector(over, lift); right.set(1, 0, 0).applyQuaternion(p.q); const err = Math.atan2(want.dot(right), want.dot(body))
  input.roll = clamp(err * 2.5, -1, 1); input.load = want.length() * Math.max(0, Math.cos(err))
}
