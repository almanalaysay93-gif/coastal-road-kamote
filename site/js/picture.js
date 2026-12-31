// THE PICTURE: the scene is drawn into a buffer with real light values at a share of the screen size, then one last pass makes the finished picture: sharpening, glow-free film curve (AgX), fine grain.
// The share can change in the middle of the game: this is the brake for a slow graphics card.
import * as THREE from 'three'
export class Picture {
  constructor(renderer, scene, camera, light = false) {
    this.light = light            // phone: up to 2 points of the picture for one of the page (its screen has about 3); slow phones step down by themselves
    this.r = renderer; this.scene = scene; this.camera = camera; this.share = 1
    renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setPixelRatio(1)
    this.buffer = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })
    this.mat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { tC: { value: this.buffer.texture }, uPx: { value: new THREE.Vector2() }, uSharp: { value: .5 }, uTime: { value: 0 }, uLight: { value: 1.22 } },
      vertexShader: 'out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
        in vec2 vU; out vec4 o; uniform sampler2D tC; uniform vec2 uPx; uniform float uSharp, uTime, uLight;
        // AgX: keeps the colour of very bright things instead of burning them to yellow or cyan
        vec3 agx(vec3 v){
          v = mat3(.842479,.0423283,.0423757, .0784336,.878469,.0784336, .0792237,.0791661,.879143) * v;
          v = (clamp(log2(max(v, 1e-6)), -12.47393, 4.026069) + 12.47393) / 16.5; vec3 a = v*v, b = a*a;
          v = 15.5*b*a - 40.14*b*v + 31.96*b - 6.868*a*v + .4298*a + .1191*v - .00232;
          float l = dot(v, vec3(.2126,.7152,.0722)); v = pow(max(v, 0.), vec3(1.25)); v = max(vec3(0.), mix(vec3(dot(v, vec3(.2126,.7152,.0722))), v, 1.32));
          return mat3(1.19688,-.0528969,-.0529716, -.0980209,1.1519,-.0980435, -.0990297,-.0989612,1.15107) * v;
        }
        void main(){
          vec3 c = texture(tC, vU).rgb, n = (texture(tC, vU+vec2(uPx.x,0)).rgb + texture(tC, vU-vec2(uPx.x,0)).rgb + texture(tC, vU+vec2(0,uPx.y)).rgb + texture(tC, vU-vec2(0,uPx.y)).rgb) * .25;
          // PS2 golden-hour bloom (tight 8-tap soft glow on true bright highlights > 1.35 only: sun & emissive lights)
          vec3 bSum = vec3(0.);
          vec2 r1 = uPx * 3.0, r2 = uPx * 5.5;
          bSum += max(texture(tC, vU + vec2(r1.x, 0.)).rgb - 1.35, 0.) + max(texture(tC, vU - vec2(r1.x, 0.)).rgb - 1.35, 0.);
          bSum += max(texture(tC, vU + vec2(0., r1.y)).rgb - 1.35, 0.) + max(texture(tC, vU - vec2(0., r1.y)).rgb - 1.35, 0.);
          bSum += max(texture(tC, vU + vec2(r2.x, r2.y)).rgb - 1.35, 0.) + max(texture(tC, vU + vec2(-r2.x, r2.y)).rgb - 1.35, 0.);
          bSum += max(texture(tC, vU + vec2(r2.x, -r2.y)).rgb - 1.35, 0.) + max(texture(tC, vU + vec2(-r2.x, -r2.y)).rgb - 1.35, 0.);
          c = max(c + clamp((c - n) * uSharp, -.14*c, .35*c + .02), 0.) + bSum * vec3(0.08, 0.06, 0.035);
          vec2 q = vU - .5;
          c = agx(c * uLight * vec3(1.04, 1.00, 0.94) * (1. - dot(q, q) * .55));
          // a trace of PS2 dither: 6 bits a channel, no scan lines (they beat against the pixels of the screen)
          float dither = (fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .014;
          c = floor(clamp(c + dither, 0., 1.) * 96.0 + 0.5) / 96.0;
          o = vec4(clamp(c, 0., 1.), 1.);
        }`,
    })
    this.tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), this.mat); this.tri.frustumCulled = false
    this.one = new THREE.Scene().add(this.tri); this.flat = new THREE.Camera()
  }
  // share: 1 = every pixel of the screen, .5 = half in each direction. The text and buttons of the page always stay sharp
  size(share = this.share) {
    this.share = share
    const dpr = Math.min(devicePixelRatio || 1, this.light ? 2 : 1.5), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr), a = Math.max(2, Math.round(w * share)), b = Math.max(2, Math.round(h * share))
    this.r.setSize(w, h, false); this.buffer.setSize(a, b); this.mat.uniforms.uPx.value.set(1 / a, 1 / b); this.mat.uniforms.uSharp.value = .4 + .45 * Math.min(1, (1 - share) / .4)
    this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix()
  }
  draw() { this.r.setRenderTarget(this.buffer); this.r.render(this.scene, this.camera); this.mat.uniforms.uTime.value = performance.now() % 1000; this.r.setRenderTarget(null); this.r.render(this.one, this.flat) }
}
