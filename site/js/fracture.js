import * as T from 'three'
import { GLTFLoader } from 'three/gltf'

// Fictional arcade prices, one visit plus treatment per injured region.
export function hospitalBill(body) {
  const care = Object.entries(body).reduce((sum, [part, severity]) =>
    sum + (part === 'head' ? [0,500,1800,8500] : [0,250,900,12000])[severity], 0)
  return care ? care + 750 : 0
}

export async function fractureView() {
  const { scene: model } = await new GLTFLoader().loadAsync('assets/fracture.glb')
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(38,1,.1,50)
  const rig = new T.Group(), flash = { value: 0 }
  scene.add(rig)
  const mat = new T.ShaderMaterial({
    uniforms: { flash },
    vertexShader: `
      varying vec3 n,p;
      void main(){
        n=normalMatrix*normal; p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 n,p;
      uniform float flash;
      void main(){
        vec3 N=normalize(n);
        float edge=pow(1.-abs(N.z),1.6);
        float light=.5+.5*dot(N,normalize(vec3(-.3,.85,.42)));
        float grain=fract(sin(dot(floor(p*160.),vec3(41.,17.,57.)))*4157.);
        float veins=sin(37.*p.y+sin(11.*p.x)+sin(20.*p.z));
        vec3 color=mix(vec3(.07,.23,.33),vec3(.83,.97,1.),light*light+.65*edge);
        color+=.065*grain+.024*veins;
        color=mix(color,vec3(1.,.32,.16),flash*exp(-abs(p.x)*2.)*.95);
        gl_FragColor=vec4(color,1.);
      }`
  })
  const backdrop = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false, uniforms:{flash},
    vertexShader:'varying vec2 st; void main(){st=position.xy;gl_Position=vec4(st,.9999,1.);}',
    fragmentShader:`uniform float flash; varying vec2 st;
      void main(){
        float glow=exp(-2.7*length(st));
        vec3 c=vec3(.012,.035,.064)+glow*(vec3(.08,.26,.34)+flash*vec3(.9,.28,.1));
        gl_FragColor=vec4(c+.01*sin(gl_FragCoord.y*2.),1.);
      }`
  }))
  backdrop.frustumCulled=false
  backdrop.renderOrder=-1
  scene.add(backdrop)
  const halves = ['A','B'].map(()=>new T.Mesh(undefined,mat))
  rig.add(...halves)
  const ghosts = Array.from({length:4},()=>{
    const mesh=new T.Mesh(undefined,new T.MeshBasicMaterial({color:0x569ec0,transparent:true,opacity:.14,depthWrite:false}))
    rig.add(mesh)
    return mesh
  })
  const chips = Array.from({length:38},(_,i)=>{
    const mesh=new T.Mesh(new T.TetrahedronGeometry(.024+.012*(i%7)),mat)
    mesh.scale.set(1,.52,1.7)
    rig.add(mesh)
    return mesh
  })
  return function draw(renderer,part,time) {
    const type=part==='chest'?'rib':part==='hips'?'pelvis':'limb'
    const u=T.MathUtils.clamp((time-.47)/1.42,0,1)
    const split=Math.pow(u,.48)
    flash.value=u>0?Math.exp(-4*u):0
    camera.aspect=innerWidth/innerHeight
    camera.position.z=(10-4.9*T.MathUtils.smoothstep(time,0,.54)+u)*Math.max(1,.83/camera.aspect)
    camera.updateProjectionMatrix()
    rig.rotation.set(.15+u*.55,-.28+.58*u, (part.endsWith('R')?1:-1)*(.58+.15*u))
    halves.forEach((mesh,i)=>{
      const sign=i?1:-1
      mesh.geometry=model.getObjectByName(type+(i?'B':'A')).geometry
      mesh.position.set(sign*.46*split,sign*.23*split,.13*split)
      mesh.rotation.set(sign*.3*split,sign*.29*split,sign*-.37*split)
      for(let j=0;j<2;j++){
        const ghost=ghosts[2*j+i]
        ghost.visible=type!=='pelvis' && (j===0 || type==='rib')
        ghost.geometry=mesh.geometry
        ghost.position.set(0,j?1.1:-1.1,-.65)
        ghost.scale.set(1,.78,.78)
      }
    })
    chips.forEach((mesh,i)=>{
      const a=i*2.4, distance=(.3+(i%11)*.24)*split
      mesh.visible=u>0
      mesh.position.set(Math.cos(a)*distance*.72,Math.sin(a)*distance-1.1*u*u,Math.sin(i*57)*distance*.7)
      mesh.rotation.set(i+split*4,i*3-u*5,a+u)
    })
    renderer.render(scene,camera)
  }
}
