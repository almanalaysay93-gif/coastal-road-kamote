// TRAFFIC, ENFORCERS & Tatay D: Blender cars and jeepneys, MakeHuman runners, cyclists, Coastal Patrol, LTO and the boss on his cruiser. Rules of the road and of the chase are here too.
import * as THREE from 'three'
import * as K from './route.js'
import { MODEL, Figure, sleeper } from './models.js'
import { PHONE } from './touch.js'
import { blob } from './world.js'
import { headlights } from './night.js'

const skins = new Map(), pictures = new THREE.TextureLoader()
function car(model, colour, w, d) {
  const g = new THREE.Group(), o = MODEL[model].clone(true), jeep = model.includes('jeepney'); g.add(o, blob(w * 1.35, d * 1.16)); headlights(g, jeep ? 0.56 : 0.62, jeep ? 0.98 : 0.72, d / 2 - (jeep ? 0.30 : 0.10), d / 2 - 0.05, jeep ? 0.78 : 0.88)
  if (colour) o.traverse((m) => {
    if (!m.isMesh) return
    if (!skins.has(colour)) { const c = m.material.clone(), t = pictures.load(`./assets/cars/${colour}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; c.map = t; skins.set(colour, c) }
    m.material = skins.get(colour)
  })
  return g
}

function person(name, scale) { const g = new THREE.Group(), f = new Figure(name, scale); g.add(f.root, blob(0.75, 0.75)); g.userData.f = f; return g }

function run(f, ph, k = 1) {
  const s = Math.sin(ph), c = Math.cos(ph)
  f.root.position.y = Math.abs(c) * 0.07 * k - 0.02
  f.turn('pelvis', -0.10, -s * 0.12, 0); f.turn('spine_02', -0.06, s * 0.22, 0); f.turn('head', 0.10, 0, 0)
  for (const [n, q] of [['l', 1], ['r', -1]]) {
    const a = q * s, b = q * c                                       // a: thigh forward, b: it is on its way forward
    f.turn(`thigh_${n}`, 0.18 + 0.72 * a * k, 0, q * 0.09); f.turn(`calf_${n}`, -(0.30 + 0.95 * Math.max(0, b) + 0.25 * Math.max(0, -a)) * k); f.turn(`foot_${n}`, 0.12 - 0.35 * Math.max(0, -a))
    f.turn(`upperarm_${n}`, -0.75 * a * k + 0.05, 0, q * 0.52); f.turn(`lowerarm_${n}`, 0.95 + 0.25 * -a, 0, q * 0.1)
  }
}

const stopFace = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#d01f22'; x.fillRect(0, 0, 128, 128)
  x.fillStyle = '#fff'; x.font = '900 40px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('STOP', 64, 66); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 })
})()
const white = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.45 }), orange = new THREE.MeshStandardMaterial({ color: 0xf25a0c, roughness: 0.5 })
function paddle() {
  const g = new THREE.Group(), oct = (r, d, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2), m); o.position.y = 0.42; o.castShadow = true; return o }
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 8), white); stick.position.y = 0.12
  const a = new THREE.Mesh(new THREE.CircleGeometry(0.165, 8, Math.PI / 8), stopFace), b = a.clone(); a.position.set(0, 0.42, 0.012); b.position.set(0, 0.42, -0.012); b.rotation.y = Math.PI
  g.add(oct(0.185, 0.018, white), stick, a, b); return g
}
const coneG = new THREE.CylinderGeometry(0.035, 0.17, 0.68, 14).translate(0, 0.38, 0), baseG = new THREE.BoxGeometry(0.42, 0.05, 0.42).translate(0, 0.025, 0), bandG = new THREE.CylinderGeometry(0.076, 0.108, 0.16, 14).translate(0, 0.46, 0)
function cone(x, z) { const g = new THREE.Group(); for (const [a, m] of [[coneG, orange], [baseG, orange], [bandG, white]]) { const o = new THREE.Mesh(a, m); o.castShadow = true; g.add(o) } g.position.set(x, 0, z); return g }

function makeEnforcer(isLTO) {
  const g = person(isLTO ? 'char_lto' : 'char_patrol', 1.02), f = g.userData.f, p = paddle(); f.root.rotation.y = Math.PI; g.add(cone(-1.1, 0), cone(1.1, 0), p); f.grip(0.9)
  f.turn('thigh_l', 0, 0, 0.05); f.turn('thigh_r', 0, 0, -0.05); f.turn('upperarm_l', 0.05, 0, 0.50); f.turn('lowerarm_l', -0.35, 0, 0.15)
  g.userData.wave = (ph) => {
    const y = 1.42 + Math.sin(ph) * 0.05, x = -0.36 + Math.sin(ph * 0.5) * 0.07
    g.updateWorldMatrix(true, true); f.turn('head', 0, Math.sin(ph * 0.25) * 0.35, 0); f.reach('upperarm_r', 'lowerarm_r', 'hand_r', x, y, 0.22, -0.8, -1, 0.1); f.point('hand_r', 'middle_01_r', 0, 1, 0.15)
    p.position.set(x, y + 0.07, 0.25); p.rotation.set(0.05, 0, -0.06 + Math.sin(ph) * 0.12)
  }
  return g
}

function makeCyclist() {
  const g = person('char_cyclist', 1.03), f = g.userData.f, b = MODEL.bike_road.clone(true); g.add(b); f.grip(0.9); f.sit(0, 0.99, 0.20, 0.86, 0.85)
  g.updateMatrixWorld(true)
  for (const [n, k] of [['l', -1], ['r', 1]]) { f.reach(`upperarm_${n}`, `lowerarm_${n}`, `hand_${n}`, k * 0.205, 0.97, -0.40, k, -0.6, 0.3); f.point(`hand_${n}`, `middle_01_${n}`, 0, -0.35, -1) }
  g.userData.pedal = (ph) => {
    g.updateWorldMatrix(true, true)
    for (const [n, k] of [['l', -1], ['r', 1]]) { const a = ph + (k > 0 ? Math.PI : 0); f.reach(`thigh_${n}`, `calf_${n}`, `foot_${n}`, k * 0.10, 0.40 + Math.sin(a) * 0.165, 0.14 - Math.cos(a) * 0.165, k * 0.1, 0.4, -1); f.point(`foot_${n}`, `ball_${n}`, 0, -0.55, -1) }
  }
  g.userData.pedal(0.6)
  return g
}

function makeTatay() {
  const g = new THREE.Group(), b = MODEL.bike_cruiser.clone(true), f = new Figure('char_tatay', 1.09); g.add(b, f.root, blob(1.3, 2.9)); f.grip(1); g.updateMatrixWorld(true)
  f.sit(0, 0.87, 0.30, 0.30, 0.9); g.updateMatrixWorld(true)
  for (const [n, k] of [['l', -1], ['r', 1]]) {
    f.reach(`upperarm_${n}`, `lowerarm_${n}`, `hand_${n}`, k * 0.40, 1.13, -0.17, k * 0.9, -0.5, 0.2); f.point(`hand_${n}`, `middle_01_${n}`, k * 0.15, -0.3, -1)
    f.reach(`thigh_${n}`, `calf_${n}`, `foot_${n}`, k * 0.25, 0.33, -0.24, k * 0.5, 0.6, -1); f.point(`foot_${n}`, `ball_${n}`, k * 0.15, -0.35, -1)
  }
  g.userData.wheels = ['WheelR', 'WheelF'].map((n) => b.getObjectByName(n)); g.userData.f = f; headlights(g, 0, 0.90, 0.92, 1.15, 0.66, 20); return g
}

const amber = new THREE.MeshBasicMaterial({ color: 0xffa010 }), lampG = new THREE.BoxGeometry(0.16, 0.10, 0.05)
function signals(g, x, y, z) { return [-1, 1].map((k) => { const m = new THREE.Mesh(lampG, amber); m.position.set(k * x, y, z); m.visible = false; g.add(m); return m }) }

const plateText = (() => {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const x = cv.getContext('2d'); x.fillStyle = '#f3c10c'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#15171b'; x.font = '900 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('COASTAL', 128, 31); x.fillText('PATROL', 128, 68)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 })
})()
const RED = new THREE.Color(6, 0.15, 0.1), BLUE = new THREE.Color(0.1, 0.5, 7), OFF = new THREE.Color(0.04, 0.05, 0.08)
function makeCop() {
  const g = new THREE.Group(), b = MODEL.bike_patrol.clone(true), f = new Figure('char_patrol_moto', 1.06); g.add(b, f.root, blob(1.2, 2.6)); f.grip(1)
  f.sit(0, 0.98, 0.24, 0.42, 0.85); g.updateMatrixWorld(true)
  for (const [n, k] of [['l', -1], ['r', 1]]) {
    f.reach(`upperarm_${n}`, `lowerarm_${n}`, `hand_${n}`, k * 0.35, 1.155, -0.20, k * 0.9, -0.4, 0.3); f.point(`hand_${n}`, `middle_01_${n}`, k * 0.12, -0.3, -1)
    f.reach(`thigh_${n}`, `calf_${n}`, `foot_${n}`, k * 0.19, 0.47, 0.16, k * 0.4, 0.5, -1); f.point(`foot_${n}`, `ball_${n}`, k * 0.12, -0.4, -1)
    for (const [y, z] of [[0.72, 0.62]]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.12), plateText); t.position.set(k * 0.4545, y, z); t.rotation.y = k * Math.PI / 2; g.add(t) }
  }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.11), plateText); back.position.set(0, 1.02, 1.034); g.add(back)
  const bulbs = [[-0.22, 1.22, 0.90], [0.22, 1.22, 0.90], [-0.20, 1.12, -0.59], [0.20, 1.12, -0.59]].map(([x, y, z]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); g.add(m); return m })
  // arms and head of the officer. point: "to the side!", right arm at the edge of the road; grab: -1 / 1 = snatches at the player on his left / right; look: turns his head there
  const arm = { l: 0, r: 0 }, kind = { l: 'grab', r: 'point' }; let gaze = 0
  const order = (point, t, dt, grab = 0, look = 0) => {
    gaze += (look - gaze) * Math.min(1, 7 * dt); if (Math.abs(gaze) > 0.01) f.turn('head', 0.12, -0.85 * gaze, 0)
    for (const [n, k] of [['l', -1], ['r', 1]]) {
      const want = grab === k || (k === 1 && point && !grab); if (want) kind[n] = grab === k ? 'grab' : 'point'; if (!want && arm[n] === 0) continue
      arm[n] = K.clamp(arm[n] + (want ? 5 : -4) * dt, 0, 1); const e = arm[n] * arm[n] * (3 - 2 * arm[n]), G = kind[n] === 'grab', w = Math.sin(t * (G ? 13 : 8)) * (G ? 0.16 : 0.10) * e; g.updateWorldMatrix(true, true)
      f.reach(`upperarm_${n}`, `lowerarm_${n}`, `hand_${n}`, k * (0.35 + (G ? 0.52 : 0.42) * e) + w, 1.155 + (G ? 0.12 : 0.27) * e, -0.20 - (G ? 0.16 : 0.10) * e, k * 0.4, -0.9, 0.3); f.point(`hand_${n}`, `middle_01_${n}`, k * (0.12 + 0.9 * e), -0.3 + 0.15 * e, -1 + 0.8 * e)
    }
  }
  g.userData = { order, wheels: ['WheelR', 'WheelF'].map((n) => b.getObjectByName(n)), flash(t) { const k = Math.floor(t * 9) % 4; bulbs.forEach((m, i) => m.material.color.copy((i % 2 === 0) === (k < 2) && k % 2 === 0 ? (i % 2 ? BLUE : RED) : OFF)) } }
  headlights(g, 0, 0.92, 0.78, 1.0, 0.86, 18); g.visible = false; return g
}

// a road block: two patrol bikes across the lane, an officer, cones and a striped barrier
function makeBlock() {
  const g = new THREE.Group(), e = makeEnforcer(false), bikes = [-0.95, 0.95].map((x, i) => { const b = MODEL.bike_patrol.clone(true); b.position.set(x, 0, -0.7); b.rotation.y = i ? 1.15 : -1.15; g.add(b); return b })
  e.position.set(0, 0, 0.7); g.add(e, cone(-2.0, 0.9), cone(2.0, 0.9), cone(-2.05, -0.4), cone(2.05, -0.4))
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32; const x = cv.getContext('2d'); x.fillStyle = '#f3c10c'; x.fillRect(0, 0, 256, 32); x.fillStyle = '#15171b'; for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 32, 32); x.lineTo(i * 32 + 16, 32); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32 + 16, 0); x.fill() }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const bar = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.24, 0.06), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); bar.position.set(0, 0.86, 0.15); bar.castShadow = true; g.add(bar)
  const bulbs = [-1.6, -0.6, 0.6, 1.6].map((px) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial()); m.position.set(px, 1.05, 0.15); g.add(m); return m })
  g.userData.wave = (ph) => { e.userData.wave(ph); const k = Math.floor(ph * 1.2) % 2; bulbs.forEach((m, i) => m.material.color.copy(i % 2 === k ? (i % 2 ? BLUE : RED) : OFF)) }
  g.visible = false; return g
}

export function traffic(scene) {
  const entities = []
  let seed = 101
  const rnd = () => { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0; return (seed >>> 0) / 4294967296 }

  const sedans = ['sedan_silver', 'sedan_red', '', 'sedan_blue'], suvs = ['suv_silver', 'suv_green', 'suv_grey', '']
  const taxiStyles = [
    { style: 'white' },
    { style: 'yellow' },
    { style: 'black' },
  ]
  const lanes = [-4.3, -1.5, 1.5, 4.3] // 4-lane asphalt carriageway (NO center barrier): the two on the left come towards the player, the two on the right go along

  for (let i = 0; i < 28; i++) {
    const s = 90 + (i / 28) * (K.LEN - 140)
    const lanePick = i % 4
    const isTaxi = i % 3 === 0
    const isJeep = !isTaxi && (i % 5 === 0 || i % 8 === 1)
    const isVan = !isTaxi && !isJeep && i % 7 === 0
    const t = lanes[lanePick]
    const spd = isJeep ? 8.5 + rnd() * 3.5 : isVan ? 11 + rnd() * 3 : isTaxi ? 16 + rnd() * 7 : 12.5 + rnd() * 9   // m/s: jeepneys crawl, some taxis fly
    const dir = t < 0 ? -1 : 1
    const ts = taxiStyles[(i / 3 | 0) % taxiStyles.length]
    const isSuv = !isTaxi && !isJeep && !isVan && i % 2 === 0
    const mesh = isTaxi ? car(`car_taxi_${ts.style}`, 0, 1.7, 4.4) : isJeep ? car(i % 2 ? 'car_jeepney_b' : 'car_jeepney_a', 0, 1.95, 5.6) : isVan ? car('car_van', 0, 1.85, 4.6) : car(isSuv ? 'car_suv' : 'car_sedan', (isSuv ? suvs : sedans)[(i / 2 | 0) % 4], 1.7, 4.3)
    scene.add(mesh)
    entities.push({ kind: isTaxi ? 'taxi' : isJeep ? 'jeepney' : isVan ? 'van' : 'car', mesh, s, t, lane: lanePick, targetT: undefined, dir, v: spd * dir, cruise: spd, drives: true, tall: isJeep ? 1.95 : isVan ? 2.05 : 0, blink: 0, side: 0, think: rnd() * 2, lamps: signals(mesh, isJeep ? 0.86 : isVan ? 0.80 : 0.76, isJeep ? 0.95 : isVan ? 0.66 : 0.88, isJeep ? 2.83 : isVan ? 2.37 : 2.2), hw: isJeep || isVan ? 1.05 : 1.0, hl: isJeep ? 2.75 : isVan ? 2.35 : 2.2 })
  }

  for (let i = 0; i < 18; i++) {
    const s = 70 + (i / 18) * (K.LEN - 100)
    const isRunner = i % 2 === 0
    // Runners & cyclists on BOTH bright red outer paths (t ~ ±6.3..7.1)
    const side = i % 3 === 0 ? -1 : 1
    const t = side * (6.3 + rnd() * 0.8)
    const mesh = isRunner ? person(i % 4 === 0 ? 'char_runner_a' : 'char_runner_b', 1.04) : makeCyclist()
    scene.add(mesh)
    entities.push({
      kind: isRunner ? 'runner' : 'cyclist',
      mesh, s, t,
      v: isRunner ? (i % 4 === 0 ? 3.2 : -3.0) : 6 + rnd() * 3,
      hw: 0.45, hl: 0.8, phase: rnd() * 6.28,
    })
  }

  for (let i = 0; i < 12; i++) {
    const s = 260 + i * 270
    const isLTO = i % 3 === 2                                  // two Coastal Patrol checkpoints for every LTO one
    const t = i % 2 === 0 ? 5.0 : -5.0                 // at the edge: they close one outer lane
    const mesh = makeEnforcer(isLTO)
    scene.add(mesh)
    entities.push({ kind: isLTO ? 'lto' : 'checkpoint', mesh, s, t, v: 0, hw: 1.25, hl: 0.7, phase: i })
  }

  const tatayMesh = makeTatay()
  tatayMesh.visible = false
  scene.add(tatayMesh)
  const boss = { active: false, s: 0, t: 0, v: 26, distBehind: 140, mesh: tatayMesh }

  // Coastal Patrol: up to six patrol bikes, one after the other. They catch up, come alongside, then cut in. gap: metres ahead of the player (negative = behind)
  let halt = 0, pardon = 0                                   // seconds the player stands at the side, and the time until which a paid ticket protects
  let hits = 0, hitAt = 0                                      // side-swipes taken: the third one is the arrest, one is forgiven after 8 to 11 s
  const block = { e: { kind: 'checkpoint', mesh: makeBlock(), s: 0, t: 99, v: 0, hw: 1.9, hl: 1.1, phase: 2 }, on: false, next: 45 }; scene.add(block.e.mesh); entities.push(block.e)
  let rest = 0                                               // no new attack before this time
  // from: second of the ride, stars: wanted level from which this one joins
  const cops = [[22, 0], [36, 0], [52, 0], [70, 1], [60, 3], [80, 4]].map(([from, stars], i) => { const mesh = makeCop(); scene.add(mesh); return { mesh, from, stars, roll: 0, spin: 0, turn: 0, side: i % 2 ? -1 : 1, state: 'off', gap: -90, t: 0, v: 0, clock: 0 } })
  const delta = (a, b) => { const d = K.wrapS(a - b); return d > K.LEN / 2 ? d - K.LEN : d }
  const free = (e, lane, r, back, front) => {
    const t = lanes[lane]; if (t === undefined || t * e.dir < 0) return false          // nobody overtakes on the side of the others
    for (const o of entities) { if (o === e || Math.min(Math.abs(o.t - t), Math.abs((o.targetT ?? o.t) - t)) > o.hw + e.hw + 0.05) continue; const d = delta(o.s, e.s) * e.dir; if (d > -(back + o.hl) && d < front + o.hl) return false }
    const d = delta(r.s, e.s) * e.dir; return !(Math.abs(r.t - t) < e.hw + 0.7 && d > -(e.hl + 5) && d < e.hl + 4)     // never sideways into the player: a swerve always leaves 5 m
  }
  const drive = (e, r, dt, onEvent) => {
    let room = 1e9, lead = 0
    const see = (s, t, hw, hl, v) => { if (Math.min(Math.abs(t - e.t), Math.abs(t - (e.targetT ?? e.t))) > hw + e.hw - 0.1) return; const d = delta(s, e.s) * e.dir; if (d > 0 && d - hl - e.hl < room) { room = d - hl - e.hl; lead = v * e.dir } }
    let sp = e.v * e.dir
    for (const o of entities) if (o !== e) see(o.s, o.t, o.hw, o.hl, o.v)
    see(r.s, r.t, 0.4, 1, r.v)
    const want = room < 8 + sp * 0.9 + Math.max(0, -lead) ? Math.min(e.cruise, Math.max(0, lead + (room - 5) * 0.7)) : e.cruise
    if (e.stun > 0) { e.stun -= dt; sp *= Math.exp(-3.5 * dt) } else sp = Math.max(0, sp + (want - sp) * Math.min(1, (want < sp ? 4 : 0.9) * dt))   // the one that hit the player stops
    e.v = sp * e.dir
    e.horn = (e.horn ?? 0) - dt; if (e.dir < 0 && lead < -5 && room < 70 && e.horn < 0) { e.horn = 3; onEvent('honk') }                    // the player is on the wrong side
    // overtake when the one in front is slower; taxis also change lanes just because the player comes near
    const taxi = e.kind === 'taxi', ds = delta(e.s, r.s); e.think -= dt
    if (e.targetT === undefined && e.think <= 0) {
      e.think = 0.4
      const stuck = room < 34 && lead < e.cruise - 1.2, tease = taxi && ds > 14 && ds < 46 && r.v > e.v && Math.random() < 0.22
      if (stuck || tease) {
        const order = Math.random() < 0.5 ? [-1, 1] : [1, -1], k = order.find((q) => free(e, e.lane + q, r, 7, 16))
        if (k) { e.lane += k; e.side = k * e.dir; e.targetT = lanes[e.lane]; e.blink = taxi ? 0.45 : 0.9; if (Math.abs(ds) < 60 && taxi) onEvent('honk') }
      }
    }
    let vt = 0
    if (e.targetT !== undefined) {
      if (e.blink > 0) e.blink -= dt
      else { const d = e.targetT - e.t; vt = Math.sign(d) * Math.min(taxi ? 3.6 : 2.1, Math.abs(d) * 2.6 + 0.15); e.t += vt * dt; if (Math.abs(e.targetT - e.t) < 0.04) { e.t = e.targetT; e.targetT = undefined; e.think = taxi ? 1.5 : 3 } }
    }
    e.yaw = (e.yaw ?? 0) + (Math.atan2(vt * e.dir, Math.max(6, sp)) * 1.2 - (e.yaw ?? 0)) * Math.min(1, 7 * dt)
    const on = e.targetT !== undefined && (e.wink = (e.wink ?? 0) + dt) % 0.36 < 0.2; e.lamps[0].visible = on && e.side < 0; e.lamps[1].visible = on && e.side > 0
  }

  const chase = (c, i, ride, dt, onEvent) => {
    const r = ride.r, say = (n) => onEvent('patrol', n)
    if (c.state === 'off') { if (ride.time < c.from || ride.wanted < c.stars || ride.down) return; c.state = 'chase'; c.gap = -85; c.t = r.t; c.v = r.v + 6; c.clock = 0; c.mesh.visible = true; say(i ? 'more' : 'start') }
    if (c.state === 'wreck') {                                                      // on its side, spinning, sparks; then a new one takes the place far behind
      c.clock += dt; c.v = Math.max(0, c.v - 10 * dt); c.gap = Math.max(-400, c.gap + (c.v - r.v) * dt); c.spin *= Math.exp(-1.5 * dt); c.turn += c.spin * dt; c.roll += (c.side * 1.42 - c.roll) * (1 - Math.exp(-5 * dt)); c.t = K.clamp(c.t + c.side * 1.6 * Math.exp(-2 * c.clock) * dt, -7, 7)
      const p = K.at(K.wrapS(r.s + c.gap), c.t); c.mesh.position.set(p.x, p.y + 0.10 * Math.abs(Math.sin(c.roll)) + Math.max(0, 1.5 * c.clock - 4.9 * c.clock * c.clock), p.z); c.mesh.rotation.set(0, -p.h + c.turn, -c.roll, 'YXZ'); c.mesh.userData.order(false, ride.time, dt)
      if (c.clock > 3.2) { c.state = 'drop'; c.clock = 0; c.gap = -100; c.v = 20; c.roll = c.turn = c.lean = 0 }
      return
    }
    const W = ride.wanted ?? 0, two = W >= 3 ? 2 : 1                                // stars: 3 and more = two attack at once, from both sides
    c.clock += dt; const others = cops.filter((o) => o !== c && (o.state === 'flank' || o.state === 'ram')), busy = others.length >= two, calm = !ride.down && ride.time > ride.safe + 1.5
    const obeys = Math.abs(r.t) > 5.2 && r.v < 9                                   // the player pulls over: nobody rams, they stop behind
    let goal = -7 - i * 5, tt = r.t + c.side * 1.5
    if (c.state === 'chase' && c.gap > -26 && c.clock > (W >= 3 ? 0.7 : 1.5) && ride.time > rest && !busy && calm) { c.state = 'flank'; c.clock = 0; c.side = others.length ? -others[0].side : r.t > 3.4 ? -1 : r.t < -3.4 ? 1 : c.side; c.smart = Math.random() < 0.55 + 0.07 * W; say('flank') }
    if (obeys && (c.state === 'flank' || c.state === 'ram')) { c.state = 'flank'; goal = -3.5; tt = r.t; if (c.clock > 7) { c.state = 'chase'; c.clock = 0 } }
    else if (c.state === 'flank' && c.smart && entities.some((o) => { const d = delta(o.s, r.s + c.gap); return d > -1 && d < 24 && Math.abs(o.t - (r.t + c.side * 2)) < o.hw + 0.6 })) { goal = -4.5; tt = r.t; c.clock = Math.min(c.clock, 0.4) }      // a car is in the way: a clever one waits behind, the others can be led into it
    else if (c.state === 'flank') { goal = 0.9; tt = r.t + c.side * 2.0; if (Math.abs(c.gap - goal) < 0.8 && c.clock > 1.3 - 0.14 * W) { c.state = 'ram'; c.clock = 0 } else if (c.clock > 9) { c.state = 'drop'; c.clock = 0; say('escape') } }
    if (c.state === 'ram') { goal = 0.7; tt = r.t; if (c.clock > 1.5 + 0.15 * W) { c.state = 'drop'; c.clock = 0; say('escape') } }
    if (c.state === 'drop') { rest = Math.max(rest, ride.time + [2.4, 2.0, 1.6, 1.0, 0.6, 0.3][W] - Math.max(0, c.clock)); goal = -34 - i * 4; if (c.clock > 5 - 0.6 * W) { c.state = 'chase'; c.clock = 0 } }

    // in line they keep clear of cars; alongside they only look at the player, so they can be led into a car
    let limit = 1e9, hit = false; const s = r.s + c.gap
    for (const o of entities) {
      const d = delta(o.s, s), lat = Math.abs(o.t - c.t); if (d < -5 || d > 26) continue
      if (Math.abs(d) < o.hl + 0.8 && lat < o.hw + 0.25 && (c.state === 'flank' || c.state === 'ram')) hit = o      // only an attack can end in a car
      if (c.state !== 'ram' && c.state !== 'flank' && Math.abs(o.t - tt) < o.hw + 0.75) tt = o.t + (c.t >= o.t ? 1 : -1) * (o.hw + 0.95)
      if (c.state !== 'ram' && d > 0 && lat < o.hw + 0.4) limit = Math.min(limit, Math.max(4, o.v + Math.max(0, d - o.hl - 2) * 0.9))
    }
    tt = K.clamp(tt, -7.0, 7.0)
    const top = Math.max(37.5 + W * 1.1, W >= 4 ? r.v + 1.2 : 0), pace = Math.min(c.gap < -22 ? top + 6 : top, limit, Math.max(4, r.v + K.clamp((goal - c.gap) * 1.2, -10, 8 + W)))     // 135 km/h alongside without stars, 155 with five; more to catch up. Superman gets away up to three stars
    c.v += (pace - c.v) * Math.min(1, 3.5 * dt); c.gap = Math.max(-110, c.gap + (c.v - r.v) * dt)
    if (c.state === 'chase' && !ride.down && c.gap < -105 && c.clock > 2) {
      c.state='drop'; c.clock=-4; say('escape')
    }
    const vt = K.clamp((tt - c.t) * 3.2, -1, 1) * (c.state === 'ram' ? 4.6 + 0.3 * W : 3.6); c.t += vt * dt; c.lean = (c.lean ?? 0) + (vt * 0.13 - (c.lean ?? 0)) * Math.min(1, 7 * dt)
    if (hit && !ride.down && c.gap > -40) { c.state = 'wreck'; c.clock = 0; c.gap = Math.min(c.gap, delta(hit.s, r.s) - hit.hl - 1.3); c.v = Math.min(c.v, Math.max(0, hit.v) * 0.75); c.side = Math.sign(c.t - r.t) || 1; c.spin = c.side * -5; c.turn = 0; c.roll = 0; ride.unbanked += 300; ride.chainT = 4; say('wreck'); onEvent('takedown', c); return }
    if (hits > 0 && ride.time - hitAt > (W < 4 ? 8 : 11)) { hits--; hitAt = ride.time }
    if (c.state !== 'drop' && c.clock > 0 && calm && !obeys && !ride.down && Math.abs(c.gap) < 1.9 && Math.abs(c.t - r.t) < 0.78 && r.y < K.axisY(r.s) + 0.7) {
      const away = Math.sign(r.t - c.t) || 1; hits++; hitAt = ride.time
      if (hits >= 3) { hits = 0; c.state = 'drop'; c.clock = 0; ride.fall('patrol', { v: c.v, side: away }); onEvent('crash', 'patrol'); c.gap = -25; say('huli') }
      else { ride.shove = away * 7.5; r.v *= 0.90; c.state = 'chase'; c.clock = -0.9; c.t -= away * 0.35; c.side = -away; onEvent('bump', { hits, x: (r.x + c.mesh.position.x) / 2, z: (r.z + c.mesh.position.z) / 2, c }) }
    }
    const p = K.at(K.wrapS(r.s + c.gap), c.t), u = c.mesh.userData
    c.mesh.position.set(p.x, p.y, p.z); c.mesh.rotation.set(0, -p.h - vt * 0.03, -c.lean, 'YXZ'); for (const w of u.wheels) w.rotation.x -= c.v * dt / 0.315; u.flash(ride.time + i * 0.17); u.order(c.state === 'flank', ride.time, dt, c.state === 'ram' && c.gap > -2.5 ? Math.sign(r.t - c.t) : 0, c.gap > -9 && c.state !== 'drop' ? Math.sign(r.t - c.t) : 0)
  }

  for (const o of [...entities, ...cops, boss]) sleeper(o.mesh)
  const nearCooldown = new Map()

  return {
    boss, entities, cops, block,
    get hits() { return hits },
    reset() {
      boss.active = false; boss.mesh.visible = false; boss.distBehind = 140
      nearCooldown.clear()
      rest = halt = pardon = hits = 0; block.on = false; block.next = 45; block.e.t = 99; block.e.mesh.visible = false
      for (const c of cops) { c.state = 'off'; c.mesh.visible = false; c.gap = -90 }
    },
    // a taunt: whoever chases comes at once. Gives back who heard it
    provoke(ride) {
      const c = cops.filter((o) => o.state === 'chase' && o.gap > -45).sort((a, b) => b.gap - a.gap)[0]
      if (c) { rest = 0; c.clock = 9; return 'patrol' }
      if (boss.active && boss.distBehind < 45) return 'boss'
      return entities.some((e) => e.kind !== 'lto' && Math.abs(delta(e.s, ride.r.s)) < 16) ? 'car' : ''
    },
    // room to get going again after a crash
    clear(ride) {
      hits = 0; if (block.on && delta(block.e.s, ride.r.s) < 90) { block.on = false; block.e.t = 99; block.e.mesh.visible = false }
      for (const e of entities) if (e.drives) { e.stun = 0; const d = delta(e.s, ride.r.s); if (d > -22 && d < 45 && e.t > -2.6) e.s = K.wrapS(ride.r.s + (d > 0 ? 1 : -1) * 700) }
      for (const c of cops) if (c.state !== 'off') { c.gap = Math.min(c.gap, -40); c.state = 'chase'; c.clock = 0; c.roll = c.turn = 0 }
    },
    update(dt, ride, onEvent) {
      const r = ride.r
      const bossStart = 170

      for (const e of entities) {
        if (e.drives) drive(e, r, dt, onEvent)
        e.s = K.wrapS(e.s + e.v * dt)
        // Keep traffic dense around the rider: anything far behind or far ahead respawns 180-600 m ahead, out of sight
        if (e.kind !== 'lto' && e.kind !== 'checkpoint') {
          let d0 = K.wrapS(e.s - r.s); if (d0 > K.LEN / 2) d0 -= K.LEN
          if (d0 < -80 || d0 > 650) {
            if (e.drives) { e.targetT = undefined; e.v = e.cruise * e.dir; e.stun = 0 }
            for (let k = 0; k < 10; k++) {
              e.s = K.wrapS(r.s + 180 + Math.random() * 420); if (!e.drives) break
              e.lane = ((Math.random() * 2) | 0) + (e.dir > 0 ? 2 : 0); e.t = lanes[e.lane]; if (!entities.some((o) => o !== e && Math.abs(delta(o.s, e.s)) < 16 && Math.min(Math.abs(o.t - e.t), Math.abs((o.targetT ?? o.t) - e.t)) < o.hw + e.hw + 0.1)) break
            }
          }
        }

        const dsRaw = K.wrapS(e.s - r.s)
        const ds = dsRaw > K.LEN / 2 ? dsRaw - K.LEN : dsRaw
        const p = K.at(e.s, e.t)
        e.mesh.position.set(p.x, p.y, p.z)
        e.mesh.rotation.y = -p.h + ((e.dir ?? Math.sign(e.v)) < 0 ? Math.PI : 0) - (e.yaw ?? 0)

        const near = ds < (PHONE ? 130 : 260) && ds > (PHONE ? -12 : -30), u = e.mesh.userData
        if (u.f) e.mesh.visible = near; else if (e.drives) e.mesh.visible = ds > -90 && ds < (PHONE ? 420 : 700)                                  // people are skinned: far away they are not drawn at all
        if (near) {
          if (e.kind === 'runner') run(u.f, ride.time * 9 + e.phase)
          else if (e.kind === 'cyclist') u.pedal(-ride.time * 8 - e.phase)
          else if (u.wave) u.wave(ride.time * 4 + e.phase)
        }

        if (!ride.done && !ride.down && Math.abs(ds) < e.hl + 0.85) {
          const dtLat = Math.abs(r.t - e.t)
          const edgeClear = dtLat - (e.hw + 0.36)
          if (edgeClear < 0 && r.v < 4 && !e.drives) continue                        // people walk around somebody who stands
          if (edgeClear < 0 && ride.time > ride.safe && r.y < K.axisY(r.s) + 0.7) {
            ride.fall(e.kind, { v: e.v, side: Math.sign(r.t - e.t) || 1 }); if (e.drives) e.stun = 6
            onEvent('crash', e.kind)
          } else if (edgeClear >= 0 && edgeClear <= 1.0 && r.v > 11.1) { // >= 40 km/h
            const last = nearCooldown.get(e) ?? -9
            if (ride.time - last > 2.5) {
              nearCooldown.set(e, ride.time)
              const res = ride.addClosePass(edgeClear)
              onEvent('nearmiss', { kind: e.kind, ...res })
            }
          }
        }
      }

      // road block: from three stars on, one lane stays open
      if (block.on) {
        const d = delta(block.e.s, r.s)
        if (d < -25) { block.on = false; block.e.t = 99; block.e.mesh.visible = false; if (!ride.down) { ride.unbanked += 200; ride.chainT = 4; onEvent('patrol', 'blockpass') } }
      } else if (!ride.down && ride.wanted >= 3 && ride.time > block.next && r.s + 330 < K.LEN && !K.junction(K.wrapS(r.s + 260), 25)) {
        const outer = Math.random() < 0.5; Object.assign(block.e, { s: r.s + 260, t: outer ? 5.2 : 1.35, hw: outer ? 2.05 : 1.7 }); block.on = true; block.next = ride.time + 24; block.e.mesh.visible = true
        for (const o of entities) if (o.drives && o.dir > 0 && Math.abs(delta(o.s, block.e.s)) < 16) o.s = K.wrapS(o.s + 70)
        onEvent('patrol', outer ? 'blockR' : 'blockL')
      }

      if (!ride.done) cops.forEach((c, i) => chase(c, i, ride, dt, onEvent))
      // stopped on the red path with a patrol close by: a ticket, and they leave the player alone for a while
      halt = !ride.down && r.v < 2.5 && Math.abs(r.t) > 5.7 && ride.time > pardon && cops.some((c) => c.state !== 'off' && c.state !== 'drop' && c.gap > -30) ? halt + dt : 0
      if (halt > 0.8) { halt = 0; pardon = ride.time + 18; rest = pardon; hits = 0; for (const c of cops) if (c.state !== 'off') { c.state = 'drop'; c.clock = -12 } onEvent('patrol', 'ticket') }

      if (!ride.done && !ride.down && ride.time >= bossStart) {
        if (!boss.active) {
          boss.active = true
          boss.distBehind = 135
          boss.s = K.wrapS(r.s - boss.distBehind)
          boss.t = r.t
          boss.mesh.visible = true
          onEvent('boss')
        }
        const elapsedBoss = ride.time - bossStart
        const catchSpeed = Math.max(r.v + 3.6 + elapsedBoss * 0.06, 34 + elapsedBoss * 0.35)
        boss.distBehind = Math.max(0, boss.distBehind - (catchSpeed - r.v) * dt)
        boss.s = K.wrapS(r.s - boss.distBehind)
        boss.t += (r.t - boss.t) * Math.min(1, 3.8 * dt)
        const bp = K.at(boss.s, boss.t)
        boss.mesh.position.set(bp.x, bp.y, bp.z)
        boss.mesh.rotation.y = -bp.h
        boss.mesh.rotation.z = -(r.t - boss.t) * 0.12; for (const w of boss.mesh.userData.wheels) w.rotation.x -= catchSpeed * dt / 0.34

        if (boss.distBehind <= 1.8) {
          ride.bank()
          ride.done = true
          ride.caughtByTatay = true
          onEvent('caught', ride.time)
        }
      }
    },
  }
}
