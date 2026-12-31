// THE PURSUIT: what makes a chase look like one. Rear-view mirror, sparks of a side-swipe, slow-motion takedown camera, police light at the edges of the screen, the rider looking over his shoulder.
import * as THREE from 'three'
import * as K from './route.js'

const TAKE = 1.7, SLOW = 0.26
export class Pursuit {
  constructor(scene, camera, picture, renderer, traffic, hero) {
    Object.assign(this, { scene, camera, picture, renderer, traffic, hero, take: null, lastTake: -99, glanceT: 0, frame: 0, show: 0 })
    const n = 120; this.sp = Array.from({ length: n }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), t: 0 })); this.at = new Float32Array(n * 3).fill(-99); this.i = 0
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.at, 3))
    this.dots = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(8, 4.2, 1.2), size: 0.055, transparent: true, depthWrite: false })); this.dots.frustumCulled = false; scene.add(this.dots)
    // mirror: a second small camera on the rider, looking back; shown flipped, as a mirror does
    this.eye = new THREE.PerspectiveCamera(30, 3.6, 0.3, 9000); this.glass = new THREE.WebGLRenderTarget(576, 160, { type: THREE.HalfFloatType, samples: 2 })
    const m = this.mat = picture.mat.clone(); m.uniforms.tC.value = this.glass.texture; m.uniforms.uPx.value.set(1 / 576, 1 / 160); m.uniforms.uSharp.value = 0.3; m.uniforms.uLight = picture.mat.uniforms.uLight
    m.vertexShader = 'out vec2 vU;void main(){vU=position.xy*.5+.5;vU.x=1.-vU.x;gl_Position=vec4(position.xy,0.,1.);}'
    const quad = new THREE.Mesh(picture.tri.geometry, m); quad.frustumCulled = false; this.quad = new THREE.Scene().add(quad)
    this.frameBox = document.querySelector('#mirror'); this.edge = document.querySelector('#siren')
  }

  reset() { this.take = null; this.show = 0; this.frameBox.classList.remove('on'); this.edge.style.opacity = 0; for (const q of this.sp) q.t = 0 }

  burst(x, y, z, vx, vz, n) { for (let k = 0; k < n; k++) { const q = this.sp[this.i++ % this.sp.length]; q.t = 0.25 + Math.random() * 0.45; q.p.set(x, y, z); q.v.set(vx + (Math.random() - 0.5) * 6, 1 + Math.random() * 3.5, vz + (Math.random() - 0.5) * 6) } }

  // a patrol went down: the world slows, the camera cuts to it
  takedown(c, time) { if (this.take || time - this.lastTake < 9) return false; this.lastTake = time; this.take = { c, t: 0, side: Math.sign(c.t - this.hero.t) || 1 }; return true }
  get pace() { return this.take ? SLOW : 1 }

  // before the pose: where he looks, how low he sits
  act(r, near, dt) {
    const close = near && near.gap > -32 ? K.smooth(-32, -8, near.gap) : 0, beside = near && Math.abs(near.gap) < 3.5
    this.glanceT = close > 0 ? this.glanceT + dt : 0
    const want = !near || r.superman > 0.4 ? 0 : (near.t > r.t ? -1 : 1) * (beside ? 0.75 : this.glanceT % 3.4 < 0.95 && close > 0.15 ? 1 : 0)       // a look back every three seconds, at him when he is alongside
    r.glance = (r.glance ?? 0) + (want - (r.glance ?? 0)) * Math.min(1, 9 * dt); r.chased = (r.chased ?? 0) + (close - (r.chased ?? 0)) * Math.min(1, 3 * dt)
    this.edge.style.opacity = this.take ? 0 : (0.75 * (near ? K.smooth(-45, -4, near.gap) : 0)).toFixed(2)
  }

  // after the normal camera: takes it over for the takedown; gives back true on the last frame
  step(dt, slow) {
    for (let k = 0; k < this.sp.length; k++) { const q = this.sp[k]; if ((q.t -= slow) > 0) { q.v.y -= 9.81 * slow; q.p.addScaledVector(q.v, slow); if (q.p.y < K.axisY() + 0.03) { q.p.y = K.axisY() + 0.03; q.v.y *= -0.35 } } else q.p.y = -99; q.p.toArray(this.at, k * 3) }
    this.dots.geometry.attributes.position.needsUpdate = true
    for (const c of this.traffic.cops) if (c.state === 'wreck' && c.v > 3) { const p = c.mesh.position; if (Math.random() < 0.7) this.burst(p.x, p.y + 0.12, p.z, -Math.sin(-c.mesh.rotation.y) * 2, 2, 2) }
    const T = this.take; if (!T) return false
    T.t += dt; const u = T.t / TAKE, C = this.camera, p = T.c.mesh.position, l = K.locate(p.x, p.z, K.wrapS(this.hero.s + T.c.gap)), a = K.at(K.clamp(l.s - 4.6 + 1.2 * u, 0, K.LEN), K.clamp(l.t + T.side * 3.0, -8.5, 8.5))          // from behind and above, on the far side of the player: the wreck, the car it met and the player riding away
    C.position.set(a.x, p.y + 2.5 - 0.7 * u, a.z); C.fov = 50 - 9 * u; C.lookAt(p.x, p.y + 0.6, p.z); C.rotateZ(T.side * (0.10 - 0.08 * u)); C.updateProjectionMatrix(); C.updateMatrixWorld()
    if (u < 1) return false
    this.take = null; return true
  }

  // after the picture: the mirror, every second frame a new one, only while somebody is behind
  mirror(r, on) {
    const near = this.traffic.cops.some((c) => c.state !== 'off' && c.gap < 1 && c.gap > -75 && c.mesh.visible) || (this.traffic.boss.active && this.traffic.boss.distBehind < 75)
    on = on && near && !this.take && innerWidth > 760 && !this.picture.light; if (on !== !!this.show) { this.show = on; this.frameBox.classList.toggle('on', on) } if (!on) return
    const R = this.renderer, E = this.eye
    if (this.frame++ % 2 === 0) {
      E.position.set(r.x - Math.sin(r.h) * 0.9, r.y + 1.75, r.z + Math.cos(r.h) * 0.9); E.lookAt(r.x - Math.sin(r.h) * 12, r.y + 0.75, r.z + Math.cos(r.h) * 12); E.updateMatrixWorld()
      const auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(this.glass); R.render(this.scene, E); R.setRenderTarget(null); R.shadowMap.autoUpdate = auto
    }
    const b = this.frameBox.getBoundingClientRect(), k = R.domElement.width / innerWidth, H = R.domElement.height
    R.setViewport(b.left * k, H - b.bottom * k, b.width * k, b.height * k); R.autoClear = false; R.render(this.quad, this.picture.flat); R.autoClear = true; R.setViewport(0, 0, R.domElement.width, H)
  }
}
