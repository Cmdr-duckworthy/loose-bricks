// Every sound is made on the spot. Nothing plays until the first tap, as browsers insist
let C = null, out, noise, motor, on = true
export const toggle = () => { on = !on; if (out) out.gain.value = on ? .5 : 0; rest(); return on }
const rest = () => { if (C) on && !document.hidden ? C.resume() : C.suspend() }; document.addEventListener('visibilitychange', rest) // nobody hears it: let the sound hardware sleep
export function wake() {
  if (C) return on && C.state === 'suspended' && C.resume(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return; C = new A(); out = C.createGain(); out.gain.value = on ? .5 : 0; const k = C.createDynamicsCompressor(); out.connect(k).connect(C.destination)
  noise = C.createBuffer(1, C.sampleRate, C.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const o = C.createOscillator(), f = C.createBiquadFilter(), g = C.createGain(); o.type = 'sawtooth'; o.frequency.value = 40; f.type = 'lowpass'; f.frequency.value = 220; g.gain.value = 0; o.connect(f).connect(g).connect(out); o.start(); motor = { o, f, g }
}
const env = (vol, t) => { const g = C.createGain(); g.gain.setValueAtTime(vol, C.currentTime); g.gain.exponentialRampToValueAtTime(.0008, C.currentTime + t); g.connect(out); return g }
const hiss = (type, f0, f1, vol, t) => { if (!C) return; const s = C.createBufferSource(), f = C.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(f0, C.currentTime); f.frequency.exponentialRampToValueAtTime(f1, C.currentTime + t); s.connect(f).connect(env(vol, t)); s.start(0, Math.random()); s.stop(C.currentTime + t) }
const note = (type, f0, f1, vol, t, wait = 0) => { if (!C) return; const o = C.createOscillator(), g = C.createGain(), s = C.currentTime + wait; o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(f1, s + t); g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.0008, s + t); o.connect(g).connect(out); o.start(s); o.stop(s + t) }
let lastClick = 0; export const click = (k = 1) => { if (!C || C.currentTime - lastClick < .03) return; lastClick = C.currentTime; hiss('bandpass', 2600 * k, 1800 * k, .5, .045); note('triangle', 900 * k, 500 * k, .18, .05) }
export const snap = () => { click(.8); note('square', 260, 120, .1, .07) }
export const tick = () => hiss('bandpass', 1500, 700, .4, .06)
export const clang = () => note('triangle', 1700, 1500, .16, .25)
export const shot = (k, v = 1) => { note('square', 420 - k * 300, 70, .2 * v, .1 + k * .12); hiss('lowpass', 2400, 300, .35 * v, .08 + k * .15) }
export const thud = (k = .7) => { note('sine', 95, 34, .8 * Math.max(.05, k), .32); hiss('lowpass', 500, 90, .4 * Math.max(.05, k), .2) }
export const splash = k => { hiss('bandpass', 900 + k * 500, 260, .5 * k, .25 + k * .3); hiss('highpass', 3200, 1800, .12 * k, .4) }
export const crumble = () => { if (!C) return; for (let i = 0; i < 9; i++) setTimeout(() => hiss('bandpass', 1400 + Math.random() * 2200, 900, .3, .05), i * 28 + Math.random() * 30) }
export const boom = (k = 1) => { note('sine', 120, 28, .9 * k, .7); hiss('lowpass', 1800, 60, .8 * k, .9); crumble() }
export const squirt = () => { hiss('bandpass', 500, 2600, .5, .5); note('sine', 180, 520, .2, .4) }
export const fanfare = () => [392, 523, 659, 784].forEach((f, i) => note('triangle', f, f, .22, .5, i * .1))
export const launch = (k = 1) => { hiss('lowpass', 200, 1500, k, 5); note('sawtooth', 38, 90, .3 * k, 4.5) }
export const whoosh = () => { hiss('bandpass', 200, 5000, 1, 2.2); note('sine', 60, 900, .4, 1.6) }
let lastHum = 0; export const hum = k => { if (!C || C.currentTime - lastHum < .16) return; lastHum = C.currentTime; note('sine', 90 * 2 ** (k * 2.6), 92 * 2 ** (k * 2.6), .12 + k * .12, .24) }
export const engine = (k, deep) => { if (!C) return; const t = C.currentTime; motor.o.frequency.setTargetAtTime(deep ? 46 : 44 + k * 90, t, .08); motor.f.frequency.setTargetAtTime(160 + k * 500, t, .1); motor.g.gain.setTargetAtTime(k ? .05 + k * .08 : 0, t, .1) }
