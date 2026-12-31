// DAY AND NIGHT: one switch for the whole scene. No light is added or taken away when it flips, only their strength changes, so nothing has to be compiled again.
import * as THREE from 'three'

const loader = new THREE.TextureLoader(), glowMap = (file, flip) => { const t = loader.load(`./assets/${file}`); t.colorSpace = THREE.SRGBColorSpace; t.flipY = flip; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t }
export const uNight = { value: 0 }          // shared by the sky and the road

const disc = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (let i = 0; i <= 12; i++) { const u = i / 12; g.addColorStop(u, `rgba(255,255,255,${(Math.exp(-6.5 * u) * (1 - u) ** 1.5).toFixed(4)})`) }; x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv)
})()
const beam = (() => {   // light of two headlamps on the road, seen from above: narrow at the car, wide and soft ahead
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const x = cv.getContext('2d'), im = x.createImageData(64, 128)
  for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const v = 1 - j / 127, u = (i - 31.5) / 32, w = 0.28 + 0.62 * v, a = Math.max(0, 1 - (u / w) ** 2) ** 1.5 * Math.min(1, v * 9) * (1 - v) ** 1.6; const k = (j * 64 + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = a * 255 }
  x.putImageData(im, 0, 0); return new THREE.CanvasTexture(cv)
})()
const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }
const beamMat = new THREE.MeshBasicMaterial({ map: beam, color: new THREE.Color(0.55, 0.47, 0.34), polygonOffset: true, polygonOffsetFactor: -4, ...add })
const dotMat = new THREE.PointsMaterial({ map: disc, size: 1.5, vertexColors: true, ...add }), lampMat = new THREE.PointsMaterial({ map: disc, size: 3.4, color: new THREE.Color(1.9, 1.35, 0.75), ...add })
const all = []
const dots = (list, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((q) => q.slice(0, 3)), 3)); if (list[0].length > 3) g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap((q) => q.slice(3)), 3)); const p = new THREE.Points(g, mat); p.visible = uNight.value > 0; all.push(p); return p }

// lamps of a vehicle that drives towards its own -z: x and height of the pair, nose and tail
export function headlights(group, x, y, nose, tail, ty = y, long = 17, red = 0.9) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x ? 6.4 : 4.2, long).rotateX(-Math.PI / 2), beamMat); m.position.set(0, 0.035, -nose - long / 2 + 0.6); m.visible = uNight.value > 0; all.push(m)
  const s = x ? [-x, x] : [0]; group.add(m, dots([...s.map((k) => [k, y, -nose - 0.06, 1.5, 1.3, 0.95]), ...s.map((k) => [k, ty, tail + 0.06, red, red * 0.06, red * 0.03])], dotMat))
}
export function streetGlow(scene, list) { const p = dots(list, lampMat); p.frustumCulled = false; scene.add(p) }

const day = new Map()      // what a material was by day
export function lit(scene) {
  const maps = { Walls: glowMap('walls_night.jpg', false), Tower: glowMap('tower_night.jpg', true) }
  const seen = new Set(); scene.traverse((o) => { for (const m of [].concat(o.material ?? [])) if (!seen.has(m)) { seen.add(m); const f = maps[m.name]; if (f) { m.emissiveMap = f; m.emissive.set(0); m.needsUpdate = true } } })
  return (on) => {
    uNight.value = on ? 1 : 0; for (const o of all) o.visible = on
    scene.traverse((o) => { for (const m of [].concat(o.material ?? [])) {
      const k = m.name || ''; if (!(maps[k] || k === 'Led' || k === 'Far' || k === 'Sea' || k.startsWith('Paint_') || k === 'Headlight')) continue
      if (!day.has(m)) day.set(m, { e: m.emissive?.clone(), i: m.emissiveIntensity, c: m.color.clone() }); const d = day.get(m)
      if (maps[k]) { m.emissive.set(on ? 0xffffff : 0); m.emissiveIntensity = k === 'Tower' ? 0.75 : 0.85 }
      else if (k === 'Led') { m.emissive.setRGB(1, 0.72, 0.40); m.emissiveIntensity = on ? 9 : 0 }
      else if (k === 'Far') m.color.copy(on ? new THREE.Color(0.045, 0.062, 0.10) : d.c)
      else if (k === 'Sea') m.color.copy(on ? new THREE.Color(0.006, 0.018, 0.030) : d.c)
      else m.emissiveIntensity = d.i * (on ? 5 : 1)
    } })
  }
}
