import * as THREE from 'three';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildWorld } from './world.js';
import { initOverlay, updateOverlay } from './overlay.js';

const W = 1080, H = 1920, FPS = 30, DUR = 90.0;
const SS = 1.25;

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = null;
const camera = new THREE.PerspectiveCamera(34, W / H, 0.08, 2000);

const rt = new THREE.WebGLRenderTarget(Math.round(W * SS), Math.round(H * SS), {
  type: THREE.HalfFloatType,
  depthBuffer: true,
  depthTexture: new THREE.DepthTexture(Math.round(W * SS), Math.round(H * SS), THREE.UnsignedIntType),
  samples: 0,
});
rt.texture.minFilter = THREE.LinearFilter;
rt.texture.magFilter = THREE.LinearFilter;

const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: rt.texture },
    tDepth: { value: rt.depthTexture },
    uNear: { value: camera.near },
    uFar: { value: camera.far },
    uFocus: { value: 8 },
    uAperture: { value: 0.3 },
    uExposure: { value: 1.1 },
    uTime: { value: 0 },
    uVig: { value: 0.38 },
    uRes: { value: new THREE.Vector2(W, H) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDiffuse, tDepth;
    uniform float uNear, uFar, uFocus, uAperture, uExposure, uTime, uVig;
    uniform vec2 uRes;

    float linearDepth(float d){
      float z = d * 2.0 - 1.0;
      return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
    }
    vec3 aces(vec3 x){
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }
    float hash(vec2 p){
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main(){
      vec2 uv = vUv;
      vec2 c = uv - 0.5;
      // chromatic aberration
      vec2 ca = c * (0.0011 + 0.0016 * dot(c, c));
      vec3 col;
      col.r = texture2D(tDiffuse, uv + ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - ca).b;

      float d = linearDepth(texture2D(tDepth, uv).x);
      float coc = clamp(abs(d - uFocus) / max(uFocus, 0.2) * uAperture, 0.0, 1.0);
      vec3 blur = vec3(0.0);
      const int N = 12;
      for (int i = 0; i < N; i++){
        float fi = float(i);
        float a = fi * 2.39996323;
        float r = sqrt((fi + 0.5) / float(N));
        vec2 off = vec2(cos(a), sin(a)) * r * coc * 15.0 / uRes;
        blur += texture2D(tDiffuse, clamp(uv + off, 0.001, 0.999)).rgb;
      }
      blur /= float(N);
      col = mix(col, blur, smoothstep(0.12, 0.85, coc));

      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, col * vec3(1.05, 1.0, 0.93), smoothstep(0.22, 0.95, luma));
      col = mix(col, col * vec3(0.93, 0.99, 1.07), 1.0 - smoothstep(0.02, 0.35, luma));

      col = aces(col * uExposure);
      float v = smoothstep(1.18, 0.30, length(c * vec2(1.0, 1.22)));
      col *= mix(1.0, v, uVig);
      col = pow(max(col, 0.0), vec3(1.0 / 2.2));
      float g = hash(uv * uRes + uTime * 31.7) - 0.5;
      col += g * 0.035;
      gl_FragColor = vec4(col, 1.0);
    }`,
  depthTest: false,
  depthWrite: false,
});
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(W, H);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.left = '0';
labelRenderer.domElement.style.top = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
labelRenderer.domElement.style.zIndex = '2';
document.body.appendChild(labelRenderer.domElement);

const world = buildWorld(scene);

const EXPOSURE = {
  temple: 1.05,
  city: 1.0,
  workshop: 1.18,
  mech: 1.08,
  museum: 0.95,
};

let BEATS = [];
try {
  const res = await fetch('../docs/beats.json');
  BEATS = await res.json();
} catch (err) {
  console.error('beats load failed', err);
}
BEATS = BEATS.slice().sort((a, b) => a.t - b.t);

initOverlay(world.mech.anchors);

function beatAt(t) {
  let b = BEATS[0];
  for (let i = 0; i < BEATS.length; i++) {
    if (t >= BEATS[i].t - 1e-6) b = BEATS[i];
    else break;
  }
  return b;
}

const easeOut = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

function applyCamera(t, beat) {
  const u = Math.min(1, Math.max(0, (t - beat.t) / beat.dur));
  const e = easeOut(u);
  tmpA.fromArray(beat.from);
  tmpB.fromArray(beat.to);
  camera.position.lerpVectors(tmpA, tmpB, e);
  tmpA.fromArray(beat.look);
  camera.lookAt(tmpA);
  camera.fov = beat.fov;
  camera.near = beat.shot === 'pipe-macro' || beat.shot === 'coin-slot' ? 0.03 : 0.08;
  camera.far = 2000;
  camera.updateProjectionMatrix();
  postMat.uniforms.uNear.value = camera.near;
  postMat.uniforms.uFar.value = camera.far;
  postMat.uniforms.uFocus.value = beat.focus;
  postMat.uniforms.uAperture.value = beat.ap;
}

async function renderAt(t) {
  const beat = beatAt(t);
  world.update(t, beat);
  applyCamera(t, beat);
  updateOverlay(t, beat);
  postMat.uniforms.uTime.value = t;
  let exposure = EXPOSURE[beat.scene] || 1.1;
  if (beat.shot === 'credits') exposure *= 0.62;
  else if (beat.shot === 'title-card') exposure *= 0.95;
  postMat.uniforms.uExposure.value = exposure;

  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  labelRenderer.render(scene, camera);

  renderer.setRenderTarget(rt);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(postScene, postCam);

  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return { shot: beat.shot, scene: beat.scene };
}

window.renderAt = renderAt;
window.FPS = FPS;
window.DURATION = DUR;
window.__beats = BEATS;
window.__world = world;
window.__dbg = { camera, renderer, scene, postMat };
window.__THREE = THREE; window.__scene = scene; window.__cam = camera;

await document.fonts.ready;
await renderAt(0);

if (new URLSearchParams(location.search).has('play')) {
  const t0 = performance.now();
  const loop = () => {
    const t = ((performance.now() - t0) / 1000) % DUR;
    renderAt(t).then(() => requestAnimationFrame(loop));
  };
  loop();
}
