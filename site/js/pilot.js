// Autopilot for headless tests: follows the coastal road loop, weaves cleanly, performs stunts, zero falls.
import * as K from './route.js'
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export function pilot(R, others = []) {
  const r = R.r, k = R.keys
  if (R.done) { k.steer = k.jump = k.pedal = k.superman = k.stand = 0; return }
  const ahead = K.wrapS(r.s + 2.5 + r.v * 0.18)
  // of eleven tracks across the road take the one with the most room, near the wish and near the place where we are
  let targetT = Math.sin(R.time * 0.7) * 2.4
  if (others.length) {
    const wish = 1.5; let best = 1e9
    for (let t = -5; t <= 5; t += 1) {
      let c = (t < 0.4 ? 5 : 0) + Math.abs(t - wish) * 0.25 + Math.abs(t - r.t) * 0.35
      for (const e of others) {
        let d = K.wrapS(e.s - r.s); if (d > K.LEN / 2) d -= K.LEN
        const close = r.v - e.v, when = d / Math.max(4, close); if (d < -4 || when > 3.2 || d > 130) continue
        const te = e.targetT !== undefined ? [e.t, e.targetT] : [e.t]
        for (const q of te) { const gap = Math.abs(t - q) - e.hw - 0.75; if (gap < 0) c += (3.4 - when) * 6 }
      }
      if (c < best) { best = c; targetT = t }
    }
  }
  const turn = wrap(K.heading(ahead) - r.h) + Math.atan((targetT - r.t) / Math.max(6, r.v * 0.5))
  k.steer = K.clamp(turn * 4.2, -1, 1)
  k.brake = Math.abs(K.curve(ahead)) > 0.014 && r.v > 22 ? 1 : 0
  k.pedal = !k.brake ? 1 : 0
  k.superman = r.v > 20 && Math.abs(k.steer) < 0.2 ? 1 : 0
  k.jump = (R.time % 12) > 9.5 && !k.superman ? 1 : 0
  k.stand = 0
}
