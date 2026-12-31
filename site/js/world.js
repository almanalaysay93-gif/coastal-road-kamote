import { coastalDetails } from './coastal.js'
// THE WORLD: Davao Coastal Road (15.4 m, 4 lanes, red paths, white railings), Bucana Bridge, barangay houses, skyline, Mount Apo, the gulf, and the hero on his underbone.
import * as THREE from 'three'
import * as K from './route.js'
import { MODEL, Figure, part, sleeper } from './models.js'
import { uNight, headlights, streetGlow, lit } from './night.js'

export const SUN = new THREE.Vector3(0.70, 0.50, 0.52).normalize() // over the gulf, ahead and to the right on most of the ride

const SKY = `
  uniform vec3 uS; uniform float uN;
  float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float hn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=0.,k=.5;for(int i=0;i<5;i++){a+=k*hn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;k*=.5;}return a;}
  vec3 sky(vec3 v){
    float y=max(v.y,0.), m=max(dot(v,uS),0.);
    vec3 c=mix(vec3(.92,.89,.82),vec3(.42,.68,.98),smoothstep(0.,.30,y)); c=mix(c,vec3(.14,.38,.80),smoothstep(.22,.95,y));
    c+=vec3(1.,.72,.42)*(.42*pow(m,5.)+.35*pow(m,28.));
    vec2 q=v.xz/(v.y+.16)*1.15; float d=fb(q*vec2(1.,1.5)+3.), cl=smoothstep(.50,.78,d)*smoothstep(.015,.16,v.y);
    float lit=smoothstep(.0,.22,d-fb(q*vec2(1.,1.5)+3.+uS.xz*.16)+.10);
    c=mix(c,mix(vec3(.62,.67,.76),vec3(1.12,1.04,.94),lit)+vec3(.5,.3,.12)*pow(m,6.),cl*.80);
    if (uN > .5) {   // night: deep blue, the orange dome of the city on the land side, stars between the clouds, thin moonlit clouds
      vec3 n=mix(vec3(.030,.042,.075),vec3(.006,.011,.030),smoothstep(0.,.45,y)); n+=vec3(.16,.085,.035)*exp(-y*9.)*(.45+.55*smoothstep(.3,-.8,v.z)); n+=vec3(.10,.13,.20)*(.5*pow(m,9.)+1.4*pow(m,90.));
      vec2 g=v.xz/(v.y+.35)*95., i=floor(g); float h=h1(i), r=length(fract(g)-.5-.3*vec2(h1(i+7.)-.5,h1(i+3.)-.5)); n+=vec3(.8,.88,1.)*step(.965,h)*smoothstep(.16,.02,r)*(.25+1.3*h1(i+11.))*smoothstep(.04,.30,v.y)*(1.-cl);
      return mix(n,vec3(.035,.045,.075)+vec3(.13,.15,.20)*lit*pow(m,2.5)+vec3(.05,.028,.012)*exp(-y*5.),cl*.75);
    }
    return c;
  }`

export function light(scene, renderer) {
  const sun = new THREE.DirectionalLight(0xffe2ba, 5.6)
  const fill = new THREE.HemisphereLight(0xa9cdf5, 0x8a7c68, 0.95)
  const c = sun.shadow.camera
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0004
  c.left = c.bottom = -65; c.right = c.top = 65; c.near = 1; c.far = 420
  scene.add(sun, sun.target, fill)
  scene.fog = new THREE.FogExp2(0xc9d0d2, 0.00078)

  const spot = new THREE.SpotLight(0xfff0d0, 0, 60, 0.42, 0.7, 1.5), pool = new THREE.PointLight(0xffbe78, 0, 30, 1.6); scene.add(spot, spot.target, pool)     // the lamp of the bike, and the street lamp above whoever is in the picture
  const sky = (ground, disc) => new THREE.Mesh(new THREE.SphereGeometry(ground ? 50 : 8000, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uS: { value: SUN }, uN: uNight },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;${SKY}
      void main(){ vec3 v=normalize(d); vec3 c=sky(v);
        c=mix(c,${ground ? 'vec3(.20,.21,.22)' : 'vec3(.62,.69,.72)'}*(uN>.5?vec3(.05,.065,.10):vec3(1.)),smoothstep(.0,-.03,v.y));
        ${disc ? 'c+=(uN>.5?vec3(1.5,1.55,1.6)*(.72+.35*hn(v.xy*260.))*smoothstep(.99962,.99970,dot(v,uS)):vec3(9.,7.2,4.6)*smoothstep(.99965,.99985,dot(v,uS)));' : ''}
        gl_FragColor=vec4(c,1.); }`,
  }))
  const dome = sky(false, true); dome.frustumCulled = false; dome.renderOrder = -1; scene.add(dome)
  // the same sky, once, as the light that chrome, paint, glass and water mirror
  const room = new THREE.Scene(); room.add(sky(true, false))
  const pm = new THREE.PMREMGenerator(renderer); const envs = [0, 1].map((n) => { uNight.value = n; return pm.fromScene(room, 0, 0.1, 100).texture }); uNight.value = 0; scene.environment = envs[0]; scene.environmentIntensity = 0.85; pm.dispose(); let dark = false, flip = null

  const x = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize()
  const y = new THREE.Vector3().crossVectors(SUN, x), p = new THREE.Vector3(), step = 130 / 2048
  return {
    night(on) {
      dark = on; (flip ??= lit(scene))(on); scene.environment = envs[+on]; scene.environmentIntensity = on ? 1.5 : 0.85
      sun.color.set(on ? 0x9db7ea : 0xffe2ba); sun.intensity = on ? 0.85 : 5.6; fill.color.set(on ? 0x4a6296 : 0xa9cdf5); fill.groundColor.set(on ? 0x3a2c1e : 0x8a7c68); fill.intensity = on ? 0.55 : 0.95
      scene.fog.color.set(on ? 0x131a29 : 0xc9d0d2); scene.fog.density = on ? 0.0011 : 0.00078; if (!on) spot.intensity = pool.intensity = 0
    },
    // r: the rider; s: metres along the road. Lamps stand every 18 m, left and right in turn
    lamps(g, s, down, cam) {
      if (!dark) return
      g.localToWorld(spot.position.set(0, 0.92, -0.70)); g.localToWorld(spot.target.position.set(0, -0.3, -16)); spot.intensity = down ? 60 : 150
      const k = ((s - 14) % 18 + 27) % 18 - 9; pool.position.set(g.position.x, g.position.y + 6.4, g.position.z); pool.intensity = 26 + 60 * Math.exp(-k * k / 26)
      if (cam) { pool.position.copy(cam.position); pool.position.y += 1.3; pool.intensity = 11 }                            // a cut scene: soft key light beside the lens, so faces read
    },
    follow(at, ahead) {
      p.copy(at).addScaledVector(ahead, 38)
      const a = Math.round(p.dot(x) / step) * step, b = Math.round(p.dot(y) / step) * step, c0 = p.dot(SUN)
      sun.target.position.set(0, 0, 0).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(SUN, c0)
      sun.position.copy(sun.target.position).addScaledVector(SUN, 220)
    },
  }
}

const surface = (m, code) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW;
      float hh_(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh_(i), hh_(i+vec2(1,0)), f.x), mix(hh_(i+vec2(0,1)), hh_(i+vec2(1,1)), f.x), f.y); }
      float seen(float size){ return smoothstep(.9, .3, max(length(dFdx(vW)), length(dFdy(vW))) / size); }
      float hgt = 0.;
      vec3 bump(vec3 N, float h){ vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); vec3 r = cross(b, N), t = cross(N, a); float d = dot(a, r); return normalize(abs(d) * N - sign(d) * (dFdx(h) * r + dFdy(h) * t)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${code}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bump(normal, hgt);')
  }
  return m
}

export function ground(scene) {
  const before = new Set(scene.children)
  // Shimmering Davao Gulf water plane at Y = 0 (4-layer Gerstner-style wave normals)
  const oceanTime = { value: 0 }
  const oceanMat = new THREE.MeshStandardMaterial({ color: 0x14566b, roughness: 0.16, metalness: 0.0, envMapIntensity: 1.15, name: 'Sea' })
  oceanMat.onBeforeCompile = (s) => {
    s.uniforms.uO = oceanTime
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform float uO;
      float wh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(wh(i), wh(i+vec2(1,0)), f.x), mix(wh(i+vec2(0,1)), wh(i+vec2(1,1)), f.x), f.y); }
      float wv(vec2 p){ // chop from crossing noise layers that drift against each other: no visible repeat
        mat2 r = mat2(.8, .6, -.6, .8); float a = 0., k = 1.; vec2 q = p * vec2(.22, .34);
        for (int i = 0; i < 4; i++) { float s = float(i); a += k * (1. - abs(2. * wn(q + uO * vec2(.32 + .1 * s, -.22)) - 1.)); q = r * q * 2.05 + 11.; k *= .52; }
        return a; }
      vec3 bumpW(vec3 N, float h){ vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); vec3 r = cross(b, N), t = cross(N, a); float d = dot(a, r); return normalize(abs(d) * N - sign(d) * (dFdx(h) * r + dFdy(h) * t)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.16, .34, smoothstep(40., 900., length(vViewPosition)));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nfloat far_ = .92 - .80 * smoothstep(30., 700., length(vViewPosition)); normal = normalize(mix(normal, bumpW(normal, .30 * wv(vW.xz)), max(.0, far_)));')
  }
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000), oceanMat)
  ocean.rotation.x = -Math.PI / 2; ocean.position.set(3200, 0, 200); ocean.receiveShadow = true
  scene.add(ocean)

  // Load real Poly Haven CC0 1K scanned PBR textures (anisotropy = 8)
  const loader = new THREE.TextureLoader()
  const loadPH = (file, srgb = false) => {
    const t = loader.load(`./assets/polyhaven/${file}`)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
    t.anisotropy = 8
    return t
  }
  const phAsphDiff = loadPH('asphalt_diff.jpg', true)
  const phAsphRough = loadPH('asphalt_rough.jpg', false)
  const phRockDiff = loadPH('rock_diff.jpg', true)
  const phRockNor = loadPH('rock_nor.jpg', false)
  const phRockRough = loadPH('rock_rough.jpg', false)

  // Davao Coastal Road: Poly Haven CC0 scanned asphalt + red outer paths + Poly Haven scanned riprap seawall
  const rox = K.at(K.ROXAS, -29)
  const roadMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })
  roadMat.onBeforeCompile = (s) => {
    s.uniforms.uN = uNight
    s.uniforms.uAsphDiff = { value: phAsphDiff }
    s.uniforms.uAsphRough = { value: phAsphRough }
    s.uniforms.uRockDiff = { value: phRockDiff }
    s.uniforms.uRockRough = { value: phRockRough }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 roadST;\nvarying vec3 vW;\nvarying vec2 vST;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvST = roadST;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec2 vST; uniform float uN;
      float under(vec2 p, float s0, float t0){ float d = mod(p.x - s0 + 18., 36.) - 18., t = p.y - t0; return pow(1. + (d * d + t * t) / 70., -3.0); }   // light of one row of street lamps
      uniform sampler2D uAsphDiff; uniform sampler2D uAsphRough; uniform sampler2D uRockDiff; uniform sampler2D uRockRough;
      float hh_(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh_(i), hh_(i+vec2(1,0)), f.x), mix(hh_(i+vec2(0,1)), hh_(i+vec2(1,1)), f.x), f.y); }
      float seen(float size){ return smoothstep(.9, .3, max(length(dFdx(vW)), length(dFdy(vW))) / size); }
      float hgt = 0.; float rRough = 0.78;
      vec3 bump(vec3 N, float h){ vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); vec3 r = cross(b, N), t = cross(N, a); float d = dot(a, r); return normalize(abs(d) * N - sign(d) * (dFdx(h) * r + dFdy(h) * t)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float sCoord = vST.x, tCoord = vST.y;
        float a = nn(vW.xz * 2.5), b = nn(vW.xz * 18.), e = nn(vW.xz * 110.);
        float grain = .86 + .16 * a + .12 * (b - .5) * seen(.06) + .16 * (e - .5) * seen(.01);
        // Both meshes measure the sidewalk from the outside of the joined pavement.
        bool ringMesh = sCoord < 0.;
        sCoord = abs(sCoord);
        bool roxas = abs(sCoord-${K.ROXAS}.)<76., tulip = roxas || abs(sCoord-7431.)<76.;      // both rotundas are drawn the same way
        vec2 rot = vW.xz - (roxas ? vec2(${rox.x.toFixed(3)},${rox.z.toFixed(3)}) : vec2(6644.9555,122.0689));
        float radius = length(rot);
        float exitOffset = abs(dot(rot,vec2(-.99767,.06819)));
        float edgeDist = abs(tCoord);
        if (tulip && (ringMesh || tCoord < 0.)) {
          edgeDist = min(edgeDist,radius-30.);
          if (rot.y<0. && !roxas) edgeDist = min(edgeDist,exitOffset-1.15);
        }
        vec2 asphUV = tulip ? rot*.24 : vST*.24;
        vec3 phAsph = texture2D(uAsphDiff, asphUV).rgb;
        float phAsphR = texture2D(uAsphRough, asphUV).r;
        vec3 col = phAsph * 0.80;
        rRough = clamp(0.45 + 0.45 * phAsphR, 0.50, 0.92);
        bool junctionMouth = abs(sCoord-5404.)<7. || (tCoord>0. && abs(sCoord-${K.ROXAS}.)<9.) || (tCoord<0. && (abs(sCoord-1564.)<7.));
        if (junctionMouth && abs(tCoord)>7.45) {
          col=phAsph*.8;
        } else if (tCoord > 8.6) {
          // 6.5m Grouted Riprap slope protection (Poly Haven rock_boulder_dry + shoreline foam)
          vec2 rockUV = vST * 0.22;
          vec3 phRock = texture2D(uRockDiff, rockUV).rgb;
          float phRockR = texture2D(uRockRough, rockUV).r;
          col = phRock * 0.85;
          float foamZone = smoothstep(0.65, 0.0, vW.y) * smoothstep(-0.5, 0.05, vW.y);
          float foamNoise = smoothstep(0.42, 0.72, nn(vW.xz * 2.8 + vec2(sCoord * 0.1, 0.0)));
          col = mix(col, vec3(0.86, 0.90, 0.92), foamZone * (0.45 + 0.55 * foamNoise));
          hgt = 0.06 * phRock.r * seen(.2); rRough = mix(0.65 + 0.3 * phRockR, 0.35, foamZone);
        } else if (tCoord > 7.7 || tCoord < -7.7) {
          col = vec3(0.50, 0.49, 0.47) * (.8 + .5 * phAsph.r);
          rRough = 0.78;
        } else if (abs(tCoord) > 5.85) {
          vec2 tile = abs(fract(vec2(sCoord * 0.5, tCoord * 0.5)) - 0.5);
          float joint = smoothstep(0.46, 0.495, max(tile.x, tile.y));
          col = mix(vec3(0.66, 0.15, 0.13), vec3(0.42, 0.10, 0.09), joint * seen(.04)) * (0.75 + 0.5 * phAsph.r);
          hgt = -0.006 * joint * seen(.04); rRough = 0.76;
        }
        float slabJoint = smoothstep(0.012, 0.002, abs(fract((sCoord + 3.0) / 6.0) - 0.5));
        if (abs(tCoord) < 5.85) {
          col *= (1.0 - 0.30 * slabJoint * seen(.05));
          float tireTrack = exp(-pow(abs(abs(tCoord) - 2.9) * 1.1, 2.0)) * 0.14;
          col *= (1.0 - tireTrack);
          rRough = clamp(rRough - tireTrack * 0.5, 0.45, 0.92);
        }
        if (abs(abs(tCoord) - 5.97) < 0.12) { col = vec3(.66, .65, .62) * (.8 + .4 * phAsph.r); rRough = .85; }
        float dash = step(0.45, fract(sCoord / 10.0));
        if (abs(abs(tCoord) - 5.75) < 0.08) col = vec3(0.90, 0.90, 0.88);
        if (abs(abs(tCoord) - 2.90) < 0.06 && dash > 0.5) col = vec3(0.90, 0.90, 0.88);
        if (abs(abs(tCoord) - 0.12) < 0.05) col = vec3(0.94, 0.62, 0.10);
        if (tulip && (ringMesh || tCoord<0.) && radius<38.65) {
          col = phAsph*.80;
          hgt=0.;
          if (edgeDist>5.85) {
            vec2 grid=abs(fract(rot*.5)-.5);
            float joint=smoothstep(.46,.495,max(grid.x,grid.y))*seen(.04);
            col=mix(vec3(.66,.15,.13),vec3(.42,.10,.09),joint)*(.75+.5*phAsph.r);
            if (edgeDist>7.7 || edgeDist<6.08) col=vec3(.5,.49,.47)*(.8+.5*phAsph.r);
          }
          if (abs(edgeDist-5.75)<.08) col=vec3(.90,.90,.88);
        }
        if(tulip && radius<39. && abs(tCoord)<5.85){
          if(abs(tCoord)<5.62) col=phAsph*.80;
        }
        if(tulip && radius<38.65 && abs(radius-29.6)<.095 &&
           fract(atan(rot.y,rot.x)*5.093)>.48) col=vec3(.9);
        diffuseColor.rgb = col * grain;
        hgt += .012 * phAsph.r * seen(.04) + .002 * e * seen(.01) - 0.004 * slabJoint * seen(.02);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, .70, .40) * uN * 1.45 * (under(vST, 14., 5.8) + under(vST, 32., -5.8));')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = rRough;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bump(normal, hgt);')
  }

  const landMat = surface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), `
    float a = nn(vW.xz * 1.1), b = nn(vW.xz * 9.), e = nn(vW.xz * 55.);
    diffuseColor.rgb *= .65 + .45 * a + .3 * (b - .4) * seen(.12) + .25 * (e - .5) * seen(.02);
    hgt = .025 * b * seen(.12);`)

  const updateRoad = coastalDetails(scene,roadMat)
  const colsRoad = [-K.HALF - 1.5, -K.HALF, -3.5, -0.55, 1.8, 3.85, 5.65, K.HALF, K.HALF + 1.2, K.HALF + 7.2]

  for (let s0 = 0; s0 < K.LEN; s0 += 60) {
    const s1 = Math.min(K.LEN, s0 + 60), ds = 1.5
    const n = Math.round((s1 - s0) / ds) + 1, w = colsRoad.length
    const P = new Float32Array(n * w * 3), C = new Float32Array(n * w * 3), ST = new Float32Array(n * w * 2), I = []
    for (let i = 0; i < n; i++) {
      const s = Math.min(s0 + i * ds + (i === n - 1 ? 0.06 : 0), K.LEN) // pieces overlap by 6 cm, no crack between them
      for (let j = 0; j < w; j++) {
        const t = colsRoad[j], p = K.at(s, t), k = (i * w + j) * 3, k2 = (i * w + j) * 2
        P[k] = p.x; P[k + 2] = p.z
        P[k + 1] = t > K.HALF + 1.2 ? -0.6 : (t > K.HALF && !K.mouth(s) ? K.axisY(s) + 0.25 : K.axisY(s))
        C[k] = 1; C[k + 1] = 1; C[k + 2] = 1
        ST[k2] = s; ST[k2 + 1] = t
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < w - 1; j++) { if (j===colsRoad.length-2 && (K.onBridge(s0+i*ds) || s0+i*ds>K.ROXAS-12)) continue; const a = i * w + j, b = a + w; I.push(a, a + 1, b, b, a + 1, b + 1) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(P, 3))
    g.setAttribute('color', new THREE.BufferAttribute(C, 3))
    g.setAttribute('roadST', new THREE.BufferAttribute(ST, 2))
    g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere()
    const m = new THREE.Mesh(g, roadMat); m.receiveShadow = true; scene.add(m)
  }

  // Inland coastal esplanade & grass strip (-t)
  const colsLand = [-60, -36, -18, -K.HALF - 5, -K.HALF - 1.5]
  for (const side of [1, -1]) for (let s0 = side > 0 ? 0 : K.ROXAS + 30; s0 < K.LEN; s0 += 80) {         // 1: the city side; -1: the right hand side behind the Roxas Rotunda
    const s1 = Math.min(K.LEN, s0 + 80), ds = 4
    const n = Math.round((s1 - s0) / ds) + 1, w = colsLand.length
    const P = new Float32Array(n * w * 3), C = new Float32Array(n * w * 3), I = []
    for (let i = 0; i < n; i++) {
      const s = Math.min(s0 + i * ds, K.LEN)
      for (let j = 0; j < w; j++) {
        const t = colsLand[j], p = K.at(s, t * side), k = (i * w + j) * 3
        P[k] = p.x; P[k + 2] = p.z; P[k + 1] = K.onBridge(s) || K.locate(p.x, p.z).t * side > t + 3 ? -4 : K.lay(p.x, p.z, t) // inside a bend the strip would run into the road: sink it
        const nv = K.noise(p.x / 18, p.z / 18)
        C.set([0.27 + 0.10 * nv, 0.25 + 0.09 * nv, 0.19 + 0.05 * nv], k) // dirt lots between the houses
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + w; if (side > 0) I.push(a, a + 1, b, b, a + 1, b + 1); else I.push(a, b, a + 1, b, b + 1, a + 1) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(P, 3))
    g.setAttribute('color', new THREE.BufferAttribute(C, 3))
    g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere()
    const m = new THREE.Mesh(g, landMat); m.receiveShadow = true; scene.add(m)
  }

  // the plain behind it: a grid of the whole country, under water wherever it is not inland
  {
    const cell = 60, nx = 224, nz = 120, x0 = -2600, z0 = -6400, P = [], C = [], I = [], land = []
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * cell, z = z0 + j * cell, l = K.locate(x, z), t = l.s > K.ROXAS + 30 && K.townRight(x, z) ? -Math.abs(l.t) : l.t, ok = t < -(K.HALF + 32) && !(x>8180 && x<8610) && (t < -130 || !K.onBridge(l.s)), nv = K.noise(x / 90, z / 90); land.push(ok)
      P.push(x, ok ? K.lay(x, z, t) - 0.2 : -4, z); C.push(...(t > -170 ? [0.27 + 0.08 * nv, 0.26 + 0.08 * nv, 0.18] : [0.11 + 0.08 * nv, 0.19 + 0.08 * nv, 0.07]))
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; if (land[a] || land[a + 1] || land[b] || land[b + 1]) I.push(a, b, a + 1, a + 1, b, b + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals()
    const m = new THREE.Mesh(g, landMat); m.receiveShadow = true; scene.add(m)
  }

  // Everything that stands in rows: instances in pieces of the road, so that only the pieces in view are drawn
  const chunks = [], CH = 300
  const dummy = new THREE.Object3D(), tint = new THREE.Color()
  let seed = 91
  const rr = () => { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0; return (seed >>> 0) / 4294967296 }
  const rows = (src, reach, shadow = true) => {
    const meshes = []; src.updateMatrixWorld(true); src.traverse((o) => { if (o.isMesh) meshes.push(o) })
    const lists = Array.from({ length: Math.ceil(K.LEN / CH) }, () => [])
    return {
      put(s, x, y, z, ry, sc = 1, c = 0xffffff, rx = 0, rz = 0) { dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz, 'YXZ'); dummy.scale.setScalar(sc); dummy.updateMatrix(); lists[Math.min(lists.length - 1, Math.floor(s / CH))].push([dummy.matrix.clone(), c]) },
      done() {
        lists.forEach((list, i) => {
          if (!list.length) return
          for (const src of meshes) {
            const m = new THREE.InstancedMesh(src.geometry, src.material, list.length); m.castShadow = shadow; m.receiveShadow = true
            list.forEach(([mat, c], k) => { m.setMatrixAt(k, mat); m.setColorAt(k, tint.set(c)) }); m.computeBoundingSphere(); scene.add(m); chunks.push({ m, s: (i + 0.5) * CH, reach, shadow })
          }
        })
      },
    }
  }
  const kit = (name) => { const o = part(name.startsWith('House') ? 'houses' : 'props', name).clone(); o.position.set(0, 0, 0); return o }

  // tetrapods and boulders along the waterline
  const tetra = rows(kit('Tetrapod'), 900)
  for (let s = 0; s < K.ROXAS - 14; s += 1.9) for (const [t, y] of [[K.HALF + 6.4, 0.5], [K.HALF + 7.8, 0.0]]) { if (rr() < 0.12) continue; const p = K.at(s + rr() * 1.2, t + rr() * 0.9); tetra.put(s, p.x, y + rr() * 0.3, p.z, rr() * 6.28, 0.78 + rr() * 0.25, new THREE.Color().setScalar(0.72 + rr() * 0.3), rr() * 6.28) }
  tetra.done()

  // the barangay below the road: rusty iron, hollow blocks, bare concrete, trees in the gaps
  const house = Array.from({ length: 8 }, (_, i) => rows(kit(`House${i}`), 1500)), PICK = [0, 0, 2, 2, 4, 5, 5, 7, 7, 0, 3, 4, 1, 6]
  const SIZE = [9, 11, 11, 9.5, 8, 12.5, 8, 7]
  const tree = [rows(kit('Trunk'), 420, false), rows(kit('Crown'), 1300)]
  // Ground existing local tree assets in the rotunda planting bed.
  for(const [mid,cx,cz] of [[7431,6644.9555,122.0689],[K.ROXAS,rox.x,rox.z]]) for(let i=0;i<9;i++){
    const a=i*2.39996, d=7+8*(i%3)/2
    const x=cx+d*Math.cos(a), z=cz+d*Math.sin(a)
    for(const row of tree) row.put(mid,x,K.axisY()+.41,z,a,.52+.18*Math.sin(i*4))
  }
  const inland = (x, z, room) => K.locate(x, z).t < -(K.HALF + room)      // in a bend the far end of a row can come out on another stretch of the road
  const plant = (s, t, sc) => { const p = K.at(s, t); if (K.onBridge(s) || K.junction(s,10) || !inland(p.x, p.z, 9)) return
    const y = K.lay(p.x, p.z, t), a = rr() * 6.28, c = new THREE.Color().setHSL(0.24 + rr() * 0.06, 0.25, 0.72 + rr() * 0.2); tree[0].put(s, p.x, y, p.z, a, sc); tree[1].put(s, p.x, y, p.z, a, sc, c) }
  const rowT = [16, 28, 41, 54, 68, 84, 102, 122]
  rowT.forEach((off, row) => {
    for (let s = rr() * 8; s < K.LEN - 8;) {
      let k = PICK[(rr() * PICK.length) | 0]; if (row === 0 && (k === 6 || k === 1)) k = 2
      const len = SIZE[k], t = -(K.HALF + off + (rr() - 0.5) * 3)
      if (rr() < 0.15 + row * 0.03) { plant(s + 3, t, 0.75 + rr() * 0.5); s += 7; continue }
      const p = K.at(s + len / 2, t), side = Math.abs(K.locate(p.x, p.z).t - t) < 2.5       // inside of a bend: rows of another stretch may cross
      if (side && !K.onBridge(s) && !K.junction(s,16)) house[k].put(s, p.x, K.lay(p.x, p.z, t), p.z, -p.h + (rr() - 0.5) * 0.22 + (rr() < 0.3 ? Math.PI : 0), 0.92 + rr() * 0.2, new THREE.Color().setHSL(0.09 + rr() * 0.06, 0.18 * rr(), 0.80 + rr() * 0.2))
      s += len + 0.8 + rr() * 2.6
      if (rr() < 0.22) plant(s - 1, t + 5, 0.5 + rr() * 0.35)
    }
  })
  // houses on the right hand side of M. Roxas Extension
  for (const off of [16, 28, 41, 54]) for (let s = K.ROXAS + 62 + off; s < K.LEN - 8;) {
    const k = PICK[(rr() * PICK.length) | 0], t = K.HALF + off + (rr() - 0.5) * 3, p = K.at(s + SIZE[k] / 2, t)
    if (K.townRight(p.x, p.z) && Math.abs(K.locate(p.x, p.z).t - t) < 2.5) house[k].put(s, p.x, K.lay(p.x, p.z, -t), p.z, -p.h + Math.PI + (rr() - 0.5) * 0.2, 0.92 + rr() * 0.2, new THREE.Color().setHSL(0.09 + rr() * 0.06, 0.18 * rr(), 0.80 + rr() * 0.2))
    s += SIZE[k] + 0.8 + rr() * 5
  }
  for (let s = 0; s < K.LEN; s += 3.2) plant(s, -(K.HALF + 145 + rr() * 260), 1.0 + rr() * 0.9)
  house.forEach((h) => h.done()); tree.forEach((t) => t.done())

  // Instanced WHITE slatted coastal railings on BOTH outer edges of the entire 7.33km highway
  const railStep = 3.0, railPerSide = Math.floor(K.LEN / railStep)
  const railPostMat = new THREE.MeshStandardMaterial({ color: 0xe8eae8, roughness: 0.65 })
  const solo = (w, h, d) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), railPostMat)); return g }
  const posts = rows(solo(0.24, 1.12, 0.26), 1500), bars = rows(solo(0.13, 0.20, railStep + 0.05), 1500)
  for (let i = 0; i < railPerSide; i++) {
    const sR = i * railStep
    for (const side of [-K.HALF - 0.25, K.HALF + 0.25]) {
      if ((side<0 && K.junction(sR)) || (side>0 && K.mouth(sR)) || Math.abs(sR-5404)<10) continue
      const p = K.at(sR, side), pm = K.at(sR + railStep * 0.5, side)
      posts.put(sR, p.x, p.y + 0.55, p.z, -p.h)
      for (const hOff of [0.30, 0.62, 0.95]) bars.put(sR, pm.x, pm.y + hOff, pm.z, -pm.h)
    }
  }
  posts.done(); bars.done()

  // street lamps with their arm over the road, both edges
  const lamp = rows(kit('Lamp'), 900), glows = []
  for (let s = 14; s < K.LEN; s += 36) for (const side of [-1, 1]) { if (K.junction(s+(side>0?0:18))) continue; const p = K.at(s + (side > 0 ? 0 : 18), side * (K.HALF + 0.75)); lamp.put(s, p.x, p.y, p.z, -p.h + (side < 0 ? Math.PI : 0)); const q = K.at(s + (side > 0 ? 0 : 18), side * (K.HALF - 1.95)); glows.push([q.x, q.y + 8.6, q.z]) }
  lamp.done(); streetGlow(scene, glows)

  // Bucana Bridge: white tapered pylons (19.5 m) leaning along the road, a fan of white stay cables, deck edge
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0xeef0ee, roughness: 0.55 }), cableMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f6, roughness: 0.4 })
  const flag = (() => {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const x = cv.getContext('2d')
    x.fillStyle = '#0038a8'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#ce1126'; x.fillRect(0, 32, 128, 32); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 0); x.lineTo(56, 32); x.lineTo(0, 64); x.fill(); x.fillStyle = '#fcd116'; x.beginPath(); x.arc(18, 32, 7, 0, 7); x.fill()
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })
  })()
  const cables = []
  for (const [k, sPylon] of [9129, 9289, 9449].entries()) for (const side of [-1, 1]) {
    const tilt = k === 1 ? -0.10 : 0.16, t0 = side * (K.HALF + 1.5), bp = K.at(sPylon, t0), g = new THREE.Group()
    const geo = new THREE.CylinderGeometry(0.62, 1.05, 19.5, 4, 1).rotateY(Math.PI / 4).scale(1.0, 1, 1.75).translate(0, 9.75, 0).toNonIndexed(); geo.computeVertexNormals()
    const pylon = new THREE.Mesh(geo, pylonMat), foot = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8, 5), pylonMat), plate = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), flag)
    plate.position.set(0, 13.4, 1.12); foot.position.y = -4.1; pylon.castShadow = foot.castShadow = true; pylon.add(plate); pylon.rotation.x = tilt; g.add(pylon, foot); g.position.set(bp.x, bp.y, bp.z); g.rotation.y = -bp.h; scene.add(g); g.updateMatrixWorld(true)
    for (const dirSign of [-1, 1]) for (let c = 1; c <= 9; c++) {
      const a = K.at(sPylon + dirSign * (5 + c * 6.4), t0 - side * 0.7); cables.push([pylon.localToWorld(new THREE.Vector3(0, 9.0 + c * 1.12, 0)), new THREE.Vector3(a.x, a.y + 0.3, a.z)])
    }
  }
  const cable = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 6), cableMat, cables.length), up = new THREE.Vector3(0, 1, 0); cable.castShadow = true
  cables.forEach(([a, b], i) => { const d = b.clone().sub(a); dummy.position.copy(a).addScaledVector(d, 0.5); dummy.scale.set(1, d.length(), 1); dummy.quaternion.setFromUnitVectors(up, d.normalize()); dummy.updateMatrix(); cable.setMatrixAt(i, dummy.matrix) })
  dummy.scale.setScalar(1); cable.computeBoundingSphere(); scene.add(cable)

  // Davao skyline behind the barangay
  const face = new THREE.TextureLoader().load('./assets/tower.jpg'); face.colorSpace = THREE.SRGBColorSpace; face.wrapS = face.wrapT = THREE.RepeatWrapping; face.anisotropy = 8
  const wallM = new THREE.MeshStandardMaterial({ map: face, roughness: 0.8, name: 'Tower' }), topM = new THREE.MeshStandardMaterial({ color: 0x8d8a83, roughness: 0.9 })
  for (const [w, h, d, n] of [[22, 58, 22, 16], [30, 36, 18, 26], [18, 24, 26, 34], [26, 78, 24, 9]]) {
    const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(w / 18), uv.getY(i) * Math.round(h / 18))
    const m = new THREE.InstancedMesh(g, [wallM, wallM, topM, topM, wallM, wallM], n)
    for (let i = 0; i < n; i++) { const s = (i + rr()) / n * K.LEN, t = -(190 + rr() * 420 + h * 2), p = K.at(s, t); dummy.position.set(p.x, inland(p.x, p.z, 60) ? 0 : -500, p.z); dummy.rotation.set(0, -p.h + rr() * 0.6, 0); dummy.scale.set(1, 0.8 + rr() * 0.4, 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, tint.setHSL(0.09, 0.15 * rr(), 0.8 + rr() * 0.2)) }
    dummy.scale.setScalar(1); m.computeBoundingSphere(); m.receiveShadow = false; scene.add(m)
  }

  // Mount Apo with its foothills, and Samal across the gulf: far shapes that travel with the camera, painted with the air in front of them
  const far = new THREE.Group(); scene.add(far)
  const range = (az, wide, prof, hex, haze, dist, z0 = 0) => {
    const N = 220, M = 22, V = [], C = [], I = [], a = new THREE.Color(hex), b = new THREE.Color(haze), c = new THREE.Color()
    const hgt = (i, j) => { const u = i / N * 2 - 1, k = j / M, r = 1 - Math.abs(2 * K.noise(i * 0.16 + z0, k * 5 + z0) - 1), r2 = 1 - Math.abs(2 * K.noise(i * 0.41 + z0, k * 11) - 1); return prof(u) * (1 - k) * (1 - 0.34 * k * (r * 0.7 + r2 * 0.3)) }
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const w = az + (i / N * 2 - 1) * wide, d = dist * (1 - 0.30 * j / M), y = hgt(i, j), slope = hgt(Math.min(N, i + 1), j) - hgt(Math.max(0, i - 1), j)
      V.push(Math.sin(w) * d, y - 12, -Math.cos(w) * d); c.copy(a).multiplyScalar(K.clamp(1 - slope * 0.006, 0.72, 1.22)).lerp(b, K.clamp(1 - y / 620, 0.12, 0.92) ** 1.5); C.push(c.r, c.g, c.b)
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = i * (M + 1) + j; I.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I)
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, name: 'Far' })); m.frustumCulled = false; far.add(m)
  }
  const n1 = (u, f, o) => K.noise(u * f + o, o) - 0.5
  range(0.98, 0.62, (u) => 900 * Math.exp(-((u + 0.02) ** 2) / 0.030) * (1 + 0.12 * n1(u, 26, 3)) + 430 * Math.exp(-((u - 0.30) ** 2) / 0.05) + 380 * Math.exp(-((u + 0.36) ** 2) / 0.06) + (150 + 110 * n1(u, 9, 5)) * (1 - u ** 4), 0x5d7a94, 0xb4c3cd, 6200, 3)
  range(0.72, 0.95, (u) => (150 + 170 * n1(u, 11, 8) + 50 * n1(u, 37, 2)) * (1 - u ** 6), 0x55735f, 0xa9b9bb, 4300, 9)
  range(2.25, 0.36, (u) => Math.max(0, (150 + 90 * n1(u, 8, 1) + 24 * n1(u, 40, 4)) * (1 - u ** 4)), 0x5f7f80, 0xa9bcc2, 5200, 21)

  // Landmarks: BAGO APLAYA (32m) & TALOMO (2700m) green highway signs (NO taho vendor)
  const makeSign = (label, sPos, tPos) => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192
    const ctx = cv.getContext('2d')
    ctx.fillStyle = '#0f5c36'; ctx.fillRect(0, 0, 512, 192)
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10; ctx.strokeRect(10, 10, 492, 172)
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 62px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(label, 256, 98, 460)
    const texS = new THREE.CanvasTexture(cv); texS.colorSpace = THREE.SRGBColorSpace; texS.anisotropy = 8
    const grp = new THREE.Group()
    const postMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.8, roughness: 0.35 })
    for (const x of [-1.2, 1.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.6, 6), postMat)
      post.position.set(x, 2.3, 0); post.castShadow = true; grp.add(post)
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 0.08), [postMat, postMat, postMat, postMat, new THREE.MeshStandardMaterial({ map: texS, roughness: 0.45 }), postMat])
    board.position.set(0, 3.8, 0); board.castShadow = true; grp.add(board)
    const p = K.at(sPos, tPos)
    grp.position.set(p.x, p.y, p.z); grp.rotation.y = -p.h
    scene.add(grp)
  }
  makeSign('BAGO APLAYA', 32, -9.2)
  makeSign('LEFT  TALOMO', 1510, -9.2)
  makeSign('TALOMO RIVER', 3810, -9.2)
  makeSign('DUMALAG', 5350, -9.2)
  makeSign('TULIP DRIVE', 7370, -9.2)
  makeSign('BUCANA BRIDGE', 9000, -9.2)
  makeSign('ROXAS AVE EXIT  1 km', K.GOAL - 1000, 9.2)
  makeSign('ROXAS AVE EXIT  300 m', K.GOAL - 300, 9.2)
  // the finish: a green gantry across M. Roxas Extension
  {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192; const x = cv.getContext('2d')
    x.fillStyle = '#0f5c36'; x.fillRect(0, 0, 1024, 192); x.strokeStyle = '#fff'; x.lineWidth = 8; x.strokeRect(9, 9, 1006, 174); x.fillStyle = '#ffd21c'; x.fillRect(760, 34, 220, 124); x.fillStyle = '#0f3d26'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 84px system-ui, sans-serif'; x.fillText('EXIT', 870, 100, 200)
    x.fillStyle = '#fff'; x.font = 'bold 104px system-ui, sans-serif'; x.fillText('↑ ROXAS AVE', 385, 100, 690)
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
    const steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.6, roughness: 0.4 }), p = K.at(K.GOAL), g = new THREE.Group(), add = (w, h, d, m, px, py, pz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); o.castShadow = true; g.add(o) }
    for (const side of [-1, 1]) add(0.4, 7.6, 0.4, steel, side * (K.HALF + 0.9), 3.8, 0)
    add(18, 0.35, 0.35, steel, 0, 7.4, 0); add(18, 0.25, 0.25, steel, 0, 5.4, 0); add(11, 2.06, 0.1, [steel, steel, steel, steel, new THREE.MeshStandardMaterial({ map, roughness: 0.45, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 }), steel], 0, 6.4, 0.25)
    const check = document.createElement('canvas'); check.width = 22; check.height = 4; const c = check.getContext('2d'); for (let i = 0; i < 88; i++) { c.fillStyle = (i % 22 + (i / 22 | 0)) % 2 ? '#f4f4f0' : '#16181c'; c.fillRect(i % 22, i / 22 | 0, 1, 1) }
    const chk = new THREE.CanvasTexture(check); chk.colorSpace = THREE.SRGBColorSpace; chk.magFilter = THREE.NearestFilter; const line = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); line.position.y = 0.02; line.receiveShadow = true; g.add(line)
    g.position.set(p.x, p.y, p.z); g.rotation.y = -p.h; scene.add(g)
  }
  for (const h of K.humps) makeSign('HUMP  50 m', h-50, 9.2)

  // Blue bancas with outriggers on the gulf
  const bancas = [], hullKit = part('props', 'Banca')
  for (let i = 0; i < 34; i++) {
    const b = hullKit.clone(), t = 34 + rr() * rr() * 260, bp = K.at(120 + i * 214, t)
    b.position.set(bp.x, 0.15, bp.z); b.rotation.set(0, -bp.h + (rr() - 0.5) * 2.4, 0); scene.add(b); sleeper(b); bancas.push({ mesh: b, s: 120 + i * 214, phase: i * 1.7 })
  }

  // single things (road pieces, signs, kerbs, junction details): only those near the rider are drawn. The reach grows with their size
  const things = [], ball = new THREE.Sphere(), keep = new Set([ocean, far, ...bancas.map((b) => b.mesh), ...chunks.map((c) => c.m)])
  scene.updateMatrixWorld(true)
  for (const top of scene.children) {
    if (before.has(top) || keep.has(top)) continue
    top.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (ball.radius > 400) return
      things.push({ o: sleeper(o), s: K.locate(ball.center.x, ball.center.z).s, reach: o.material === roadMat || o.material === landMat ? 3400 : ball.radius < 2.5 ? 420 : ball.radius < 12 ? 1000 : 2000 }); if (o === top) { o.matrixAutoUpdate = false }
    })
  }
  let culledAt = -1e9, culledNear = 0
  let tTotal = 0
  return {
    near: 1,
    plain(on) { for (const c of chunks) c.m.castShadow = c.shadow && !on },      // slow device: rows of houses, rails and trees without shadows
    update(dt, cam, sNow) {
      updateRoad(dt,sNow)
      far.position.set(cam.position.x, 0, cam.position.z)
      if (Math.abs(sNow - culledAt) > 12 || culledNear !== this.near) { culledAt = sNow; culledNear = this.near; const k = Math.max(0.42, this.near); for (const q of things) q.o.visible = Math.abs(q.s - sNow) < q.reach * k + 60 }
      for (const c of chunks) c.m.visible = Math.abs(c.s - sNow) < c.reach * this.near + CH / 2
      oceanTime.value += dt; tTotal += dt
      for (const b of bancas) {
        b.mesh.visible = Math.abs(b.s - sNow) < 900 * Math.max(0.6, this.near); if (!b.mesh.visible) continue
        b.mesh.position.y = 0.18 + Math.sin(tTotal * 1.8 + b.phase) * 0.14
        b.mesh.rotation.z = Math.sin(tTotal * 1.4 + b.phase) * 0.06
      }
    },
  }
}

// soft dark patch under things that stand on the road
let _blob = null
export function blob(w, d) {
  if (!_blob) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31)
    g.addColorStop(0, 'rgba(0,0,0,.72)'); g.addColorStop(0.55, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64)
    _blob = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), _blob); m.position.y = 0.025; return m
}

// KAMOTE RIDER: MakeHuman body in a KAMOTE dry-fit, cargo shorts and flip-flops, no helmet, on the 150 cc underbone. Hands and feet are solved onto bars and pegs in every pose.
export function rider(scene) {
  const g = new THREE.Group(), bike = new THREE.Group(), mdl = MODEL.bike_raider_drag.clone(true), man = new Figure('char_rider', 1.05)
  bike.position.set(0, 0.295, 0.64); bike.add(mdl, man.root); g.add(bike, blob(0.95, 2.3)); scene.add(g); headlights(g, 0, 0.86, 0.62, 0.92, 0.74, 14, 0.35)
  const wheelR = mdl.getObjectByName('WheelR'), wheelF = mdl.getObjectByName('WheelF')
  let tail = null; mdl.traverse((o) => { if (o.isMesh && o.material.name === 'Taillight') tail = o.material = o.material.clone() })
  man.grip(1)
  const headBits = []; man.root.traverse((o) => { if (o.isMesh && ['Hair', 'Shades', 'Brow', 'Eyes'].includes(o.material.name)) headBits.push(o) })
  const qa = new THREE.Quaternion(), Zz = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0), mix3 = (a, b, c, u, s) => a * (1 - u) * (1 - s) + b * u + c * s * (1 - u)
  let clock = 0

  return {
    root: g, man, g, bike,
    setHelmetCam(on) { headBits.forEach((o) => { o.visible = !on }); man.bone.head.o.scale.setScalar(on ? 0.01 : 1) },
    pose(r, braking = 0, dt = 0) {
      clock += dt; g.position.set(r.x, r.y, r.z)
      g.quaternion.setFromAxisAngle(Y, -r.h).multiply(qa.setFromAxisAngle(Zz, -r.lean))
      bike.rotation.x = r.pitch; wheelR.rotation.x = wheelF.rotation.x = -r.wheel
      if (tail) tail.emissiveIntensity = braking ? 5 : 1.2

      // sitting / lying flat (dapa) / standing on the pegs
      const u = r.superman, s = r.stand, cr = r.crouch * (1 - u) * (1 - s), wh = r.wheelie * (1 - u), hum = Math.sin(clock * 38) * 0.0025 * Math.min(1, r.v / 12)
      man.sit(0, mix3(0.62 - 0.03 * cr, 0.70, 0.90, u, s) + hum, mix3(-0.33 + 0.06 * wh, -0.13, -0.40, u, s), mix3(0.62 + 0.22 * cr - 0.18 * wh, 1.50, 1.02, u, s), mix3(0.72, 0.82, 0.70, u, s))
      man.turn('spine_03', -0.13 - 0.1 * u - 0.15 * (r.chased ?? 0) * (1 - s), 0, r.lean * 0.12)
      if (Math.abs(r.glance ?? 0) > 0.02) { man.turn('neck_01', 0.22, 0.55 * r.glance, 0); man.turn('head', 0.22, 1.05 * r.glance, 0); man.turn('spine_02', -0.12, 0.22 * r.glance, 0) }     // over the shoulder
      if (r.taunt > 0.01) { man.turn('neck_01', 0.2, 0.45 * r.taunt, 0); man.turn('head', 0.2, 0.85 * r.taunt, 0) }
      g.updateMatrixWorld(true)
      for (const [n, k] of [['l', -1], ['r', 1]]) {
        man.reach(`upperarm_${n}`, `lowerarm_${n}`, `hand_${n}`, k * 0.285, 0.705, -0.925, k * 0.9, -0.25, 0.35); man.point(`hand_${n}`, `middle_01_${n}`, k * 0.10, -0.30, -1)
        const up = n === 'l' ? (r.taunt ?? 0) * (1 - 0.6 * u) : 0        // taunt: the left hand leaves the bar and shakes a fist
        if (up > 0.01) { const w = Math.sin(clock * 17) * 0.10 * up; man.reach('upperarm_l', 'lowerarm_l', 'hand_l', -0.285 - 0.23 * up + w, 0.705 + (0.62 + 0.45 * s - 0.1 * u) * up, -0.925 + 0.42 * up, -1, -0.5, 0.2); man.point('hand_l', 'middle_01_l', w * 2, 0.4 + 0.6 * up, -0.6 + 0.4 * up) }
        man.reach(`thigh_${n}`, `calf_${n}`, `foot_${n}`, k * (0.175 - 0.05 * u), mix3(0.03, 0.70, 0.03, u, s) + 0.02 * u * Math.sin(clock * 9 + k), mix3(-0.44, 0.72, -0.44, u, s), k * 0.35, 0.5 - 0.6 * u, -1 + 0.6 * u)
        man.point(`foot_${n}`, `ball_${n}`, k * 0.10, mix3(-0.42, -0.35, -0.42, u, s), mix3(-1, 1.0, -1, u, s))
      }
    },
  }
}
