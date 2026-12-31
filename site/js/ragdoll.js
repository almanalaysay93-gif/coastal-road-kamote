// THE CRASH: the rider becomes fourteen points held together by fixed distances (verlet), thrown by the impact, stopped by road, cars and railings.
// The points then steer the bones of the same Figure. Every hard touch is remembered: the damage screen reads it. The bike slides away on its side.
import * as THREE from 'three'
import * as K from './route.js'

const PTS = { hipL: ['thigh_l', 0.12], hipR: ['thigh_r', 0.12], shL: ['upperarm_l', 0.10], shR: ['upperarm_r', 0.10], neck: ['neck_01', 0.08], head: ['head', 0.115], elL: ['lowerarm_l', 0.05], elR: ['lowerarm_r', 0.05], haL: ['hand_l', 0.045], haR: ['hand_r', 0.045], knL: ['calf_l', 0.07], knR: ['calf_r', 0.07], ftL: ['foot_l', 0.06], ftR: ['foot_r', 0.06] }
const CORE = ['hipL', 'hipR', 'shL', 'shR', 'neck']
const RODS = [...CORE.flatMap((a, i) => CORE.slice(i + 1).map((b) => [a, b])), ['neck', 'head'], ['shL', 'elL'], ['elL', 'haL'], ['shR', 'elR'], ['elR', 'haR'], ['hipL', 'knL'], ['knL', 'ftL'], ['hipR', 'knR'], ['knR', 'ftR']]
// joints that must not fold flat: pair, least distance as a share of the stretched one
const LEAST = [['head', 'shL', 0.8], ['head', 'shR', 0.8], ['head', 'hipL', 0.85], ['head', 'hipR', 0.85], ['shL', 'haL', 0.42], ['shR', 'haR', 0.42], ['hipL', 'ftL', 0.42], ['hipR', 'ftR', 0.42], ['knL', 'shL', 0.45], ['knR', 'shR', 0.45], ['knL', 'knR', 0.5], ['elL', 'hipL', 0.3], ['elR', 'hipR', 0.3]]
export const PARTS = { head: ['head', 'neck'], chest: ['shL', 'shR'], hips: ['hipL', 'hipR'], armL: ['elL', 'haL'], armR: ['elR', 'haR'], legL: ['knL', 'ftL'], legR: ['knR', 'ftR'] }

const V = () => new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), m = new THREE.Matrix4(), a = V(), b = V(), c = V(), d = V()
const basis = (left, right, low, high) => { a.subVectors(right, left).normalize(); b.subVectors(high, low); b.addScaledVector(a, -b.dot(a)).normalize(); c.crossVectors(a, b); return new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(a, b, c)) }

export class Ragdoll {
  constructor(scene, hero) {
    this.scene = scene; this.hero = hero; this.on = false; this.mid = V()
    const n = 60; this.spark = Array.from({ length: n }, () => ({ p: V(), v: V(), t: 0 })); this.sparkAt = new Float32Array(n * 3).fill(-999); this.next = 0
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.sparkAt, 3))
    this.dots = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(7, 3.4, 0.9), size: 0.045, transparent: true, depthWrite: false })); this.dots.frustumCulled = false; this.dots.visible = false; scene.add(this.dots)
  }

  start(r, hit) {
    const { man, g, bike } = this.hero, F = [Math.sin(r.h), -Math.cos(r.h)], R = [Math.cos(r.h), Math.sin(r.h)]
    this.on = true; this.t = 0; this.near = r.s; this.from = V().set(r.x, 0, r.z); this.hits = {}; this.slid = {}; this.dots.visible = true
    g.updateMatrixWorld(true); this.P = {}
    // thrown: some of the own speed, some of the other one's, away from it and up; the chest leaves faster than the legs
    const close = Math.abs(r.v - hit.v), go = r.v * 0.42 + hit.v * 0.26, up = 2.6 + Math.min(4.2, close * 0.10), out = hit.side * (1.2 + Math.min(3.5, close * 0.07)); this.close = close
    for (const n in PTS) {
      const p = man.bone[PTS[n][0]].o.getWorldPosition(V()); if (n === 'head') { d.set(0, 0.11, 0); p.add(d) }
      const high = K.clamp((p.y - r.y - 0.3) / 1.0, 0, 1), f = go * (0.72 + 0.5 * high), l = out * (0.8 + 0.5 * high) + (Math.random() - 0.5) * 1.6, y = up * (0.75 + 0.5 * (1 - high)) + (Math.random() - 0.5)
      this.P[n] = { p, v: V().set(F[0] * f + R[0] * l, y, F[1] * f + R[1] * l), old: V(), r: PTS[n][1] }; this.hits[n] = 0; this.slid[n] = 0
    }
    // the side that met the car takes the first blow
    const s = hit.side > 0 ? 'L' : 'R', head = hit.v < 0 || close > 16
    for (const [n, k] of [['kn' + s, 0.24], ['ft' + s, 0.18], ['ha' + s, 0.16], ['hip' + s, 0.13]]) this.hits[n] = close * k
    if (head) this.hits.haL = this.hits.haR = Math.max(this.hits['ha' + s], close * 0.2)
    man.root.updateMatrixWorld(true); const M = (n) => man.rest(PTS[n][0]).multiplyScalar(man.scale)
    const span = (x, y) => (x === 'head' || y === 'head' ? M(x).distanceTo(M(y)) + 0.09 : M(x).distanceTo(M(y)))
    this.rods = RODS.map(([x, y]) => [x, y, span(x, y)])
    this.least = LEAST.map(([x, y, k]) => [x, y, k * (x === 'sh' + x[2] && y[0] === 'h' ? span(x, 'el' + x[2]) + span('el' + x[2], y) : span(x, y))])
    this.scene.attach(man.root); man.root.quaternion.identity(); man.root.position.set(0, 0, 0)

    this.bk = { x: r.x, z: r.z, y: 0, vy: 1.6 + close * 0.04, vx: F[0] * go * 0.8 - R[0] * out * 0.6, vz: F[1] * go * 0.8 - R[1] * out * 0.6, yaw: -r.h, spin: (Math.random() < 0.5 ? -1 : 1) * (2 + close * 0.10), roll: -r.lean, side: Math.random() < 0.5 ? -1 : 1, pitch: bike?.rotation.x ?? 0 }
  }

  stop() {
    if (!this.on) return
    this.on = false; this.dots.visible = false; const { man, bike } = this.hero
    bike.add(man.root); man.root.scale.setScalar(man.scale); man.root.quaternion.identity(); man.reset()
  }

  // out of the boxes of the cars, along the shortest way
  push(p, r, v, cars) {
    for (const e of cars) {
      const o = e.mesh.position, ry = e.mesh.rotation.y, co = Math.cos(ry), si = Math.sin(ry), dx = p.x - o.x, dz = p.z - o.z, x = dx * co - dz * si, z = dx * si + dz * co, X = e.hw * 0.86 + r - Math.abs(x), Z = e.hl + r - Math.abs(z)
      const top = o.y + (Math.abs(z) < e.hl * 0.55 || e.tall ? e.tall || 1.45 : 0.95) + r, Y = top - p.y
      if (X <= 0 || Z <= 0 || Y <= 0) continue
      const h = Math.hypot(v.x, v.y, v.z); if (Y < X && Y < Z) { p.y = top; v.y = Math.abs(v.y) * 0.15; return h * 0.5 }
      const [lx, lz] = X < Z ? [Math.sign(x) * X, 0] : [0, Math.sign(z) * Z], nx = lx * co + lz * si, nz = -lx * si + lz * co, l = Math.hypot(nx, nz) || 1 , vn = (v.x * nx + v.z * nz) / l
      p.x += nx; p.z += nz; if (vn < 0) { v.x -= 1.25 * vn * nx / l; v.z -= 1.25 * vn * nz / l } return Math.max(0, -vn)
    }
    return 0
  }

  step(dt, cars, thud) {
    this.t += dt; const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, P = this.P, names = Object.keys(P), B = this.bk
    const loc = K.locate(P.hipL.p.x, P.hipL.p.z, this.near); this.near = loc.s; const o = K.at(loc.s, 0), ch = Math.cos(o.h), sh = Math.sin(o.h), edge = K.HALF - 0.1
    const near = cars.filter((e) => e.drives && Math.hypot(e.mesh.position.x - P.hipL.p.x, e.mesh.position.z - P.hipL.p.z) < 14)
    for (let i = 0; i < n; i++) {
      for (const k of names) { const q = P[k]; q.v.y -= 9.81 * h; q.old.copy(q.p); q.p.addScaledVector(q.v, h) }
      for (let j = 0; j < 7; j++) {
        for (const [x, y, len] of this.rods) { d.subVectors(P[y].p, P[x].p); const l = d.length() || 1e-6; d.multiplyScalar(0.5 * (l - len) / l); P[x].p.add(d); P[y].p.sub(d) }
        for (const [x, y, len] of this.least) { d.subVectors(P[y].p, P[x].p); const l = d.length() || 1e-6; if (l < len) { d.multiplyScalar(0.25 * (l - len) / l); P[x].p.add(d); P[y].p.sub(d) } }
        for (const k of names) { const q = P[k]; if (q.p.y < K.axisY() + q.r) q.p.y = K.axisY() + q.r }
      }
      for (const k of names) {
        const q = P[k], fall = -q.v.y; q.v.subVectors(q.p, q.old).divideScalar(h); if (q.v.length() > 40) q.v.setLength(40)
        if (q.p.y <= K.axisY() + q.r + 0.002) {                       // on the road: remember the blow, a small bounce, then sliding friction
          if (fall > 1.4) { if (fall > this.hits[k]) this.hits[k] = fall; if (fall > 3) thud(fall); q.v.y = fall * 0.22 }
          const s = Math.hypot(q.v.x, q.v.z), f = Math.max(0, s - (17 + Math.max(0, fall - 1) * 60 * h) * h) / (s || 1); q.v.x *= f; q.v.z *= f; this.slid[k] += s * h
        }
        const blow = this.push(q.p, q.r, q.v, near); if (blow > this.hits[k]) this.hits[k] = blow
        const t = (q.p.x - o.x) * ch + (q.p.z - o.z) * sh, over = Math.abs(t) - edge                      // white railing on both sides
        if (over > 0) { const g = Math.sign(t), vt = (q.v.x * ch + q.v.z * sh) * g; q.p.x -= ch * g * over; q.p.z -= sh * g * over; if (vt > 0) { this.hits[k] = Math.max(this.hits[k], vt); q.v.x -= 1.3 * vt * g * ch; q.v.z -= 1.3 * vt * g * sh } }
      }
      if (!this.hero.bike) continue
      // bike: hops, falls on its side, spins and scrapes
      B.vy -= 9.81 * h; B.y += B.vy * h; if (B.y < 0) { B.y = 0; B.vy = B.vy < -1.2 ? -B.vy * 0.28 : 0 }
      B.roll += (B.side * 1.36 - B.roll) * (1 - Math.exp(-5.5 * h)); B.pitch *= Math.exp(-5 * h); B.x += B.vx * h; B.z += B.vz * h; B.yaw += B.spin * h
      if (B.y === 0) { const s = Math.hypot(B.vx, B.vz), f = Math.max(0, s - 6.2 * h) / (s || 1); B.vx *= f; B.vz *= f; B.spin *= Math.exp(-1.3 * h) * (s > 0.3 ? 1 : 0.98) }
      const p = d.set(B.x, K.axisY() + 0.3, B.z).clone(), v = b.set(B.vx, 0, B.vz).clone(); if (this.push(p, 0.45, v, near)) { B.x = p.x; B.z = p.z; B.vx = v.x; B.vz = v.z }
      const t = (B.x - o.x) * ch + (B.z - o.z) * sh, over = Math.abs(t) - edge + 0.4; if (over > 0) { const g = Math.sign(t), vt = (B.vx * ch + B.vz * sh) * g; B.x -= ch * g * over; B.z -= sh * g * over; if (vt > 0) { B.vx -= 1.4 * vt * g * ch; B.vz -= 1.4 * vt * g * sh } }
    }
    const fast = this.hero.bike ? Math.hypot(B.vx, B.vz) : 0
    if (B.y < 0.02 && fast > 2.5) for (let i = 0; i < 2; i++) { const s = this.spark[this.next++ % this.spark.length]; s.t = 0.25 + Math.random() * 0.3; s.p.set(B.x + (Math.random() - 0.5) * 0.8, K.axisY() + 0.05, B.z + (Math.random() - 0.5) * 0.8); s.v.set(B.vx * 0.7 + (Math.random() - 0.5) * 3, 1 + Math.random() * 2.2, B.vz * 0.7 + (Math.random() - 0.5) * 3) }
    this.spark.forEach((s, i) => { s.t -= dt; if (s.t > 0) { s.v.y -= 9.81 * dt; s.p.addScaledVector(s.v, dt) } else s.p.y = -999; s.p.toArray(this.sparkAt, i * 3) }); this.dots.geometry.attributes.position.needsUpdate = true
    this.speed = Math.max(...names.map((k) => P[k].v.length())); this.mid.addVectors(P.hipL.p, P.neck.p).multiplyScalar(0.5); this.draw()
  }

  // points -> bones
  draw() {
    const { man, g, bike } = this.hero, P = this.P, B = this.bk, bone = man.bone, at = (n) => bone[n].o.getWorldPosition(V())
    if (bike) {
      g.position.set(B.x, K.axisY() + B.y + (this.hero.clearance ?? .13) * Math.abs(Math.sin(B.roll)), B.z)
      g.rotation.set(0, B.yaw, B.roll, 'YXZ')
      bike.rotation.x = B.pitch
    }
    const lowMid = V().addVectors(P.hipL.p, P.hipR.p).multiplyScalar(0.5), hip = basis(P.hipL.p, P.hipR.p, lowMid, P.neck.p), chest = basis(P.shL.p, P.shR.p, lowMid, P.neck.p)
    man.root.updateMatrixWorld(true)
    const face = (n, Q) => { const x = bone[n]; x.o.parent.getWorldQuaternion(w); q.copy(Q).multiply(x.P).multiply(x.rest); x.o.quaternion.copy(w.invert()).multiply(q); x.o.updateWorldMatrix(false, true) }
    face('pelvis', hip); const was = at('pelvis'); man.root.position.add(lowMid).sub(was); man.root.updateMatrixWorld(true)
    face('spine_01', hip.clone().slerp(chest, 0.3)); face('spine_02', hip.clone().slerp(chest, 0.65)); face('spine_03', chest)
    face('neck_01', chest); bone.head.o.quaternion.copy(bone.head.rest); man.aim(bone.neck_01.o, at('neck_01'), at('head').add(d.set(0, 0.09, 0).applyQuaternion(chest)), P.head.p.clone())
    for (const [s, S] of [['l', 'L'], ['r', 'R']]) for (const [u, l, e, Q, U, L, E] of [['upperarm_', 'lowerarm_', 'hand_', chest, 'sh', 'el', 'ha'], ['thigh_', 'calf_', 'foot_', hip, 'hip', 'kn', 'ft']]) {
      face(u + s, Q); man.aim(bone[u + s].o, at(u + s), at(l + s), P[L + S].p.clone()); bone[l + s].o.quaternion.copy(bone[l + s].rest); bone[l + s].o.updateWorldMatrix(false, true)
      man.aim(bone[l + s].o, at(l + s), at(e + s), P[E + S].p.clone()); bone[e + s].o.quaternion.copy(bone[e + s].rest)
    }
  }

  // what the crash did: 0 fine, 1 scraped, 2 bruised, 3 broken. Prices are game prices.
  report() {
    const body = {}; let sum = 0
    for (const n in PARTS) { const v = Math.max(...PARTS[n].map((k) => this.hits[k])), s = Math.max(...PARTS[n].map((k) => this.slid[k])), top = n === 'head' ? [1.6, 3.2, 5.2] : [2.2, 4.4, 7]; body[n] = v > top[2] ? 3 : v > top[1] ? 2 : v > top[0] || s > 2.5 ? 1 : 0; sum += body[n] }
    const c = this.close, left = this.bk.side > 0, bike = [[`${left ? 'Left' : 'Right'} mirror`, 450, 0], [`${left ? 'Clutch' : 'Brake'} lever`, 350, 0], ['Side fairing', 2800, 0], [left ? 'Shift pedal' : 'Exhaust can', left ? 600 : 3900, 10], ['Headlight', 1900, 14], ['Handlebar', 1400, 18], ['Front fork', 5200, 24], ['Front rim', 3600, 32], ['Frame', 14500, 42]].filter((x) => c >= x[2])
    return { body, bike: bike.map(([n, p]) => [n, p]), bill: bike.reduce((x, y) => x + y[1], 0), health: Math.max(4, Math.round(100 - sum * 4.6)), thrown: Math.hypot(this.mid.x - this.from.x, this.mid.z - this.from.z) }
  }
}
