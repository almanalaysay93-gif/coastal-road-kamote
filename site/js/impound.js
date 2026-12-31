import * as T from 'three'
import { MODEL, Figure } from './models.js'
import { at, smooth } from './route.js'

// The truck deck runs along local +X. Fit both wheel contact patches to its approach.
const floor = x => .95 * T.MathUtils.clamp(1+x/3,0,1)
const vec = (x,y,z)=>new T.Vector3(x,y,z)
export function impoundSet(scene) {
  const root=new T.Group(), rider=new T.Group(), bike=MODEL.bike_raider_drag.clone(true)
  const truck=MODEL.patrol_flatbed.clone(true)
  const man=new Figure('char_rider',1.05)
  scene.add(root)
  root.add(truck,bike,rider)
  root.visible=false
  rider.add(man.root)
  rider.position.set(-1.55,0,1.52)
  rider.rotation.y=Math.PI-.19
  man.grip(.7)
  man.root.traverse(o=>{
    if(o.material?.name==='Shades')o.visible=false
    if(!['Brow','Eyes','Skin'].includes(o.material?.name))return
    // Private bind-pose geometry keeps the gameplay face intact.
    o.geometry=o.geometry.clone()
    const pos=o.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=Math.abs(pos.getX(i)), y=pos.getY(i), z=pos.getZ(i)
      if(o.material.name==='Brow')pos.setY(i,y+.013-.38*x)
      if(o.material.name==='Eyes')pos.setY(i,1.463+(y-1.463)*.66)
      if(o.material.name==='Skin' && z<-.10 && x<.044 && y>1.369 && y<1.432){
        const weight=Math.exp(-(((y-1.408)/.016)**2+((x-.022)/.014)**2))
        pos.setY(i,y-.008*weight)
      }
    }
    pos.needsUpdate=true
  })
  const face=new T.Group()
  man.root.updateWorldMatrix(true,true)
  const skull=man.bone.head.o
  man.root.add(face)
  face.position.set(0,1.46,-.137)
  face.updateWorldMatrix(true,true)
  skull.attach(face)
  const tears=[-1,1].map(s=>{
    const drop=new T.Mesh(new T.SphereGeometry(.0055,12,8),new T.MeshPhysicalMaterial({color:0x87dfff,roughness:.08,emissive:0x367799,transparent:true,opacity:.68}))
    drop.position.x=s*.033
    face.add(drop)
    return drop
  })
  const cable=new T.Mesh(new T.CylinderGeometry(.007,.007,1,6),new T.MeshStandardMaterial({color:0x33373b}))
  const lead=cable.clone()
  root.add(cable,lead)
  function tension(line,start,end){
    line.position.lerpVectors(start,end,.5)
    line.scale.y=start.distanceTo(end)
    line.quaternion.setFromUnitVectors(vec(0,1,0),end.clone().sub(start).normalize())
  }
  const key=new T.PointLight(0xffe2bd,16,7)
  key.position.set(-1,3,2.9)
  root.add(key)
  const wheels=['WheelR','WheelF'].map(n=>bike.getObjectByName(n))
  const p=at(2850,1)
  root.position.set(p.x,p.y,p.z)
  root.rotation.y=-p.h+Math.PI/2
  root.updateMatrixWorld(true)
  return {
    root,
    frame(t,camera){
      const u=smooth(1.45,6.55,t)
      const x=-4.35+5.86*u
      let angle=0
      for(let i=0;i<4;i++) angle=Math.asin((floor(x+1.28*Math.cos(angle))-floor(x))/1.28)
      bike.position.set(x,.295+floor(x),0)
      bike.rotation.set(0,-Math.PI/2,angle,'ZXY')
      for(const wheel of wheels)wheel.rotation.x=-u*5.98/.295
      const hook=vec(0,.085,-1.28).applyQuaternion(bike.quaternion).add(bike.position)
      const drum=vec(3.13,1.15,0)
      const lip=vec(0,.98,0)
      lead.visible=hook.x<0 && hook.y+(drum.y-hook.y)*(-hook.x)/(drum.x-hook.x)<lip.y
      tension(cable,hook,lead.visible?lip:drum)
      if(lead.visible)tension(lead,lip,drum)
      const sob=Math.sin(t*16)*(.6+.4*Math.sin(t*5)), wipe=smooth(.2,.85,t)-smooth(1.38,2.2,t)+smooth(6.3,7.1,t)
      man.reset()
      man.sit(0,.87,0,.19+.036*sob,0)
      man.turn('head',-.11+.044*sob,.08*Math.sin(t*4),-.07)
      man.root.updateWorldMatrix(true,true)
      for(const [n,s] of [['l',-1],['r',1]]){
        const w=n==='r'?wipe:.24+.09*sob
        man.reach('upperarm_'+n,'lowerarm_'+n,'hand_'+n,s*(.19-.09*w),.85+.56*w+.015*sob,-.15-.22*w,s*.6,-1,-.3)
        man.point('hand_'+n,'middle_01_'+n,-s*.65,w*1.9-.95,.16)
        man.reach('thigh_'+n,'calf_'+n,'foot_'+n,s*.135,.088,.01,s*.2,.1,-1)
      }
      tears.forEach((drop,i)=>{
        const v=(t*1.6+i*.42)%1
        drop.position.y=-.008-.079*v*v
        drop.position.z=-.004-.014*v*v
        drop.scale.set(.75,1.16+v*1.5,.75).multiplyScalar(1-smooth(.77,1,v))
      })
      const close=t<2.05, last=t>6.6
      let eye,target
      if(close || last){
        eye=vec(-1.48,1.53,close?2.94-.13*t:3.28-.19*(t-6.6))
        target=vec(-1.48,1.441,1.74)
        camera.fov=close?25:30
      }else{
        eye=vec(-1.8+u*2.8,2.08+u*.55,Math.max(8.2,13/camera.aspect))
        target=vec(.12+u*.88,1.12,0)
        camera.fov=43
      }
      camera.position.copy(root.localToWorld(eye))
      camera.lookAt(root.localToWorld(target))
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
  }
}

// Local Foley: pulsed vocal harmonics, electric winch and the latch closing.
export function impoundAudio(ctx){
  if(!ctx)return ()=>{}
  const rate=ctx.sampleRate, clip=ctx.createBuffer(1,Math.ceil(rate*8.4),rate)
  const out=clip.getChannelData(0)
  let phase=0, motor=0
  for(let i=0;i<out.length;i++){
    const t=i/rate, noise=Math.random()*2-1
    const haul=smooth(1.5,2,t)-smooth(6,6.55,t)
    motor+=(162+125*haul+3*Math.sin(t*23))*2*Math.PI/rate
    let sample=haul*(.035*Math.sin(motor)+.018*Math.sin(4* motor)+.014*noise)
    for(const start of [.1,.83,1.42,6.61,7.42]){
      const d=t-start
      if(d<0||d>.67)continue
      const env=Math.sin(d/.67*Math.PI)**1.2*(.72+.28*Math.sin(39*d))
      phase+=(223+48*Math.sin(d*7)-85*d+9*Math.sin(44*d))*2*Math.PI/rate
      sample+=env*(.09*Math.sin(phase)+.063*Math.sin(2*phase)+.025*Math.sin(5*phase)+.018*noise)
    }
    for(const d of [t-6.43,t-6.55])if(d>=0)sample+=Math.exp(-29*d)*(.16*noise+.15*Math.sin(810*d))
    out[i]=sample
  }
  const src=ctx.createBufferSource()
  src.buffer=clip
  src.connect(ctx.destination)
  src.start()
  return ()=>src.stop()
}
