import * as THREE from 'three';
import { buildWorld } from './world.js';
import { buildScenes } from './scenes.js';
import { initOverlay, updateOverlay } from './overlay.js';

const W = 1080, H = 1920, FPS = 30, DUR = 90;

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance',
});
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, W / H, 0.5, 5200);

const world = buildWorld(scene, renderer);
const scenes = buildScenes(scene, world);
initOverlay();

/* ── post pipeline ── */
const RTW = Math.round(W * 1.25), RTH = Math.round(H * 1.25);
const rt = new THREE.WebGLRenderTarget(RTW, RTH, {
  type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
});
rt.depthTexture = new THREE.DepthTexture(RTW, RTH);
rt.depthTexture.type = THREE.UnsignedIntType;

const quadScene = new THREE.Scene();
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadMat = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: {
    tDiffuse: { value: rt.texture },
    tDepth: { value: rt.depthTexture },
    uNear: { value: camera.near },
    uFar: { value: camera.far },
    uFocus: { value: 100 },
    uAperture: { value: 0.4 },
    uExposure: { value: 1.0 },
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(RTW, RTH) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDiffuse, tDepth;
    uniform float uNear, uFar, uFocus, uAperture, uExposure, uTime;
    uniform vec2 uRes;

    float viewDist(vec2 uv){
      float d = texture2D(tDepth, uv).x;
      float z = (uNear * uFar) / ((uFar - uNear) * d - uFar);
      return -z;
    }
    float coc(vec2 uv){
      float z = viewDist(uv);
      return clamp(abs(z - uFocus) / max(z, 0.1) * uAperture, 0.0, 1.0);
    }
    vec3 acesFit(vec3 v){
      vec3 a = v * (v + 0.0245786) - 0.000090537;
      vec3 b = v * (0.983729 * v + 0.4329510) + 0.2380810;
      return a / b;
    }
    vec3 acesFilm(vec3 c){
      const mat3 IN = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777);
      const mat3 OUT = mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602);
      c = IN * c;
      c = acesFit(c);
      return clamp(OUT * c, 0.0, 1.0);
    }
    float hash(vec2 p){
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    void main(){
      vec2 uv = vUv;
      vec3 base = texture2D(tDiffuse, uv).rgb;
      float c0 = coc(uv);

      vec3 acc = base;
      float wsum = 1.0;
      float rad = c0 * c0 * 15.0;
      for (int i = 0; i < 12; i++) {
        float fi = float(i);
        float ang = fi * 2.39996323 + 0.7;
        float rr = sqrt((fi + 0.5) / 12.0) * rad;
        vec2 off = vec2(cos(ang), sin(ang)) * rr / uRes;
        vec3 s = texture2D(tDiffuse, uv + off).rgb;
        float sc = coc(uv + off);
        float w = 0.4 + sc;
        acc += s * w;
        wsum += w;
      }
      vec3 col = acc / wsum;

      vec2 d = uv - 0.5;
      float ca = 0.00055 * dot(d, d) * 3.2;
      col.r = texture2D(tDiffuse, uv + d * ca).r;
      col.b = texture2D(tDiffuse, uv - d * ca).b;

      col *= 1.0 - 0.20 * pow(length(d * vec2(0.8, 1.0)) * 1.2, 2.2);

      col = acesFilm(col * uExposure);
      float g = hash(uv * uRes + fract(uTime) * vec2(37.7, 17.3)) - 0.5;
      col += g * 0.02;

      gl_FragColor = vec4(max(col, 0.0), 1.0);
      #include <colorspace_fragment>
    }`,
});
quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat));

/* ── timeline ── */
const KEYS = [
  { t: 0, p: [250, 155, -505], l: [-35, 12, 55], fov: 36, dof: [610, 0.10] },
  { t: 4, p: [186, 100, -368], l: [-32, 12, 52], fov: 35, dof: [430, 0.13] },
  { t: 10, p: [96, 46, -170], l: [-26, 10, 44], fov: 33, dof: [230, 0.18] },
  { t: 16, p: [34, 22, -70], l: [-25, 10, 40], fov: 34, dof: [95, 0.45] },
  { t: 22.97, p: [-4, 9, -15], l: [-34, 9.5, 33], fov: 35, dof: [45, 0.70] },
  // ── interior hall ──
  { t: 23.0, p: [1.6, 2.7, 21], l: [-3.6, 2.0, 4], fov: 36, dof: [22, 0.55] },
  { t: 26, p: [1.0, 2.25, 14.5], l: [-4.6, 1.7, -3], fov: 35, dof: [18, 0.6] },
  { t: 30, p: [-2.6, 1.6, 7.4], l: [-5.6, 1.05, 5.2], fov: 34, dof: [6, 0.8] },
  { t: 32.5, p: [-4.55, 1.55, 4.95], l: [-6.2, 0.92, 3.95], fov: 35, dof: [1.4, 0.95] },
  { t: 37.5, p: [-4.8, 1.5, 4.7], l: [-6.3, 0.93, 3.9], fov: 34, dof: [1.15, 0.95] },
  { t: 37.8, p: [-4.8, 1.5, 4.7], l: [-6.3, 0.93, 3.9], fov: 34, dof: [1.15, 0.95] },
  // ── geometry ──
  { t: 37.83, p: [4.5, 3.5, 9.4], l: [0, 2.3, 0], fov: 33, dof: [10.4, 0.5] },
  { t: 43.9, p: [3.2, 3.1, 8.6], l: [0, 2.3, 0], fov: 33, dof: [9.7, 0.55] },
  { t: 44.58, p: [3.2, 3.1, 8.6], l: [0, 2.3, 0], fov: 33, dof: [9.7, 0.55] },
  // ── globe ──
  { t: 44.61, p: [7.1, 3.3, 8.7], l: [0, 1.9, 0], fov: 30, dof: [11.6, 0.45] },
  { t: 49.9, p: [5.6, 2.9, 8.9], l: [0, 1.85, 0], fov: 30, dof: [11.2, 0.45] },
  { t: 50.17, p: [5.6, 2.9, 8.9], l: [0, 1.85, 0], fov: 30, dof: [11.2, 0.45] },
  // ── still life ──
  { t: 50.2, p: [2.75, 2.15, 4.4], l: [-0.1, 1.18, 0.1], fov: 33, dof: [3.6, 0.65] },
  { t: 54.8, p: [3.2, 1.95, 3.7], l: [0.05, 1.12, 0.05], fov: 33, dof: [3.4, 0.65] },
  { t: 54.97, p: [3.2, 1.95, 3.7], l: [0.05, 1.12, 0.05], fov: 33, dof: [3.4, 0.65] },
  // ── hall pull-back ──
  { t: 55.0, p: [0, 2.0, -8], l: [0, 2.6, -30], fov: 36, dof: [24, 0.5] },
  { t: 58.5, p: [0, 3.5, 8], l: [0, 2.8, -26], fov: 36, dof: [26, 0.5] },
  { t: 58.63, p: [0, 3.5, 8], l: [0, 2.8, -26], fov: 36, dof: [26, 0.5] },
  // ── memory ──
  { t: 58.66, p: [0, 3.1, 15], l: [0, 3.0, -6], fov: 36, dof: [14, 0.6] },
  { t: 71.8, p: [0, 2.9, 19], l: [0, 3.1, -6], fov: 36, dof: [15, 0.6] },
  { t: 71.97, p: [0, 2.9, 19], l: [0, 3.1, -6], fov: 36, dof: [15, 0.6] },
  // ── scroll hall ──
  { t: 72.0, p: [-5.5, 5.2, 8.2], l: [2.0, 7.4, -8], fov: 34, dof: [16.4, 0.5] },
  { t: 77.5, p: [-2.0, 6.0, 13.2], l: [1.2, 6.8, -8], fov: 34, dof: [21, 0.5] },
  { t: 77.63, p: [0, 4.2, 10], l: [0, 4.6, -8], fov: 34, dof: [22, 0.5] },
  // ── modern ──
  { t: 77.66, p: [0, 26, -200], l: [0, 20, 30], fov: 33, dof: [230, 0.2] },
  { t: 84.9, p: [14, 22, -186], l: [0, 19, 30], fov: 33, dof: [220, 0.2] },
  { t: 84.97, p: [14, 22, -186], l: [0, 19, 30], fov: 33, dof: [220, 0.2] },
  // ── credits ──
  { t: 85.0, p: [0, 4.4, 9], l: [0, 3.4, 0], fov: 35, dof: [9, 0.4] },
  { t: 90, p: [0, 4.3, 8.6], l: [0, 3.4, 0], fov: 35, dof: [9, 0.4] },
];

function typeAt(t) {
  if (t < 10) return 'aerial';
  if (t < 23) return 'arrival';
  if (t < 38) return 'interior';
  if (t < 55) return 'scholars';
  if (t < 72) return 'decline';
  if (t < 85) return 'lost';
  return 'credits';
}

const EXPOSURE = {
  aerial: 0.95, arrival: 0.95, interior: 1.0,
  scholars: 1.0, decline: 0.98, lost: 1.0, credits: 1.0,
};

const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
function camAt(t) {
  let a = KEYS[0], b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (t >= KEYS[i].t && t <= KEYS[i + 1].t) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  }
  if (t <= KEYS[0].t) { a = b = KEYS[0]; }
  if (t >= b.t) { a = b; }
  let f = a === b ? 0 : (t - a.t) / (b.t - a.t);
  f = a.cut ? 0 : f * f * (3 - 2 * f);
  tmpA.fromArray(a.p).lerp(tmpB.fromArray(b.p), f);
  const l = new THREE.Vector3().fromArray(a.l).lerp(new THREE.Vector3().fromArray(b.l), f);
  const fov = a.fov + (b.fov - a.fov) * f;
  const focus = a.dof[0] + (b.dof[0] - a.dof[0]) * f;
  const ap = a.dof[1] + (b.dof[1] - a.dof[1]) * f;
  return { p: tmpA.clone(), l, fov, focus, ap };
}

function update(t) {
  const type = typeAt(t);
  world.update(t, type);
  scenes.update(t);
  const c = camAt(t);
  camera.position.copy(c.p);
  camera.lookAt(c.l);
  camera.fov = c.fov;
  camera.updateProjectionMatrix();
  renderer.toneMappingExposure = EXPOSURE[type];
  quadMat.uniforms.uExposure.value = EXPOSURE[type];
  quadMat.uniforms.uFocus.value = c.focus;
  quadMat.uniforms.uAperture.value = c.ap;
  quadMat.uniforms.uTime.value = t;
  updateOverlay(t);
}

function renderFrame() {
  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(quadScene, quadCam);
}

function nextFrame() {
  return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}

window.renderAt = async (t, exposure) => {
  update(t);
  if (exposure !== undefined) {
    renderer.toneMappingExposure = exposure;
    quadMat.uniforms.uExposure.value = exposure;
  }
  renderFrame();
  await nextFrame();
  return true;
};

window.FPS = FPS;
window.DURATION = DUR;
window.__dbg = { THREE, camera, scene };

update(0);
renderFrame();
window.__ready = true;

if (new URLSearchParams(location.search).has('play')) {
  const t0 = performance.now();
  const tick = () => {
    const t = ((performance.now() - t0) / 1000) % DUR;
    update(t);
    renderFrame();
    requestAnimationFrame(tick);
  };
  tick();
}
