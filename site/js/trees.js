// TROPICAL PALMS: instanced coconut palms along the Davao Coastal Road esplanade & inland median, swaying in sea breeze.
import * as THREE from 'three'
import * as K from './route.js'

export const wind = { time: { value: 0 }, dir: { value: new THREE.Vector3(0.9, -0.4, 1) } }
export const GUST = `
uniform float uTime; uniform vec3 uWind;
float gust(vec2 w){
  vec2 d = normalize(uWind.xy);
  float u = dot(w, d), v = dot(w, vec2(-d.y, d.x));
  float a = sin((u - 9.*uTime)/32. + 1.5*sin(v/55. + uTime*.06));
  float b = sin((u - 13.*uTime)/14. + 1.2*sin(v/34. + 2.));
  return smoothstep(.30, .86, .5 + .30*a + .16*b);
}`

function palmGeo(fronds, seed) {
  const P = [], N = [], C = []
  const rnd = () => { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0; return (seed >>> 0) / 4294967296 }
  const tri = (a, b, c, na, nb, nc, col) => { P.push(...a, ...b, ...c); N.push(...na, ...nb, ...nc); for (let i = 0; i < 3; i++) C.push(...col[i]) }

  // Curved coconut trunk (6 segments)
  const segs = 6, sides = 6, H = 7.4, bend = 0.55
  for (let s = 0; s < segs; s++) {
    const k0 = s / segs, k1 = (s + 1) / segs
    const y0 = k0 * H, y1 = k1 * H
    const x0 = bend * k0 * k0, x1 = bend * k1 * k1
    const r0 = 0.20 * (1 - 0.55 * k0), r1 = 0.20 * (1 - 0.55 * k1)
    const c0 = [0.22, 0.16, 0.11], c1 = [0.26, 0.19, 0.13]
    for (let i = 0; i < sides; i++) {
      const a = i / sides * 6.283, b = (i + 1) / sides * 6.283
      const p00 = [x0 + Math.cos(a) * r0, y0, Math.sin(a) * r0]
      const p01 = [x0 + Math.cos(b) * r0, y0, Math.sin(b) * r0]
      const p10 = [x1 + Math.cos(a) * r1, y1, Math.sin(a) * r1]
      const p11 = [x1 + Math.cos(b) * r1, y1, Math.sin(b) * r1]
      const na = [Math.cos(a), 0.1, Math.sin(a)], nb = [Math.cos(b), 0.1, Math.sin(b)]
      tri(p00, p10, p01, na, na, nb, [c0, c1, c0])
      tri(p01, p10, p11, nb, na, nb, [c0, c1, c1])
    }
  }

  // Drooping feathered palm fronds radiating from crown (bend, H, 0)
  const cx = bend, cy = H
  for (let f = 0; f < fronds; f++) {
    const ang = (f / fronds) * 6.283 + (rnd() - 0.5) * 0.28
    const len = 2.6 + rnd() * 0.9
    const lift = 0.5 + (f % 3) * 0.42
    const dx = Math.cos(ang), dz = Math.sin(ang)
    const px = -dz, pz = dx
    const steps = 4
    for (let j = 0; j < steps; j++) {
      const u0 = j / steps, u1 = (j + 1) / steps
      const q0 = [cx + dx * u0 * len, cy + lift * u0 - 1.35 * u0 * u0, dz * u0 * len]
      const q1 = [cx + dx * u1 * len, cy + lift * u1 - 1.35 * u1 * u1, dz * u1 * len]
      const w0 = 0.55 * Math.sin(u0 * 2.7 + 0.35), w1 = 0.55 * Math.sin(u1 * 2.7 + 0.35)
      const col0 = [0.07, 0.20, 0.05], col1 = [0.14, 0.32, 0.07]
      const nUp = [0, 1, 0]
      tri([q0[0] + px * w0, q0[1] - 0.1, q0[2] + pz * w0], q1, q0, nUp, nUp, nUp, [col1, col1, col0])
      tri([q0[0] - px * w0, q0[1] - 0.1, q0[2] - pz * w0], q0, q1, nUp, nUp, nUp, [col1, col0, col1])
      if (j < steps - 1) {
        tri([q0[0] + px * w0, q0[1] - 0.1, q0[2] + pz * w0], [q1[0] + px * w1, q1[1] - 0.1, q1[2] + pz * w1], q1, nUp, nUp, nUp, [col1, col1, col0])
        tri([q0[0] - px * w0, q0[1] - 0.1, q0[2] - pz * w0], q1, [q1[0] - px * w1, q1[1] - 0.1, q1[2] - pz * w1], nUp, nUp, nUp, [col1, col0, col1])
      }
    }
  }

  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3))
  return g
}

const grow = (m, depth) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = wind.time
    s.uniforms.uWind = wind.dir
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nin vec4 iA; in vec2 iB;${GUST}`)
      .replace('#include <beginnormal_vertex>', 'float cy = cos(iB.x), sy = sin(iB.x); mat3 Ry = mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy); vec3 objectNormal = Ry * normal;')
      .replace('#include <begin_vertex>', `
        ${depth ? 'float cy = cos(iB.x), sy = sin(iB.x); mat3 Ry = mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy);' : ''}
        vec3 q = Ry * position * iA.w;
        float hh = max(0., position.y) / 8.0, g = gust(iA.xz) * uWind.z;
        vec2 e = normalize(uWind.xy);
        q.xz += e * iA.w * hh * hh * (.08 + .45 * g) * (1. + .45 * sin(uTime * 2.2 + iB.x * 30.));
        q.y += length(position.xz) * (.03 + .08 * g) * sin(uTime * 4.5 + iB.x * 60.);
        vec3 transformed = q + iA.xyz;`)
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= mix(vec3(.82,.96,.88), vec3(1.18,1.04,.75), iB.y);')
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #if NUM_DIR_LIGHTS > 0
        float back = pow(max(0., dot(normalize(-vViewPosition), directionalLights[0].direction)), 3.);
        outgoingLight += diffuseColor.rgb * vec3(1., .82, .38) * back * 1.6 * smoothstep(.0, .02, diffuseColor.g - diffuseColor.r);
      #endif
      #include <opaque_fragment>`)
  }
  return m
}

export function forest(scene, count = 1600) {
  const cells = new Map()
  let seed = 17
  const rnd = () => { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0; return (seed >>> 0) / 4294967296 }
  let made = 0

  // Photo-accurate Davao Coastal Road: NO palm trees along the roadside — only sparse distant inland trees far behind neighborhoods (-t < -65m)
  for (let s = 0; s < K.LEN && made < 450; s += 45) {
    const p = K.at(s + rnd() * 14, -68 - 55 * rnd())
    const key = Math.floor(p.x / 48) + ',' + Math.floor(p.z / 48)
    if (!cells.has(key)) cells.set(key, { t: [], c: new THREE.Vector3(), r: 48 })
    cells.get(key).t.push([p.x, K.ground(p.x, p.z) - 0.1, p.z, 0.9 + 0.5 * rnd(), rnd() * 6.283, rnd()])
    made++
  }

  for (const c of cells.values()) {
    let x = 0, y = 0, z = 0
    for (const t of c.t) { x += t[0]; y += t[1]; z += t[2] }
    c.c.set(x / c.t.length, y / c.t.length + 4, z / c.t.length)
  }

  const make = (geo, max, shadow) => {
    const A = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage)
    const B = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2).setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute('iA', A); geo.setAttribute('iB', B); geo.instanceCount = 0
    const m = new THREE.Mesh(geo, grow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide })))
    m.frustumCulled = false; m.castShadow = m.receiveShadow = shadow
    if (shadow) m.customDepthMaterial = grow(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), true)
    scene.add(m)
    return { m, A, B, n: 0, max }
  }

  const near = make(palmGeo(11, 3), 500, true), far = make(palmGeo(7, 5), count, false)
  const fr = new THREE.Frustum(), M = new THREE.Matrix4(), last = new THREE.Vector3(1e9), dir = new THREE.Vector3(), was = new THREE.Vector3(), ball = new THREE.Sphere()
  const put = (o, t) => { if (o.n >= o.max) return; const i = o.n++; o.A.array.set([t[0], t[1], t[2], t[3]], i * 4); o.B.array.set([t[4], t[5]], i * 2) }

  return {
    trees: made,
    near: 110,
    update(cam, dt) {
      wind.time.value += dt
      cam.getWorldDirection(dir)
      if (last.distanceTo(cam.position) < 4 && dir.dot(was) > 0.995) return
      last.copy(cam.position); was.copy(dir); near.n = far.n = 0
      fr.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
      for (const c of cells.values()) {
        const d = c.c.distanceTo(cam.position)
        ball.center.copy(c.c); ball.radius = c.r + 8
        if (d > this.near && !fr.intersectsSphere(ball)) continue
        for (const t of c.t) put(Math.hypot(t[0] - cam.position.x, t[2] - cam.position.z) < this.near ? near : far, t)
      }
      for (const o of [near, far]) {
        o.m.geometry.instanceCount = o.n
        for (const a of [o.A, o.B]) { a.clearUpdateRanges(); a.addUpdateRange(0, o.n * a.itemSize); a.needsUpdate = true }
      }
    },
  }
}
