// CUT SCENES: the opening, the Coastal Patrol patrol and the boss intro, played live with the models of the game while the ride stands still. Nothing of the ride is touched, so it goes on exactly where it stopped.
// Camera after the Pinoy 3D factory: every shot moves, speed peaks at 40 % of a move, pushes land on the word, a hard cut only on a change of subject.
import { impoundSet, impoundAudio } from './impound.js'
import * as THREE from 'three'
import * as K from './route.js'

const ease = (t) => { t = K.clamp(t, 0, 1); return t < 0.4 ? t * t / 0.4 : 1 - (1 - t) ** 2 / 0.6 }
const mix = K.mix, sm = K.smooth, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), SPEED = 23

// lines: [second, words]. clips: [sound, second, volume]. shots: camera place and the point it looks at, each as [metres ahead, up, right] of the subject, then the lens; go: when and how long the move takes.
// act(t, dt, c): puts the actors and gives back where the subjects are: { name: [s, t across the road] }
const SCENES = {
  impound: { at:2850, length:8.4, card:['',''], clips:[] },
  intro: {
    length: 14.6, jolt: 11.7, dark: 0.96, at: 905, card: ['KAMOTE', 'Coastal Road, Davao City', 11.8, 14.2],
    clips: [['intro_vo', 0.4, 1.0], ['boss_rev', 6.4, 0.30, 1.6], ['meme/kamote_end', 11.7, 0.95]],
    lines: [[0.4, 'Davao City Coastal Road.'], [2.8, 'Tahimik. Maayos.'], [4.8, 'Walang pasaway.'], [6.3, 'Pero may isang kamote...'], [9.3, 'Walang helmet.'], [10.4, 'Walang takot.'], [11.7, 'SA KAMOTE RIN TAYO MAMAMATAY!'], [13.5, '']],
    shots: [
      { t: 0.0, who: 'road', from: [[-14, 11, 7], [70, 4, -8], 52], to: [[2, 3.4, 4], [70, 5, -8], 44], go: [0.0, 3.6] },                               // down from the sky, Mount Apo ahead
      { t: 3.75, who: 'road', from: [[34, 1.0, 6.9], [48, 1.5, -2.5], 42], to: [[37, 1.3, 6.4], [30, 1.6, -2.0], 40], go: [0.2, 2.0] },                   // a jeepney goes by, everything in order
      { t: 6.3, who: 'hero', from: [[1.35, 0.20, 1.25], [0.15, 0.28, 0.0], 40], to: [[2.0, 0.95, 1.35], [0.0, 0.95, 0.0], 38], go: [0.9, 1.5] },          // flip-flops on the pegs, then up
      { t: 9.1, who: 'hero', from: [[2.3, 1.30, -1.1], [0.0, 1.25, 0.0], 36], to: [[1.35, 1.50, -0.60], [0.25, 1.40, 0.0], 32], go: [0.1, 0.8] },         // the bare head on "helmet"
      { t: 11.55, who: 'hero', from: [[5.5, 0.45, 1.9], [0, 1.0, 0.0], 50], to: [[-4.6, 1.75, 0.9], [7, 1.2, 0.0], 60], go: [0.5, 2.0] },                 // he takes off on the rear wheel, the camera falls in behind him
    ],
    act(t, dt, c) {
      const go = Math.max(0, t - 11.35), v = Math.min(24, go * 10), sH = 948 + (go < 2.4 ? 5 * go * go : 28.8 + 24 * (go - 2.4)), tH = 4.3
      c.rider(sH, tH, dt, { look: 0, flat: 0, lean: 0, v, wheelie: sm(0.15, 0.6, go) * (1 - sm(2.2, 2.9, go)), taunt: sm(10.35, 10.7, t) * (1 - sm(11.1, 11.35, t)) })
      const j = c.traffic.entities.find((e) => e.kind === 'jeepney').mesh, x = c.traffic.entities.find((e) => e.kind === 'taxi').mesh
      if (t < 6.3) { c.place(j, 975 - 11 * t, -1.5, Math.PI); c.place(x, 890 + 12 * t, 1.5, 0) } else j.visible = x.visible = false
      return { hero: [sH, tH], road: [905, 0] }
    },
  },
  boss: {
    length: 9.4, jolt: 4.95, dark: 0.80, card: ['TATAY D', 'Ang Tatay ng Kalsada', 5.0, 6.5],
    clips: [['boss_vo', 0.6, 1.0], ['boss_rev', 2.3, 0.85], ['boss_hit', 4.95, 0.7]],
    lines: [[0.6, 'Teka...'], [1.65, "ano 'yung ilaw na 'yon?"], [3.7, 'Naku po...'], [4.95, 'Si Tatay!'], [6.0, 'Takbo, kamote, takbo!'], [7.9, '']],
    shots: [
      { t: 0.0, who: 'hero', from: [[3.4, 1.25, 1.5], [-1, 1.15, 0.0], 36], to: [[1.7, 1.55, 1.25], [-14, 1.05, -0.9], 24], go: [1.2, 1.7] },       // over his shoulder, back down the road: a light
      { t: 3.35, who: 'boss', from: [[1.9, 0.30, 1.25], [0.55, 0.38, 0.0], 40], to: [[2.6, 0.75, 0.75], [0.3, 0.95, 0.0], 38], go: [0.35, 1.2] },   // front wheel, up to the headlamp
      { t: 4.95, who: 'boss', from: [[2.5, 1.15, -0.75], [-0.1, 1.42, 0.05], 34], to: [[1.35, 1.50, -0.52], [-0.25, 1.60, 0.0], 30], go: [0.0, 0.7] }, // on "Tatay": the face
      { t: 6.55, who: 'hero', from: [[2.8, 0.55, -2.0], [-3.5, 0.95, -0.2], 46], to: [[6.6, 0.80, -2.0], [-3.0, 1.0, -0.6], 40], go: [0.2, 2.3] },  // both: he lies flat, the boss fills the road behind
    ],
    act(t, dt, c) {
      const sH = c.along(SPEED * t), tH = 2.1, tB = 0.7
      c.rider(sH, tH, dt, { look: sm(0.9, 1.5, t) * (1 - sm(6.1, 6.5, t)), flat: sm(6.9, 7.5, t), lean: Math.sin(t * 1.1) * 0.03 })
      const gap = t < 3.35 ? mix(-85, -46, t / 3.35) : t < 6.55 ? mix(-30, -20, (t - 3.35) / 3.2) : mix(-9.5, -4.6, sm(6.55, 9.4, t)), sB = Math.max(0, sH + gap), m = c.traffic.boss.mesh       // always gaining
      c.bike(m, sB, tB, t, dt); const nod = sm(5.35, 5.6, t) * (1 - sm(5.7, 6.1, t)); m.userData.f.turn('head', 0.10 - 0.16 * nod, 0.30 * sm(4.9, 5.3, t) * (1 - sm(6.3, 6.6, t)), 0)       // turns to the lens, one slow nod
      c.lamp(m, 0, 0.90, -0.86, t, t > 4.95 && t < 6.55 ? 0.35 : 1)
      return { hero: [sH, tH], boss: [sB, tB] }
    },
  },
  patrol: {
    length: 7.9, jolt: 4.6, dark: 0.90, card: ['COASTAL PATROL', 'Walang helmet? Huli ka!', 4.65, 5.85],
    clips: [['patrol_vo', 0.5, 1.0], ['patrol_siren', 2.2, 0.16], ['boss_hit', 4.6, 0.5]],
    lines: [[0.5, 'Uy, boss!'], [1.85, 'Nasaan ang helmet mo?'], [3.75, 'Ayan na...'], [4.6, 'COASTAL PATROL!'], [5.8, 'Huli ka!'], [6.9, '']],
    shots: [
      { t: 0.0, who: 'hero', from: [[3.0, 1.10, 1.5], [0.2, 0.95, 0.0], 38], to: [[1.35, 1.52, 0.62], [0.30, 1.38, 0.0], 32], go: [0.7, 1.2] },         // push to the bare head on "helmet"
      { t: 2.45, who: 'post', from: [[-3.6, 1.15, -2.1], [0, 1.25, 0.0], 44], to: [[-2.5, 1.45, -1.2], [0, 1.52, 0.0], 38], go: [0.3, 1.2] },            // the officer watches him fly past
      { t: 4.5, who: 'lead', from: [[8.0, 0.40, 1.3], [-2, 1.0, 0.0], 40], to: [[4.3, 0.75, 0.9], [-1.5, 1.10, 0.0], 38], go: [0.0, 0.8] },             // on the name: four bikes, all lights
      { t: 5.9, who: 'hero', from: [[2.8, 0.70, -2.2], [-4, 1.0, -0.2], 46], to: [[7.2, 1.25, -2.3], [-4.5, 0.9, -0.4], 42], go: [0.1, 1.9] },          // the whole pack on his back
    ],
    act(t, dt, c) {
      const sH = c.along(SPEED * t), tH = 2.1, post = [c.along(SPEED * 3.0), 5.2], pm = c.traffic.entities.find((e) => e.kind === 'checkpoint').mesh, p = K.at(...post), f = pm.userData.f
      c.rider(sH, tH, dt, { look: sm(5.75, 6.05, t) * (1 - sm(6.75, 7.05, t)), flat: sm(7.05, 7.5, t), lean: Math.sin(t * 1.3) * 0.04 })
      pm.visible = true; pm.position.set(p.x, p.y, p.z); pm.rotation.set(0, -p.h, 0); pm.userData.wave(t * 5); f.turn('neck_01', 0, 0.35 * sm(2.8, 3.3, t), 0); f.turn('head', 0, -0.35 + 1.05 * sm(2.7, 3.3, t), 0)
      const lead = Math.max(6, sH + (t < 4.5 ? -90 : t < 5.9 ? -26 : mix(-9, -6.2, sm(5.9, 7.9, t)))), pack = [[0, 0.2], [-2.6, 2.3], [-2.9, -1.9], [-5.6, 0.5], [-5.9, -3.3], [-6.2, 3.4]]
      c.traffic.cops.forEach((o, i) => { const [ds, dt2] = pack[i % 6]; c.bike(o.mesh, lead + ds + Math.sin(t * 1.7 + i) * 0.25, 0.8 + dt2, t + i, dt); o.mesh.userData.flash(t + i * 0.13) })
      c.lamp(c.traffic.cops[0].mesh, 0, 0.92, -0.72, t, t > 4.35 ? 0.55 : 0)
      return { hero: [sH, tH], post, lead: [lead, 1.0] }
    },
  },
}

export class Cutscene {
  constructor(scene, hero, traffic, camera, picture, sfx) {
    this.impound = impoundSet(scene)
    Object.assign(this, { hero, traffic, camera, picture, sfx, on: false })
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.12, 'rgba(255,240,205,.75)'); g.addColorStop(0.4, 'rgba(255,215,150,.16)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128)
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: new THREE.Color(2.2, 2.0, 1.7), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); this.glow.visible = false; scene.add(this.glow)
    this.line = document.querySelector('#cutLine'); this.card = document.querySelector('#cutCard'); this.name = this.card.querySelector('b'); this.under = this.card.querySelector('span')
  }

  start(name, r, done) {
    const S = this.S = SCENES[name]; this.on = true; this.t = 0; this.done = done; this.s0 = S.at ?? Math.min(r.s, K.LEN - 260); this.lampOf = [this.hero.g, 0, 0, 0, 0, 0]           // the road ends at the loop: keep the whole scene on it
    this.card.className = name; this.name.textContent = S.card[0]; this.under.textContent = S.card[1]; this.line.textContent = ''; document.body.classList.add('cut'); this.glow.visible = true
    this.hidden = [{mesh:this.traffic.falls.layer}, ...this.traffic.entities, ...this.traffic.cops, this.traffic.boss].map((e) => [e.mesh, e.mesh.visible]); for (const [m] of this.hidden) m.visible = false
    this.r = { x: 0, y: 0, z: 0, h: 0, pitch: 0, lean: 0, v: SPEED, wheel: 0, crouch: 0, wheelie: 0, superman: 0, stand: 0 }; this.lampLight = this.picture.mat.uniforms.uLight.value
    this.voices = S.clips.map((c) => this.sfx.clip(...c))
    if (S === SCENES.impound) {
      this.hero.g.visible=false
      this.glow.visible=false
      this.impound.root.visible=true
      this.voices.push(impoundAudio(this.sfx.ctx))
    }
  }

  end() {
    if (!this.on) return
    if (this.S === SCENES.impound) {
      this.impound.root.visible=false
      this.hero.g.visible=true
    }
    this.on = false; this.card.className = ''; this.glow.visible = false; document.body.classList.remove('cut'); for (const [m, v] of this.hidden) m.visible = v
    this.picture.mat.uniforms.uLight.value = this.lampLight; for (const stop of this.voices) stop(); this.done()
  }

  along(d) { return this.s0 + d }
  rider(s, t, dt, { look, flat, lean, v = SPEED, wheelie = 0, taunt = 0 }) {
    const { man } = this.hero; Object.assign(this.r, K.at(s, t), { superman: flat, v, wheelie, taunt, pitch: wheelie * 0.36, wheel: this.r.wheel + v * dt / 0.295, lean }); this.hero.pose(this.r, 0, dt)
    if (look > 0) { man.turn('neck_01', 0.2, 0.55 * look, 0); man.turn('head', 0.2, 1.0 * look, 0) }
  }
  bike(m, s, t, clock, dt) { const p = K.at(s, t); m.visible = true; m.position.set(p.x, p.y + Math.sin(clock * 61) * 0.0025, p.z); m.rotation.set(0, -p.h, Math.sin(clock * 0.9) * 0.025, 'YXZ'); for (const w of m.userData.wheels) w.rotation.x -= (SPEED + 5) * dt / 0.33 }
  place(m, s, t, turn) { const p = K.at(s, t); m.visible = true; m.position.set(p.x, p.y, p.z); m.rotation.set(0, -p.h + turn, 0) }
  // headlamp: a big star from afar, only a rim of light up close
  lamp(m, x, y, z, t, k) { this.lampOf = [m, x, y, z, t, k] }
  // a place given from a subject: along the road, up, to the right
  spot([s, t], [f, u, r]) { const p = K.at(K.clamp(s + f, 0, K.LEN), t + r); return new THREE.Vector3(p.x, p.y + u, p.z) }

  step(dt) {
    this.t += dt; const t = this.t, S = this.S; if (t >= S.length) return this.end()
    if (S === SCENES.impound) {
      this.impound.frame(t,this.camera)
      this.line.textContent = t<2.05 ? 'Huli ka!' : t<6.6 ? 'COASTAL PATROL  /  IMPOUND' : 'Motor ko?'
      return
    }
    const who = S.act(t, dt, this), k = S.shots.findLast((q) => q.t <= t), u = t - k.t, e = ease((u - k.go[0]) / k.go[1]), C = this.camera
    const at = this.spot(who[k.who], mix3(k.from[0], k.to[0], e)), to = this.spot(who[k.who], mix3(k.from[1], k.to[1], e))
    const hit = t > S.jolt ? Math.exp(-(t - S.jolt) * 7) : 0, w = t * 1.6, amp = 0.012 + 0.05 * hit
    at.x += Math.sin(w * 1.3) * amp; at.y += Math.cos(w * 0.9) * amp + Math.sin(t * 80) * 0.03 * hit; at.z += Math.sin(w * 1.9 + 1) * amp                         // hand-held, never dead; a jolt on the name
    C.position.copy(at); C.fov = mix(k.from[2], k.to[2], e) - 1.2 * u; C.lookAt(to); C.updateProjectionMatrix(); C.updateMatrixWorld()

    const [m, x, y, z, , op] = this.lampOf; m.updateMatrixWorld(); const d = m.localToWorld(this.glow.position.set(x, y, z)).distanceTo(C.position); this.glow.scale.setScalar(K.clamp(d * 0.10, 0.45, 6) * (1 + 0.05 * Math.sin(t * 23))); this.glow.material.opacity = op
    this.picture.mat.uniforms.uLight.value = this.lampLight * mix(1, S.dark, sm(0, 1.5, t))
    const say = S.lines.findLast(([a]) => a <= t)?.[1] ?? ''; if (this.line.textContent !== say) this.line.textContent = say
    for (const [cls, on] of [['show', t > S.card[2] && t < S.card[3]], ['gone', t >= S.card[3]]]) this.card.classList.toggle(cls, on)
  }
}
