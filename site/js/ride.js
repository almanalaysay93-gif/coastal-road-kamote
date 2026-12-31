// THE RIDE: kamote motorcycle physics, wheelies, Superman pose, standing stunt, and continuous loop. No three.js here.
import * as K from './route.js'
const { clamp, smooth } = K, ease = (rate, dt) => 1 - Math.exp(-rate * dt), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export const T = {
  step: 1 / 240,
  g: 9.81,
  throttle: 18.5,
  top: 42,         // drag gearing, m/s before rolling and aero losses
  supermanBoost: 1.16, // +16% top speed in Superman pose
  brake: 22,
  drag: 0.0022,
  roll: 0.22,
  grip: 14,
  lean: 0.96,
  key: 21,
  flip: 28,
  hop: 3.4,
  hard: 18,
}

export class Ride {
  constructor(event = () => {}) {
    this.event = event
    this.keys = { pedal: 0, brake: 0, steer: 0, jump: 0, superman: 0, stand: 0 }
    this.r = {
      x: 0, y: 0, z: 0, h: 0, pitch: 0, lean: 0,
      v: 0, vx: 0, vy: 0, vz: 0, s: 0, dist: 0, t: 0,
      air: 0, airT: 0, crouch: 0, wheel: 0,
      wheelie: 0, superman: 0, stand: 0,
    }
    this.start()
  }

  start() {
    this.wanted = 0
    this.asar = 0        // taunt meter, 0 .. 1
    this.hot = false     // it was full: from now on a bump is an arrest, until it has cooled down
    this.hotT = 0
    this.stunt = ''
    this.stuntTime = 0
    this.time = 0
    this.safe = 0 // no crash before this time: two seconds to get going again after a fall
    this.falls = 0
    this.best = 0
    this.score = 0
    this.unbanked = 0
    this.mult = 1
    this.chainT = 0
    this.nearMisses = 0
    this.done = false
    this.shove = 0
    this.down = false // lying on the road: time stands still until recover()
    this.caughtByTatay = false
    this.reset(K.START, 12)
  }

  // taunts, close passes and stunts fill the meter. More in it: more points for everything, angrier patrols
  get gain() { return 1 + Math.round(this.asar * 8) / 4 }
  tease(by) {
    this.asar = clamp(this.asar + by, 0, 1)
    if (this.asar >= 1 && !this.hot) { this.hot = true; this.event('full') }
    if (this.hot && by > 0) this.hotT = 9
  }

  addClosePass(dist) {
    const base = Math.round((dist < 0.5 ? 250 : 100) * this.gain)
    this.tease(dist < 0.5 ? 0.05 : 0.025)
    if (this.chainT > 0) this.mult = Math.min(5, this.mult + 1)
    else this.mult = 1
    this.chainT = 4.0
    this.unbanked += base * this.mult
    this.nearMisses++
    return { pts: base * this.mult, mult: this.mult, hapit: dist < 0.5 }
  }

  bank() {
    if (this.unbanked <= 0) return 0
    const amt = Math.round(this.unbanked)
    this.score += amt
    this.unbanked = 0
    this.mult = 1
    this.chainT = 0
    return amt
  }

  reset(s, v = 12, t = 1.5) {
    const p = K.at(s, t)
    Object.assign(this.r, {
      x: p.x, y: K.axisY(s), z: p.z, h: p.h, pitch: 0, lean: 0,
      v, vx: Math.sin(p.h) * v, vy: 0, vz: -Math.cos(p.h) * v,
      s: K.wrapS(s), t, air: 0, airT: 0, crouch: 0,
      wheelie: 0, superman: 0, stand: 0,
    })
    if (this.time === 0) this.r.dist = 0
    this.stick = this.stickV = this.yaw = this.leanV = this.hold = 0
  }

  fall(why, hit = { v: 0, side: 1 }) {
    if (this.down) return
    this.falls++
    const lost = Math.round(this.unbanked)
    this.unbanked = 0
    this.mult = 1
    this.chainT = 0
    this.down = true
    this.asar *= 0.5; this.hot = false
    this.event('fall', { why, lost, hit, speed: this.r.v })
    this.r.v = 0
  }

  recover() {
    this.down = false
    this.safe = this.time + 2
    this.reset(this.r.s, 10)
  }

  update(dt) {
    if (this.down) return
    dt = Math.min(dt, 0.1)
    const n = Math.max(1, Math.round(dt / T.step))
    for (let i = 0; i < n; i++) this.step(dt / n)
  }

  pursuit(event) {
    if (event === 'ticket') { this.wanted = 0; this.asar = 0; this.hot = false }
    if (event === 'escape') this.wanted = Math.max(0,this.wanted-1)
    if (event === 'start' || event === 'more') this.wanted = Math.max(1,this.wanted)
  }

  step(dt) {
    const r = this.r, k = this.keys
    if (!this.done && (this.time > 0 || r.v > 0.3 || k.pedal)) this.time += dt

    // the meter cools by itself; a full one stays full for nine seconds after the last tease, and patrols can arrest until it is under 70 %
    if (!this.done) {
      if (this.hotT > 0) this.hotT -= dt
      else this.asar = Math.max(0, this.asar - (this.hot ? 0.035 : 0.012) * dt)
      if (this.hot && this.asar < 0.7) { this.hot = false; this.event('cool') }
    }

    // Smooth stunt poses
    const wantSup = !this.done && k.superman && r.v > 6 ? 1 : 0
    const wantStand = !this.done && k.stand && !wantSup && r.v > 4 ? 1 : 0
    const wantWheelie = !this.done && k.jump && !r.air && r.v > 5 ? 1 : 0
    r.superman += (wantSup - r.superman) * ease(9, dt)
    r.stand += (wantStand - r.stand) * ease(9, dt)
    r.wheelie += (wantWheelie - r.wheelie) * ease(8, dt)

    // Count one sustained pose once. A short Space tap counts only on takeoff.
    const pose = wantSup ? 'superman' : wantStand ? 'stand' : wantWheelie ? 'wheelie' : ''
    if (pose !== this.stunt) { this.stunt = pose; this.stuntTime = 0 }
    if (pose && this.stuntTime < .22) {
      this.stuntTime += dt
      if (this.stuntTime >= .22) this.wanted = Math.min(5,this.wanted+1)
    }
    if (!this.done && this.chainT > 0) {
      this.chainT -= dt
      if (this.chainT <= 0) {
        const amt = this.bank()
        if (amt > 0) this.event('bank', amt)
      }
    }
    if (!this.done && r.v > 8) {
      const g = this.gain, on = r.superman > 0.6 ? 45 : r.stand > 0.6 ? 55 : r.wheelie > 0.6 ? 40 : 0
      this.unbanked += on * g * dt
      if (on) this.tease(0.035 * dt)
    }

    // Damped spring steering (21 rad/s same dir, 28 rad/s direction flip)
    const steerScale = 1 - 0.25 * r.superman
    const want = this.done ? 0 : clamp(k.steer, -1, 1) * steerScale
    const w = !want || Math.sign(want) === Math.sign(this.stick) ? T.key : T.flip
    this.stickV += (w * w * (want - this.stick) - 2 * w * this.stickV) * dt
    this.stick = clamp(this.stick + this.stickV * dt, -1, 1)

    let pop = 0
    if (k.jump) {
      this.hold += dt
      r.crouch += (1 - r.crouch) * ease(10, dt)
    } else {
      if (this.hold > 0 && this.hold < 0.22 && !r.air && r.v > 6) pop = 1
      this.hold = 0
      r.crouch -= r.crouch * ease(14, dt)
    }

    const topNow = T.top * (1 + (T.supermanBoost - 1) * r.superman)

    if (!r.air) {
      const targetPitch = r.wheelie * 0.34
      r.pitch += (targetPitch - r.pitch) * ease(16, dt)

      let a = -T.drag * r.v * r.v - Math.min(r.v * 4, T.roll + (Math.abs(r.t) > K.HALF ? 3.5 : 0))
      if (k.pedal && !this.done) a += T.throttle * clamp(1.12 - r.v / topNow, 0, 1)
      if (k.brake || this.done) a -= Math.min(T.brake, r.v / dt)
      r.v = Math.max(0, r.v + a * dt)

      const limit = Math.min(T.g * Math.tan(T.lean * smooth(0, 5, r.v) + 0.14), T.grip)
      const off = wrap(K.heading(r.s) - r.h)
      const free = 1 - Math.min(1, Math.abs(this.stick) * 1.6)
      const yaw = this.stick * Math.min(limit / Math.max(r.v, 1), 2.5 * smooth(0, 2.5, r.v))
        + K.curve(r.s) * r.v * 0.2
        + clamp(off * 1.3, -1.0, 1.0) * free * smooth(0.5, 4, r.v)
      this.yaw += (yaw - this.yaw) * ease(14, dt)
      r.h += this.yaw * dt
      this.leanV += (169 * (clamp(Math.atan(this.yaw * r.v / T.g), -1, 1) - r.lean) - 26 * this.leanV) * dt
      r.lean += this.leanV * dt

      r.vx = Math.sin(r.h) * r.v
      r.vz = -Math.cos(r.h) * r.v
      r.x += r.vx * dt
      r.z += r.vz * dt
      if (this.shove) { r.x += Math.cos(r.h) * this.shove * dt; r.z += Math.sin(r.h) * this.shove * dt; this.shove *= Math.exp(-5 * dt); if (Math.abs(this.shove) < 0.05) this.shove = 0 }   // hit from the side
      const before = r.s
      this.place()
      if (K.humps.some(h => before < h && r.s >= h)) {
        const loss = Math.max(0,r.v-5)*.47
        r.v -= loss
        this.event('hump',loss)
      }
      r.dist += r.v * dt

      // Soft guardrail bounce at road edges (-HALF-0.8 to +HALF+0.8)
      if (Math.abs(r.t) > K.HALF + 0.9) {
        r.t = Math.sign(r.t) * (K.HALF + 0.9)
        const p = K.at(r.s, r.t)
        r.x = p.x; r.z = p.z
        r.h = wrap(K.heading(r.s))
        r.v *= 0.65
        this.event('scrape', r.t)
      }

      if (pop) {
        r.vy = T.hop
        this.wanted = Math.min(5,this.wanted+1)
        this.lift('jump')
      } else {
        r.y = K.axisY(r.s) + K.humpHeight(r.s)
        r.vy = 0
      }
    } else {
      r.airT += dt
      r.vy -= T.g * dt
      r.x += r.vx * dt
      r.y += r.vy * dt
      r.z += r.vz * dt
      this.place()
      r.dist += Math.hypot(r.vx, r.vz) * dt

      const floor = K.axisY(r.s)
      if (r.y <= floor) {
        r.y = floor
        r.air = 0
        r.vy = 0
        this.yaw = 0
        if (r.airT > 0.25) this.event('land', r.v * r.airT)
      }
    }

    r.wheel += r.v * dt / 0.34
    if (r.s >= K.LEN-5 && !r.air) this.reset(K.START,r.v,r.t)
    if (!this.done && this.bossFinish && r.dist >= this.bossFinish) {
      this.done = true
      this.event('finish', this.time)
    }
  }

  lift(why) {
    const r = this.r
    r.air = 1; r.airT = 0; r.crouch *= 0.5
    this.event(why)
  }

  place() {
    const l = K.locate(this.r.x, this.r.z, this.r.s)
    this.r.s = l.s
    this.r.t = l.t
  }
}
