import { MODEL } from './models.js'
import * as T from 'three'
import { GLTFLoader } from 'three/gltf'
import * as K from './route.js'

export function coastalDetails(scene,roadMat) {
  const mixers = [], exits = []
  const surface = color => new T.MeshStandardMaterial({color,roughness:.85})
  const concrete=surface(0xe7e3d9), road=surface(0x404246), paint=surface(0xffca32), grass=surface(0x608444)
  function anchor(s,t=0){
    const p=K.at(s,t), group=new T.Group()
    group.position.set(p.x,p.y,p.z)
    group.rotation.y=-p.h
    scene.add(group)
    return group
  }
  function put(group,geo,mat,x,y,z){
    const mesh=new T.Mesh(geo,mat)
    mesh.position.set(x,y,z)
    mesh.receiveShadow=true
    group.add(mesh)
    return mesh
  }
  function box(g,m,x,y,z,w,h,d){return put(g,new T.BoxGeometry(w,h,d),m,x,y,z)}
  new GLTFLoader().load('assets/hump.glb',({scene:kit,animations})=>{
    for(const s of K.humps){
      const g=anchor(s), obj=kit.clone()
      g.add(obj)
      const mixer=new T.AnimationMixer(obj)
      for(const clip of animations) mixer.clipAction(clip).play()
      mixers.push({s,mixer})
    }
  },undefined,err=>console.error('Hump asset',err))
  for(const h of K.humps){
    for(const d of [9,13,17])box(anchor(h-d),paint,0,.018,0,15,.015,.28)
  }
  for(const [a,b] of K.spans){
    for(let s=a+10;s<b;s+=20){
      const g=anchor(s)
      box(g,concrete,0,-.64,0,18.7,1.17,20.5)
      if((s-a-10)%40===0){
        box(g,concrete,0,-1.65,0,17,1,2.8)
        for(const t of [-5,5])put(g,new T.CylinderGeometry(1.24,1.04,8,12),concrete,t,-5,0)
      }
    }
  }
  // Side approaches descend from the raised coastal road to the barangay.
  function approach(g,side,start){
    const len=94
    const car=MODEL.car_taxi_white.clone(true)
    g.add(car)
    car.rotation.y=-side*Math.PI/2
    car.rotation.z=side*.035
    exits.push({car,start,side,phase:exits.length*18})
    box(g,road,side*(start+len/2),-1.9,0,len,.64,14).rotation.z=-side*.035
    box(g,concrete,side*(start+len/2),-4.92,0,len,5.99,13.96).rotation.z=-side*.035
    for(const z of [-6.5,0,6.5])
      box(g,z===0?paint:concrete,side*(start+len/2),-1.53,z,len,.028,.16).rotation.z=-side*.035
  }
  for(const s of K.crossings.slice(0,2)){
    const g=anchor(s)
    approach(g,-1,9)
    box(g,road,-10,-.12,0,5,.32,14)
    for(let i=-5;i<=5;i++)box(g,concrete,i*1.32,.031,10,.65,.025,3)
    if(s===5404){
      approach(g,1,9)
      box(g,road,10,-.12,0,5,.32,14)
      const spit=put(g,new T.CylinderGeometry(1,1.12,10,48),grass,102,-8.6,0)
      spit.scale.set(101,1,40)
      for(let i=0;i<20;i++){
        const x=23+i*4.2, z=(i%2?1:-1)*(12+Math.sin(i*7)*3)
        put(g,new T.CylinderGeometry(.24,.33,5,7),road,x,-1.15,z)
        put(g,new T.IcosahedronGeometry(3+(i%3)*.45,1),grass,x,1.7,z)
      }
    }
  }
  // the coastal road goes on past the Roxas Rotunda, towards Sta. Ana: scenery, nobody rides there
  for(let i=1;i<K.ONWARD.length;i++){
    const [[ax,az],[bx,bz]]=[K.ONWARD[i-1],K.ONWARD[i]], len=Math.hypot(bx-ax,bz-az), g=new T.Group()
    g.position.set((ax+bx)/2,K.axisY(),(az+bz)/2)
    g.rotation.y=-Math.atan2(bx-ax,az-bz)
    scene.add(g)
    box(g,concrete,0,-4.3-i*.004,0,18.6,8.4,len+4)
    box(g,road,0,-.2-i*.004,0,15.4,.4,len+4)
    box(g,paint,0,.012,0,.16,.02,len)
    for(const x of [-9,9]) if(i>1)box(g,concrete,x,.45,0,.3,.9,len+3)
  }
  for(const [middle,exit] of [[7431,true],[K.ROXAS,false]]){
  const circle=anchor(middle,-29)
  if(exit) approach(circle,-1,38)
  // Sample the route across the annulus so that both surfaces use the same curb mask.
  const ring = new T.RingGeometry(21,38.58,160,10).rotateX(-Math.PI/2)
  const pos=ring.attributes.position, st=[], colors=[]
  circle.updateMatrixWorld(true)
  for(let i=0;i<pos.count;i++){
    const v=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(circle.matrixWorld)
    const q=K.locate(v.x,v.z)
    st.push(-q.s,q.t)
    colors.push(1,1,1)
    if(q.t>0) pos.setY(i,-Math.min(.85,q.t*.14))
  }
  ring.setAttribute('roadST',new T.Float32BufferAttribute(st,2))
  ring.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  put(circle,ring,roadMat,0,-.026,0)
  put(circle,new T.CylinderGeometry(38.55,40,3.5,96,1,true,Math.PI,Math.PI),concrete,0,-1.79,0)
  if(exit) for(const side of [-1,1]){
    const walk=box(circle,surface(0xc76052),-85,-1.52,side*7.92,95,.17,1.84)
    walk.rotation.z=.035
    box(circle,concrete,-85,-1.5,side*8.95,95,.22,.25).rotation.z=.035
  }
  put(circle,new T.CylinderGeometry(22,22.5,.54,96),concrete,0,.08,0)
  const lawn=grass.clone()
  lawn.name='Tulip turf v2'
  lawn.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 bed;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bed=position.xz;')
    shader.fragmentShader='varying vec2 bed;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=bed;
      float cover=sin(p.x*1.7)*sin(p.y*1.2)+.7*sin(p.x*12.3+p.y)*cos(p.y*9.7)+sin(p.y*.48)*sin(p.x*.4);
      diffuseColor.rgb*=.94+.08*cover;
    `)
  }
  put(circle,new T.CylinderGeometry(21.4,21.4,.6,96),lawn,0,.12,0)
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12
    const curb=box(circle,i%2?paint:concrete,22*Math.cos(a),.33,22*Math.sin(a),.56,.3,5.69)
    curb.rotation.y=-a

  }
  put(circle,new T.CylinderGeometry(.15,.35,14,12),concrete,0,7,0)
  const metal=surface(0x65717a)
  put(circle,new T.CylinderGeometry(.94,1.1,.9,12),concrete,0,.86,0)
  put(circle,new T.CylinderGeometry(1.6,1.6,.18,16),metal,0,14,0)
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3
    const head=box(circle,metal,1.55*Math.cos(angle),14.18,1.55*Math.sin(angle),.65,.55,.88)
    head.rotation.order='YXZ'
    head.rotation.y=-angle
    head.rotation.z=.5
    box(head,concrete,.33,0,0,.03,.44,.76)
  }
  }
  let clock=0
  return (dt,sNow)=>{
    clock+=dt
    for(const {car,start,side,phase} of exits){
      const u=(clock*7+phase)%94
      const scale=K.smooth(0,6,u)*(1-K.smooth(85,94,u))
      car.scale.setScalar(scale)
      car.position.set(side*(start+u),.088-.035*u,side*3)
    }
    for(const {s,mixer} of mixers)if(Math.abs(sNow-s)<340)mixer.update(dt)
  }
}
