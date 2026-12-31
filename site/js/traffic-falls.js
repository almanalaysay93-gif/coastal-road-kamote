import * as T from 'three'
import * as K from './route.js'
import { Ragdoll } from './ragdoll.js'

// Borrow the actual posed Figure for the duration of a crash. Only allocate
// solvers for simultaneous impacts, never for every pedestrian on the route.
export function trafficFalls(scene) {
  const layer = new T.Group(), pool = [], active = new Map()
  scene.add(layer)
  const snapshot = object => {
    const position = object.position.clone(), rotation = object.rotation.clone(), scale = object.scale.clone()
    return () => { object.position.copy(position); object.rotation.copy(rotation); object.scale.copy(scale) }
  }
  function hit(entity, s, speed, side) {
    if (active.has(entity)) return
    const g = entity.mesh.userData.officer || entity.mesh
    const { f: man, vehicle: bike, paddle } = g.userData
    if (!man) return
    g.updateWorldMatrix(true,true)
    const pos = g.getWorldPosition(new T.Vector3())
    const restore = [g, man.root, ...Object.values(man.bone).map(b=>b.o), bike, paddle].filter(Boolean).map(snapshot)
    const doll = pool.pop() || new Ragdoll(layer, null)
    doll.hero = { man, g, bike, clearance: entity.kind === 'cyclist' ? .18 : .34 }
    const own = entity.v || 0
    const impact = Math.abs(speed-own)
    const forward = K.clamp(.38*speed+.35*own, 1.6, 17)
    const h = K.heading(s)
    doll.start({x:pos.x,y:pos.y,z:pos.z,h,s,v:own,lean:0},{v:speed,side})
    // A moving person's own momentum carries through. The near shoulder
    // turns away first, then the feet trail behind the torso.
    for(const [key, point] of Object.entries(doll.P)){
      const height = K.clamp((point.p.y-pos.y)/1.6,0,1)
      const twist = key.endsWith('L') ? -1 : key.endsWith('R') ? 1 : 0
      const f = forward*(.76+.43*height)+side*twist*.82
      const lateral = side*(.95+Math.min(2.1,impact*.07)+height*.75)
      point.v.set(Math.sin(h)*f+Math.cos(h)*lateral,
        (.55+Math.min(3.1,impact*.115))*(1.15-.46*height),
        -Math.cos(h)*f+Math.sin(h)*lateral)
    }
    doll.mid.copy(doll.P.neck.p)
    if (bike) {
      doll.bk.yaw = g.rotation.y
      doll.bk.vx = Math.sin(h)*forward*.74-Math.cos(h)*side*1.2
      doll.bk.vz = -Math.cos(h)*forward*.74-Math.sin(h)*side*1.2
      doll.bk.side = -side
      doll.bk.spin *= .55
    } else {
      doll.dots.visible=false
      doll.bk.vx=doll.bk.vz=0
    }
    const shadow = g.children.find(o=>o.material?.polygonOffset)
    if (shadow) shadow.visible=false
    active.set(entity,{doll,restore,shadow,paddle,drop:paddle?.position.clone(),side})
  }
  function step(dt, cars) {
    if(dt<=0)return
    for(const {doll,paddle,drop,side} of active.values()){
      if(doll.t>5 || (doll.t>1.6 && doll.speed<.24 && Math.hypot(doll.bk.vx,doll.bk.vz)<.3))continue
      doll.step(dt,cars,()=>{})
      if(paddle){
        const t=Math.min(.69,doll.t)
        paddle.position.set(drop.x+t*side,Math.max(.025,drop.y+.72*t-4.905*t*t),drop.z+.6*t)
        paddle.rotation.set(-Math.PI/2*K.smooth(0,.62,t),0,t*side*3,'YXZ')
      }
    }
  }
  // Swept contact keeps a fast sliding bike from skipping a person between frames.
  function slide(player,traffic,dt){
    if(dt<=0)return
    const p=player.bk
    const sources=[[p.x,p.z,p.vx,p.vz,K.axisY()+p.y,.8]]
    for(const name of ['hipL','shR','ftL','ftR']){
      const {p,v}=player.P[name]
      sources.push([p.x,p.z,v.x,v.z,p.y,.48])
    }
    for(const e of [...traffic.entities,...traffic.cops,traffic.boss]){
      if(e.drives || !e.mesh.visible || active.has(e))continue
      const g=e.mesh.userData.officer||e.mesh
      if(!g.userData.f)continue
      const at=g.getWorldPosition(new T.Vector3())
      for(const [x,z,vx,vz,y,radius] of sources){
        const speed=Math.hypot(vx,vz)
        if(speed<3 || y>at.y+1.82)continue
        const dx=at.x-x,dz=at.z-z
        const t=K.clamp((dx*vx+dz*vz)/(speed*speed),-dt,0)
        if(Math.hypot(dx-t*vx,dz-t*vz)>radius)continue
        const loc=K.locate(at.x,at.z,player.near)
        hit(e,loc.s,speed,Math.sign(dx*Math.cos(K.heading(loc.s))+dz*Math.sin(K.heading(loc.s)))||1)
        break
      }
    }
    step(dt,traffic.entities)
  }
  function clear(){
    for(const {doll,restore,shadow} of active.values()){
      const {g,man}=doll.hero
      g.add(man.root)
      for(const reset of restore)reset()
      if(shadow)shadow.visible=true
      doll.on=doll.dots.visible=false
      doll.spark.forEach(s=>{s.t=0})
      doll.hero=null
      pool.push(doll)
    }
    active.clear()
  }
  return {active,hit,slide,clear,layer}
}
