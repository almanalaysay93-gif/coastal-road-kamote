// THE ROUTE: 1:1 OpenStreetMap alignment of Davao City Coastal Road (Bago Aplaya -> Talomo -> Tulip Drive -> Times Beach -> Bucana -> Roxas Rotunda -> M. Roxas Extension).
// Origin (0,0) = 7.04434°N, 125.53183°E (Bago Aplaya). +y up, -z north, +x east. +t = Davao Gulf side, -t = inland city side.
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
export const mix = (a, b, k) => a + (b - a) * k

// Real OpenStreetMap waypoints (metres from Bago Aplaya, 140m spacing)
const OSM_PTS = [
  [0.0, 0.0], [80.2, 120.4], [181.1, 223.1], [314.2, 293.2], [411.6, 408.2],
  [429.5, 547.8], [642.1, 476.5], [760.1, 397.6], [890.8, 323.8], [1022.5, 249.2],
  [1157.2, 170.9], [1301.1, 98.8], [1467.2, 31.1], [1608.4, -19.3], [1762.2, -72.8],
  [1920.7, -126.9], [2074.5, -162.5], [2239.0, -197.4], [2389.6, -220.7], [2617.5, -231.4],
  [2788.9, -231.3], [2971.3, -219.8], [3115.9, -199.1], [3259.2, -138.2], [3422.3, -65.0],
  [3585.4, 8.1], [3748.5, 81.3], [3881.2, 156.4], [4036.9, 280.0], [4158.0, 354.0],
  [4287.6, 440.9], [4401.6, 542.3], [4537.3, 611.9], [4678.4, 609.6], [4826.2, 575.3],
  [4967.1, 565.0], [5138.5, 571.0], [5312.0, 539.7], [5452.8, 505.2], [5668.5, 422.7],
  [5804.8, 367.1], [5960.8, 303.3], [6104.7, 252.7], [6415.5, 171.7], [6548.9, 144.4],
  // Tulip: travel around the seaward half of the rotunda.
  [6600,133], [6617,135], [6633,148], [6647,151], [6662,146], [6676,127], [6691,117],
  [6765,104], [6990,66], [7330,4], [7660,-56], [7870,-92],
  [7985,-136], [8185,-249], [8400,-374], [8615,-500], [8710,-594],
  [8750,-740], [8770,-1018], [8777,-1140], [8811,-1256], [8871,-1356], [8975,-1497],
  [9083,-1644], [9210,-1813], [9341,-1994], [9402,-2076],
  // Roxas Rotunda on the left hand, then the exit: M. Roxas Extension up to M. Roxas Avenue
  [9450,-2130], [9488,-2180], [9509,-2234], [9506,-2290], [9482,-2338], [9430,-2400], [9368,-2465],
  [9295,-2545], [9217,-2640], [9140,-2732],
]

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
}

// Dense sample of Catmull-Rom spline, then re-sample at uniform STEP = 0.5 m
const dense = []
for (let i = 0; i < OSM_PTS.length - 1; i++) {
  const p0 = OSM_PTS[Math.max(0, i - 1)], p1 = OSM_PTS[i]
  const p2 = OSM_PTS[i + 1], p3 = OSM_PTS[Math.min(OSM_PTS.length - 1, i + 2)]
  for (let k = 0; k < 40; k++) {
    const t = k / 40
    dense.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t)])
  }
}
dense.push(OSM_PTS[OSM_PTS.length - 1])

// Smooth dense polyline slightly to remove GPS vertex kinks
for (let pass = 0; pass < 3; pass++) {
  for (let i = 1; i < dense.length - 1; i++) {
    dense[i][0] = 0.25 * dense[i - 1][0] + 0.5 * dense[i][0] + 0.25 * dense[i + 1][0]
    dense[i][1] = 0.25 * dense[i - 1][1] + 0.5 * dense[i][1] + 0.25 * dense[i + 1][1]
  }
}

const cum = [0]
for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]))

export const HALF = 7.7 // 15.4m carriageway + green bike lane + red-tiled joggers' lane
export const STEP = 0.5
export const LEN = Math.floor(cum[cum.length - 1] / STEP) * STEP
export const START = 16

const N = Math.round(LEN / STEP) + 1
const ROAD_Y = 6.5 // DPWH 6.50m coastal embankment height above Davao Gulf (y = 0)
const X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N), H = new Float64Array(N), BEND = new Float64Array(N)
Y.fill(ROAD_Y)

let di = 0
for (let i = 0; i < N; i++) {
  const s = i * STEP
  while (di < cum.length - 2 && cum[di + 1] < s) di++
  const span = Math.max(1e-6, cum[di + 1] - cum[di])
  const f = clamp((s - cum[di]) / span, 0, 1)
  X[i] = mix(dense[di][0], dense[di + 1][0], f)
  Z[i] = mix(dense[di][1], dense[di + 1][1], f)
}
for (let i = 0; i < N - 1; i++) H[i] = Math.atan2(X[i + 1] - X[i], -(Z[i + 1] - Z[i]))
H[N - 1] = H[N - 2]
for (let i = 1; i < N - 1; i++) {
  const dh = Math.atan2(Math.sin(H[i + 1] - H[i - 1]), Math.cos(H[i + 1] - H[i - 1]))
  BEND[i] = dh / (2 * STEP)
}

export const wrapS = (s) => ((s % LEN) + LEN) % LEN
const read = (A, s) => {
  const w = clamp(s, 0, LEN)
  const f = clamp(w / STEP, 0, N - 1.001), i = f | 0
  return A[i] + (A[i + 1] - A[i]) * (f - i)
}
const readH = (s) => {
  const w = clamp(s, 0, LEN)
  const f = clamp(w / STEP, 0, N - 1.001), i = f | 0
  const dh = Math.atan2(Math.sin(H[i + 1] - H[i]), Math.cos(H[i + 1] - H[i]))
  return H[i] + dh * (f - i)
}

export const axisY = () => ROAD_Y
export const slope = () => 0
export const curve = (s) => read(BEND, s)
export const heading = (s) => readH(s)

export function at(s, t = 0) {
  const h = heading(s)
  return { x: read(X, s) + Math.cos(h) * t, y: ROAD_Y, z: read(Z, s) + Math.sin(h) * t, h }
}

export function locate(x, z, near = -1) {
  let best = 1e9, k = 0
  const a = near < 0 ? 0 : clamp(Math.round(near / STEP) - 80, 0, N - 1)
  const b = near < 0 ? N : Math.min(N, a + 161)
  const step = near < 0 ? 8 : 2
  for (let i = a; i < b; i += step) {
    const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2
    if (d < best) { best = d; k = i }
  }
  let s = k * STEP, t = 0
  for (let i = 0; i < 3; i++) {
    const h = heading(s), dx = x - read(X, s), dz = z - read(Z, s)
    t = dx * Math.cos(h) + dz * Math.sin(h)
    s = clamp(s + dx * Math.sin(h) - dz * Math.cos(h), 0, LEN)
  }
  return { s, t, d: Math.hypot(x - read(X, s), z - read(Z, s)) }
}

const hash = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v) }
export const noise = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g)
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}

// inland ground when t is already known: the barangay lies about 3 m below the road
export const lay = (x, z, t) => {
  const out = -t - (HALF + 1.5)
  return ROAD_Y - smooth(0, 5, out) * (3.1 - 1.3 * (noise(x / 40, z / 40) - 0.5))
}

export function ground(x, z) {
  const l = locate(x, z)
  if (l.s > ROXAS + 30) return Math.abs(l.t) <= HALF + 1.2 ? ROAD_Y : lay(x, z, -Math.abs(l.t))      // behind the rotunda there is town on both sides
  if (Math.abs(l.t) <= HALF + 1.2) return ROAD_Y
  if (l.t > HALF + 1.2) {
    const seaOut = l.t - (HALF + 1.2)
    return mix(ROAD_Y, -0.8, smooth(0, 6.0, seaOut))
  }
  return lay(x, z, l.t)
}

export const ROXAS = Math.round(locate(9502, -2210).s)   // middle of the Roxas Rotunda
export const GOAL = ROXAS + 130                          // the ride is won here, on M. Roxas Extension
export const crossings = [1564,5404,7431,ROXAS]
export const humps = [510,1490,5325,7350,8940]
export const spans = [[3850,4510],[9049,9529]]
export const onBridge = s => spans.some(([a,b]) => s >= a && s <= b)
export const junction = (s,pad=0) => crossings.some(c => Math.abs(s-c)<(c>=7431?59:12)+pad)
// openings in the right hand edge: Dumalag, and the coastal road that goes on behind the Roxas Rotunda
export const mouth = s => Math.abs(s-5404)<10 || Math.abs(s-ROXAS)<13
export const ONWARD = [[9508,-2207],[9590,-2230],[9719,-2276],[9783,-2311],[9844,-2382],[9934,-2520],[10040,-2653]]
// town on the right hand side too: between M. Roxas Extension and the coastal road
export const townRight = (x, z) => {
  let i = 0; while (i < ONWARD.length - 2 && ONWARD[i + 1][0] < x) i++
  const [a, b] = [ONWARD[i], ONWARD[i + 1]]
  return x <= a[0] || z < a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) - 14
}
export function humpHeight(s) {
  for (const h of humps) if (Math.abs(s-h)<1.5) return .15*Math.cos((s-h)*Math.PI/3)**2
  return 0
}
