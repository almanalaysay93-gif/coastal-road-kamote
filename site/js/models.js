// THE CAST: every Blender model, loaded once before the menu, and the people who move: a skeleton posed by plain numbers (turn) and by targets (reach).
import * as THREE from 'three'
import { GLTFLoader } from 'three/gltf'
import { clone } from '../vendor/SkeletonUtils.js'
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js'
import { PHONE } from './touch.js'

// Fixed in bind coordinates so the hairline stays on the scalp under the helmet.
function croppedHair(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 scalp;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nscalp=position;')
    shader.fragmentShader = 'varying vec3 scalp;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      if (scalp.y > 1.49) {
        float x=abs(scalp.x), z=scalp.z;
        float temple=smoothstep(.038,.069,x);
        float sideburn=temple*smoothstep(-.098,-.077,z)*(1.-smoothstep(-.062,-.047,z));
        float hairline=1.573+.008*smoothstep(.018,.044,x)-.038*temple-.026*sideburn;
        float strand=fract(sin(dot(floor(vec2(x*1100.+scalp.y*315.,z*710.)),vec2(13.11,79.31)))*4137.);
        float mask=smoothstep(hairline-.003,hairline+.002,scalp.y+.004*strand);
        float gray=temple*(.12+.65*step(.76,strand));
        vec3 hair=mix(vec3(.013,.011,.010),vec3(.25,.245,.23),gray);
        diffuseColor.rgb=mix(diffuseColor.rgb,hair*(.6+.65*strand),mask);
      }
    `)
  }
}
// Pieces without a picture (belt, cap, helmet, frame ...) become one piece with coloured points: one draw instead of six
function oneFlat(scene) {
  const groups = new Map()
  scene.traverse((o) => { if (o.isMesh && !o.material.map && !o.material.transparent && !/light|Amber|Led|Screen/i.test(o.material.name)) { const k = o.parent.uuid + !!o.isSkinnedMesh; groups.set(k, [...(groups.get(k) ?? []), o]) } })
  for (const list of groups.values()) {
    if (list.length < 2) continue
    const need = ['position', 'normal', ...(list[0].isSkinnedMesh ? ['skinIndex', 'skinWeight'] : [])]
    const geos = list.map((o) => { const g = new THREE.BufferGeometry(), n = o.geometry.attributes.position.count, c = new Float32Array(n * 3); for (const a of need) g.setAttribute(a, o.geometry.attributes[a].clone()); for (let i = 0; i < n; i++) o.material.color.toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(o.geometry.index?.clone() ?? [...Array(n).keys()]); if (!o.isSkinnedMesh) { o.updateMatrix(); g.applyMatrix4(o.matrix) } return g })
    const g = mergeGeometries(geos); if (!g) continue
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12, side: THREE.DoubleSide, name: 'Flat' }), a = list[0], o = a.isSkinnedMesh ? new THREE.SkinnedMesh(g, m) : new THREE.Mesh(g, m)
    if (a.isSkinnedMesh) { o.position.copy(a.position); o.quaternion.copy(a.quaternion); o.scale.copy(a.scale); o.bind(a.skeleton, a.bindMatrix) }
    o.castShadow = o.receiveShadow = true; a.parent.add(o); for (const x of list) x.removeFromParent()
  }
}
// something hidden needs no places worked out for its bones and parts
export const sleeper = (o) => { o.updateMatrixWorld = function (force) { if (this.visible) THREE.Object3D.prototype.updateMatrixWorld.call(this, force) }; return o }

const loader = new GLTFLoader()
const load = (name) => loader.loadAsync(`./assets/models/${name}.glb`).then((g) => {
  g.scene.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = o.receiveShadow = true
    for (const t of ['map', 'roughnessMap', 'emissiveMap']) if (o.material[t]) o.material[t].anisotropy = 8
    if (name === 'char_tatay' && o.material.name === 'Skin') croppedHair(o.material)
    if (o.material.name === 'Helmet' || o.material.name === 'Band') o.material.side = THREE.DoubleSide
    if (o.material.name === 'Leaves') { o.material.side = THREE.DoubleSide; o.material.shadowSide = THREE.DoubleSide }
  })
  if (/char_(patrol|lto|runner|cyclist)/.test(name) || (PHONE && /bike_(patrol|road)/.test(name))) oneFlat(g.scene)
  if (PHONE && /char_(patrol|lto|runner|cyclist)|houses|bike_road/.test(name)) g.scene.traverse((o) => { o.castShadow = false })
  return g.scene
})
const NAMES = ['char_rider', 'char_tatay', 'char_patrol', 'char_patrol_moto', 'char_lto', 'char_runner_a', 'char_runner_b', 'char_cyclist', 'bike_raider_drag', 'patrol_flatbed', 'bike_cruiser', 'bike_patrol', 'bike_road',
  'car_taxi_white', 'car_taxi_yellow', 'car_taxi_black', 'car_sedan', 'car_suv', 'car_van', 'car_jeepney_a', 'car_jeepney_b', 'houses', 'props']
let ready = 0; const button = document.querySelector('#go')
const got = await Promise.all(NAMES.map((n) => load(n).then((m) => { button.textContent = `Loading ${++ready} / ${NAMES.length}`; return m })))
export const MODEL = Object.fromEntries(NAMES.map((n, i) => [n, got[i]]))
export const part = (model, name) => MODEL[model].getObjectByName(name)

const q = new THREE.Quaternion(), w = new THREE.Quaternion(), pq = new THREE.Quaternion(), e = new THREE.Euler()
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), T = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Vector3(), S = new THREE.Vector3()

export class Figure {
  constructor(name, scale = 1) {
    this.root = clone(MODEL[name]); this.root.scale.setScalar(scale); this.scale = scale; this.bone = {}
    this.root.updateMatrixWorld(true)
    let bones = null                       // all clothes of a person hang on one skeleton (the clone gives every piece its own copy)
    this.root.traverse((o) => {
      if (o.isSkinnedMesh) { o.frustumCulled = false; this.mesh = o; if (bones && bones.bones.length === o.skeleton.bones.length && bones.bones.every((b, i) => b === o.skeleton.bones[i])) o.skeleton = bones; else bones ??= o.skeleton }
      if (o.isBone) this.bone[o.name] = { o, rest: o.quaternion.clone(), at: o.position.clone(), P: o.parent.getWorldQuaternion(new THREE.Quaternion()), w: o.getWorldPosition(new THREE.Vector3()).divideScalar(scale) }
    })
    this.hip = this.bone.pelvis.o.getWorldPosition(new THREE.Vector3())
  }

  // place of a joint in the pose of the model file; and back into that pose
  rest(name) { const b = this.bone[name]; return b.w.clone() }
  reset() { for (const n in this.bone) { this.bone[n].o.quaternion.copy(this.bone[n].rest); this.bone[n].o.position.copy(this.bone[n].at) } if (this.held) this.grip(this.held) }

  // turns a bone out of its rest pose around the axes of the person: x = nod (+ lifts a hanging limb forward), y = twist, z = tilt
  turn(name, x = 0, y = 0, z = 0) {
    const b = this.bone[name]; q.setFromEuler(e.set(x, y, z, 'XYZ'))
    b.o.quaternion.copy(b.P).invert().multiply(q).multiply(b.P).multiply(b.rest)
  }

  // puts the hips at a place of the parent and leans the back forward by an angle that is shared by hips, spine and neck
  sit(x, y, z, lean, head = 0.75) {
    this.root.position.set(x - this.hip.x, y - this.hip.y, z - this.hip.z)
    this.turn('pelvis', -lean * 0.5); this.turn('spine_01', -lean * 0.12); this.turn('spine_02', -lean * 0.18); this.turn('spine_03', -lean * 0.2)
    this.turn('neck_01', lean * head * 0.5); this.turn('head', lean * head * 0.5)
  }

  aim(bone, from, tip, to) {
    q.setFromUnitVectors(D.copy(tip).sub(from).normalize(), S.copy(to).sub(from).normalize())
    bone.getWorldQuaternion(w); bone.parent.getWorldQuaternion(pq)
    bone.quaternion.copy(pq.invert()).multiply(q).multiply(w); bone.updateWorldMatrix(false, true)
  }

  // two bones and a target (both given in the space of the root's parent); the joint bends towards the pole. Call root.updateWorldMatrix(true, true) once before.
  reach(up, low, end, tx, ty, tz, px, py, pz) {
    const m = this.root.parent.matrixWorld, u = this.bone[up].o, l = this.bone[low].o, h = this.bone[end].o
    A.setFromMatrixPosition(u.matrixWorld); B.setFromMatrixPosition(l.matrixWorld); C.setFromMatrixPosition(h.matrixWorld)
    const a = A.distanceTo(B), b = B.distanceTo(C)
    T.set(tx, ty, tz).applyMatrix4(m).sub(A); const d = Math.min(T.length(), (a + b) * 0.998); T.normalize()
    P.set(px, py, pz).transformDirection(m); P.addScaledVector(T, -P.dot(T)).normalize()
    const x = (a * a - b * b + d * d) / (2 * d), y = Math.sqrt(Math.max(0, a * a - x * x))
    E.copy(A).addScaledVector(T, x).addScaledVector(P, y); const goal = C.clone().copy(A).addScaledVector(T, d)
    this.aim(u, A, B, E)
    B.setFromMatrixPosition(l.matrixWorld); C.setFromMatrixPosition(h.matrixWorld); this.aim(l, B, C, goal)
  }

  // points hand or foot (tip = the bone that follows) along a direction of the parent
  point(name, tip, x, y, z) {
    const b = this.bone[name].o; A.setFromMatrixPosition(b.matrixWorld); B.setFromMatrixPosition(this.bone[tip].o.matrixWorld)
    C.set(x, y, z).transformDirection(this.root.parent.matrixWorld).add(A); this.aim(b, A, B, C)
  }

  // closes the hands around something: every finger bone bends around the axis across the palm
  grip(k = 1) {
    this.held = k
    for (const s of ['l', 'r']) {
      const kn = this.bone[`index_01_${s}`], pk = this.bone[`pinky_01_${s}`]
      const ax = new THREE.Vector3().subVectors(kn.at, pk.at).normalize()     // knuckle line, in the space of the hand
      for (const f of ['index', 'middle', 'ring', 'pinky']) for (const n of [1, 2, 3]) {
        const b = this.bone[`${f}_0${n}_${s}`]; let a = ax.clone()
        for (let j = 1; j < n; j++) a.applyQuaternion(this.bone[`${f}_0${j}_${s}`].rest.clone().invert())
        b.o.quaternion.setFromAxisAngle(a, (s === 'l' ? -1 : 1) * [0.9, 1.1, 0.8][n - 1] * k).multiply(b.rest)
      }
    }
  }
}
