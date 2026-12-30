import * as THREE from 'three';
import {
  rng, fbm, smooth, clamp, texFromCanvas,
  makeSandTexture, makeStoneTexture, makeMarbleTexture, makeWaterNormal,
  glowTexture, makePalm, makeColumnGeoms,
} from './lib.js';

const seaZ = (x) => -26 + 14 * Math.sin(x * 0.006) + 6 * Math.sin(x * 0.021 + 1.3);

export function buildWorld(scene, renderer) {
  const groups = { city: new THREE.Group(), interior: new THREE.Group() };
  scene.add(groups.city, groups.interior);
  groups.interior.visible = false;

  /* ── atmosphere ── */
  scene.fog = new THREE.FogExp2(new THREE.Color(0.93, 0.66, 0.46), 0.00072);

  const sunDir = new THREE.Vector3(560, 195, -250).normalize();

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uSun: { value: sunDir.clone() },
      uHorizon: { value: new THREE.Color(1.32, 0.55, 0.22) },
      uZenith: { value: new THREE.Color(0.07, 0.16, 0.36) },
      uHaze: { value: new THREE.Color(0.98, 0.64, 0.37) },
      uSunCol: { value: new THREE.Color(1.4, 1.0, 0.62) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main(){
        vDir = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 uSun,uHorizon,uZenith,uHaze,uSunCol;
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        float az = atan(d.z, d.x);
        float sunAz = atan(uSun.z, uSun.x);
        float dAz = abs(atan(sin(az - sunAz), cos(az - sunAz)));
        float warm = smoothstep(2.4, 0.0, dAz);
        vec3 horiz = mix(vec3(0.50, 0.38, 0.38), uHorizon, 0.30 + 0.70 * warm);
        vec3 col = mix(horiz, uZenith, pow(h, 0.5));
        float s = max(dot(d, uSun), 0.0);
        col += uSunCol * (pow(s, 6.0) * 0.20 + pow(s, 60.0) * 0.60);
        col += uSunCol * smoothstep(0.9994, 0.9998, s) * 3.0;
        // violet-pink belt above the sunrise band
        col = mix(col, vec3(0.52, 0.38, 0.50), smoothstep(0.10, 0.34, d.y) * (1.0 - smoothstep(0.42, 0.62, d.y)) * 0.22);
        // soft sunrise cloud strata
        float bandA = smoothstep(0.02, 0.09, d.y) * (1.0 - smoothstep(0.10, 0.17, d.y));
        float bandB = smoothstep(0.14, 0.22, d.y) * (1.0 - smoothstep(0.24, 0.34, d.y));
        float wisp = 0.55 + 0.45 * sin(az * 5.0 + 1.7) * sin(az * 11.0 + 0.4);
        col = mix(col, vec3(1.28, 0.80, 0.56), bandA * wisp * 0.28 * (0.45 + 0.55 * warm));
        col = mix(col, vec3(1.12, 0.76, 0.58), bandB * (0.5 + 0.5 * sin(az * 3.0 + 2.2)) * 0.16);
        float below = smoothstep(0.015, -0.08, d.y);
        col = mix(col, mix(vec3(0.44, 0.42, 0.48), uHaze, 0.24 + 0.76 * warm), below);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3400, 40, 20), skyMat);
  scene.add(sky);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texFromCanvas(glowTexture(), { wrap: THREE.ClampToEdgeWrapping }),
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85, fog: false,
  }));
  glow.scale.setScalar(1500);
  glow.position.copy(sunDir).multiplyScalar(2900);
  scene.add(glow);

  const sun = new THREE.DirectionalLight(0xffd0a0, 3.2);
  sun.position.copy(sunDir).multiplyScalar(900);
  sun.target.position.set(-20, 0, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 200, far: 1700 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 1.2;
  scene.add(sun, sun.target);

  scene.add(new THREE.HemisphereLight(0xb8d2e8, 0x7d6448, 0.55));

  // sky-derived environment: fills shadows, gives the sea a real reflection
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), skyMat));
  scene.environment = pmrem.fromScene(envScene, 0.0, 0.1, 100).texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();

  /* ── sea ── */
  const waterNorm = new THREE.CanvasTexture(makeWaterNormal());
  waterNorm.wrapS = waterNorm.wrapT = THREE.RepeatWrapping;
  waterNorm.repeat.set(160, 160);
  waterNorm.anisotropy = 16;
  waterNorm.colorSpace = THREE.NoColorSpace;
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x1d4f60, roughness: 0.12, metalness: 0.0, envMapIntensity: 2.2,
    normalMap: waterNorm, normalScale: new THREE.Vector2(0.35, 0.35),
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), seaMat);
  sea.rotation.x = -Math.PI / 2;
  groups.city.add(sea);

  /* ── land ── */
  const sandTex = new THREE.CanvasTexture(makeSandTexture());
  sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping;
  sandTex.repeat.set(46, 46);
  sandTex.colorSpace = THREE.SRGBColorSpace;
  sandTex.anisotropy = 8;

  const groundGeo = buildGroundGeometry(seaZ);
  const groundMat = new THREE.MeshStandardMaterial({
    map: sandTex, vertexColors: true, roughness: 0.96, metalness: 0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  groups.city.add(ground);

  // stone quay along the harbour shoreline
  const quayMat = new THREE.MeshStandardMaterial({ color: 0xcbb48c, roughness: 0.92 });
  for (let x = -176; x <= 156; x += 11) {
    const zA = seaZ(x), zB = seaZ(x + 11);
    const len = Math.hypot(11, zB - zA) + 0.5;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 2.6, 3.2), quayMat);
    m.position.set(x + 5.5, 0.9, (zA + zB) / 2 - 1.2);
    m.rotation.y = -Math.atan2(zB - zA, 11);
    m.castShadow = m.receiveShadow = true;
    groups.city.add(m);
  }

  /* ── city blocks ── */
  const wallTex = new THREE.CanvasTexture(makeStoneTexture(11));
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.colorSpace = THREE.SRGBColorSpace;
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.93, metalness: 0, color: 0xffffff });
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);

  const cityRng = rng(42);
  const palette = [0xd8bd93, 0xc9ab80, 0xe2cca6, 0xbe9f76, 0xd2b68e, 0xe9dfc7, 0xc4a87e];
  const blocks = [];
  const avenueZ = 54;
  const skipCell = (cx, cz) =>
    Math.abs(cz - avenueZ) < 14 ||
    (cx > -104 && cx < 28 && cz > 4 && cz < 84) ||
    (cx > 103 && cx < 217 && cz > 163 && cz < 267) ||
    Math.hypot(cx + 30, cz + 122) < 72 ||
    cz < seaZ(cx) + 12;

  for (let gx = -336; gx <= 336; gx += 30) {
    for (let gz = Math.ceil((seaZ(gx) + 12) / 30) * 30; gz <= 336; gz += 30) {
      if (skipCell(gx + 15, gz + 15)) continue;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          if (cityRng() < 0.16) continue;
          const w = 10 + cityRng() * 2.4, d = 10 + cityRng() * 2.4;
          let h = 3.2 + cityRng() * 4.4;
          if (cityRng() > 0.94) h += 6;
          blocks.push({
            p: [gx + 3 + c * 12 + w / 2, h / 2, gz + 3 + r * 12 + d / 2],
            s: [w, h, d], ry: (cityRng() - 0.5) * 0.015,
            c: palette[cityRng() * palette.length | 0],
          });
        }
      }
    }
  }
  // landmark platforms / temples breaking the fabric
  const landmarks = [[-210, 120], [-168, 186], [56, 148], [118, 96], [176, 238], [238, 150],
    [-268, 66], [84, 244], [22, 206], [-64, 142], [-232, 262], [148, 300]];
  for (const [lx, lz] of landmarks) {
    const w = 26 + cityRng() * 10, d = 18 + cityRng() * 8;
    blocks.push({ p: [lx, 2, lz], s: [w, 4, d], ry: 0, c: 0xe8dcc0 });
    blocks.push({ p: [lx, 4 + 5, lz + 2], s: [w * 0.55, 10, d * 0.5], ry: 0, c: 0xefe4ca });
  }
  // outer ring
  for (let i = 0; i < 380; i++) {
    const a = cityRng() * Math.PI * 2;
    const rad = 350 + cityRng() * 300;
    const x = Math.cos(a) * rad, z = 70 + Math.sin(a) * rad * 0.9;
    if (z < seaZ(x) + 34) continue;
    const w = 14 + cityRng() * 16, d = 14 + cityRng() * 16, h = 3 + cityRng() * 6;
    blocks.push({ p: [x, h / 2, z], s: [w, h, d], ry: cityRng() * 0.5, c: palette[cityRng() * palette.length | 0] });
  }
  const inst = new THREE.InstancedMesh(boxGeo, wallMat, blocks.length);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  blocks.forEach((b, i) => {
    dummy.position.set(...b.p);
    dummy.scale.set(...b.s);
    dummy.rotation.set(0, b.ry, 0);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(i, col.setHex(b.c));
  });
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = inst.receiveShadow = true;
  groups.city.add(inst);

  /* ── Canopic Way ── */
  const paveMat = new THREE.MeshStandardMaterial({ color: 0xc9b48d, roughness: 0.9 });
  const avenue = new THREE.Mesh(new THREE.BoxGeometry(620, 0.3, 16), paveMat);
  avenue.position.set(0, 0.5, avenueZ);
  avenue.receiveShadow = true;
  groups.city.add(avenue);

  const colGeoms = makeColumnGeoms(8);
  const marbleTex = new THREE.CanvasTexture(makeMarbleTexture());
  marbleTex.wrapS = marbleTex.wrapT = THREE.RepeatWrapping;
  marbleTex.colorSpace = THREE.SRGBColorSpace;
  const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xf5e9d2, roughness: 0.6 });
  addColumns(groups.city, marbleMat, colGeoms, (() => {
    const list = [];
    for (let x = -290; x <= 290; x += 9.2) for (const dz of [-6.4, 6.4]) list.push([x, 0.55, avenueZ + dz]);
    return list;
  })());

  // palms
  for (let i = 0; i < 18; i++) {
    const x = -270 + i * 31;
    const p = makePalm(100 + i, 6.8 + (i % 3) * 0.5);
    p.position.set(x + 6, 0.4, avenueZ + (i % 2 ? 10.5 : -10.5));
    groups.city.add(p);
  }

  /* ── Mouseion complex ── */
  buildComplex(groups.city, marbleMat, wallMat, colGeoms);

  /* ── Pharos & harbour ── */
  buildHarbour(groups.city, wallTex, marbleMat, colGeoms, glowTexture);

  /* ── Serapeum hill ── */
  buildSerapeum(groups.city, marbleMat, colGeoms);

  /* ── shipping in the harbour ── */
  buildShips(groups.city);

  /* ── scholars & scroll crates in the courtyard ── */
  buildActivity(groups.city);

  /* ── animation ── */
  let lastType = '';
  function setType(type) {
    if (type === lastType) return;
    lastType = type;
    const outdoor = type === 'aerial' || type === 'arrival';
    groups.city.visible = outdoor;
    groups.interior.visible = !outdoor;
  }

  function update(t, type) {
    setType(type);
    waterNorm.offset.set(t * 0.0045, t * 0.0026);
    sky.position.copy(glow.position).multiplyScalar(0.5);
  }

  return { update, setType, groups, sunDir, sky, glow };
}

/* ─────────────────────────────── helpers ─────────────────────────────── */

function buildGroundGeometry(seaz) {
  const nx = 150, nz = 120;
  const x0 = -420, x1 = 420, z0 = -80, z1 = 420;
  const pos = [], uv = [], colors = [], idx = [];
  const c = new THREE.Color();
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = x0 + (x1 - x0) * (i / nx);
      const z = z0 + (z1 - z0) * (j / nz);
      const d = z - seaz(x);
      let y;
      if (d < 0) y = -3.4 + d * 0.04;
      else y = 0.25 + smooth(0, 26, d) * 0.55 + fbm(x * 0.012, z * 0.012, 3, 2, 0.5, 3) * 0.55 * smooth(0, 18, d);
      pos.push(x, y, z);
      uv.push(x / 18, z / 18);
      const beach = 1 - smooth(4, 44, d);
      c.setRGB(0.86 + beach * 0.13, 0.78 + beach * 0.15, 0.62 + beach * 0.14);
      colors.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, dd = cc + 1;
      idx.push(a, cc, b, b, cc, dd);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function addColumns(parent, mat, geoms, list) {
  const { shaft, base, cap } = geoms;
  const n = list.length;
  for (const [geo, dy] of [[base, 0], [shaft, 0], [cap, 0]]) {
    const m = new THREE.InstancedMesh(geo, mat, n);
    const d = new THREE.Object3D();
    list.forEach((p, i) => {
      d.position.set(p[0], p[1], p[2]);
      d.rotation.set(0, 0, 0);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    });
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
  }
}

function addBox(parent, mat, w, h, d, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

function buildComplex(parent, marble, wallMat, colGeoms) {
  const CX = -38, CZ = 36;
  // terrace
  addBox(parent, marble, 88, 2.6, 66, CX, 1.3, CZ);
  // steps to north
  for (let i = 0; i < 5; i++) {
    addBox(parent, marble, 30 - i * 2, 0.5, 1.6, CX, 0.25 + i * 0.5, CZ - 34 - (5 - i) * 1.4);
  }
  // courtyard colonnade
  const cols = [];
  const W2 = 38, D2 = 30;
  for (let x = -W2; x <= W2; x += 6.4) { cols.push([CX + x, 2.6, CZ - D2]); cols.push([CX + x, 2.6, CZ + D2]); }
  for (let z = -D2 + 6.4; z < D2; z += 6.4) { cols.push([CX - W2, 2.6, CZ + z]); cols.push([CX + W2, 2.6, CZ + z]); }
  addColumns(parent, marble, colGeoms, cols);
  // main hall (south side)
  const hallZ = CZ + D2 + 12;
  addBox(parent, wallMat, 44, 16, 22, CX, 2.6 + 8, hallZ);
  // portico + engaged colonnade on the facade
  const pc = [];
  for (let x = -18; x <= 18; x += 6) pc.push([CX + x, 2.6, hallZ - 13.6]);
  addColumns(parent, marble, colGeoms, pc);
  addBox(parent, marble, 44, 1.1, 4, CX, 2.6 + 8.6, hallZ - 13.4);
  const ec = [];
  for (let x = -18; x <= 18; x += 4.5) ec.push([CX + x, 2.6, hallZ - 11.4]);
  addColumns(parent, marble, colGeoms, ec);
  addBox(parent, marble, 45, 1.3, 2.0, CX, 2.6 + 8.5, hallZ - 11.2);
  // gable roof + pediment (facing north, toward the harbour)
  const shape = new THREE.Shape();
  shape.moveTo(-23, 0); shape.lineTo(23, 0); shape.lineTo(0, 5.4); shape.closePath();
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 22.6, bevelEnabled: false }), marble);
  roof.position.set(CX, 2.6 + 16, hallZ - 11.3);
  roof.castShadow = roof.receiveShadow = true;
  parent.add(roof);
  const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: false }), marble);
  ped.rotation.y = Math.PI;
  ped.position.set(CX, 2.6 + 16, hallZ - 11.25);
  ped.castShadow = true;
  parent.add(ped);
  // recessed tympanum, frieze, cornice
  const dark = marble.clone();
  dark.color.setHex(0xd6c6a8);
  const tShape = new THREE.Shape();
  tShape.moveTo(-18, 0); tShape.lineTo(18, 0); tShape.lineTo(0, 4.2); tShape.closePath();
  const tym = new THREE.Mesh(new THREE.ExtrudeGeometry(tShape, { depth: 0.3, bevelEnabled: false }), dark);
  tym.position.set(CX, 2.6 + 17.1, hallZ - 11.12);
  parent.add(tym);
  addBox(parent, dark, 44.5, 1.15, 0.35, CX, 2.6 + 15.3, hallZ - 10.95);
  // door
  addBox(parent, new THREE.MeshStandardMaterial({ color: 0x4a3320, roughness: 0.7, metalness: 0.5 }), 5, 8, 0.4, CX, 2.6 + 4, hallZ - 11.1);
  // courtyard fountain basin
  addBox(parent, marble, 8, 0.9, 8, CX, 2.9, CZ - 6);
  // palms in court
  for (const [dx, dz] of [[-30, -22], [30, -22], [-30, 22], [30, 22]]) {
    const p = makePalm(300 + dx + dz, 6.2);
    p.position.set(CX + dx, 2.6, CZ + dz);
    parent.add(p);
  }
}

function buildHarbour(parent, wallTex, marble, colGeoms) {
  // moles
  const moles = [
    [[-165, seaZ(-165) - 4], [-95, -92], [-34, -104]],
    [[130, seaZ(130) - 4], [70, -86], [4, -100]],
  ];
  const moleMat = new THREE.MeshStandardMaterial({ color: 0xb09a76, roughness: 0.96 });
  for (const [p0, p1, p2] of moles) {
    const N = 26;
    for (let i = 0; i < N; i++) {
      const f0 = i / N, f1 = (i + 1) / N;
      const a = bez(p0, p1, p2, f0), b = bez(p0, p1, p2, f1);
      const cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.6;
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 2.4, 9), moleMat);
      m.position.set(cx, 0.7, cz);
      m.rotation.y = -ang;
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
    }
  }

  // Pharos island: displaced rock islet
  const rockGeo = new THREE.CylinderGeometry(26, 42, 14, 28, 5);
  {
    const pos = rockGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const ang = Math.atan2(z, x);
      const n = fbm(Math.cos(ang) * 2 + 5, Math.sin(ang) * 2 + 9, 3, 2, 0.5, 12);
      const k = 1 + (n - 0.5) * 0.22;
      pos.setX(i, x * k);
      pos.setZ(i, z * k);
      if (y < 0) pos.setY(i, y + (n - 0.5) * 1.2);
    }
    rockGeo.computeVertexNormals();
  }
  const island = new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({ color: 0x77654e, roughness: 1 }));
  island.position.set(-30, 1.6, -122);
  island.castShadow = island.receiveShadow = true;
  parent.add(island);

  // Pharos tower: three stages, cornices, lantern
  const PX = -30, PZ = -122, base = 4.2;
  const lime = new THREE.MeshStandardMaterial({ map: wallTex, color: 0xe6d3ae, roughness: 0.9 });
  addBox(parent, lime, 30, 34, 30, PX, base + 17, PZ);
  addBox(parent, marble, 33, 1.6, 33, PX, base + 34.8, PZ);
  addBox(parent, lime, 21, 24, 21, PX, base + 35.6 + 12, PZ);
  addBox(parent, marble, 24, 1.4, 24, PX, base + 60.4, PZ);
  addBox(parent, lime, 13, 14, 13, PX, base + 61.1 + 7, PZ);
  addBox(parent, marble, 15.6, 1.2, 15.6, PX, base + 75.8, PZ);
  for (const [dx, dz] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) {
    addBox(parent, lime, 3, 6, 3, PX + dx, base + 37, PZ + dz);
  }
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.4, 6, 12), lime);
  lantern.position.set(PX, base + 79.4, PZ);
  lantern.castShadow = true;
  parent.add(lantern);
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texFromCanvas(glowTexture('rgba(255,214,150,1)', 'rgba(255,170,90,0.5)'), { wrap: THREE.ClampToEdgeWrapping }),
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5, fog: false,
  }));
  flame.scale.setScalar(24);
  flame.position.set(PX, base + 84, PZ);
  parent.add(flame);
  addBox(parent, marble, 7, 2, 7, PX, base + 83.4, PZ);
  const statue = new THREE.Mesh(new THREE.ConeGeometry(1.5, 6, 8), new THREE.MeshStandardMaterial({ color: 0x8d6f45, metalness: 0.7, roughness: 0.4 }));
  statue.position.set(PX, base + 88, PZ);
  statue.castShadow = true;
  parent.add(statue);
}

function buildSerapeum(parent, marble, colGeoms) {
  const SX = 158, SZ = 212;
  // hill
  const hill = new THREE.Mesh(new THREE.CylinderGeometry(62, 86, 10, 28), new THREE.MeshStandardMaterial({ color: 0xbda883, roughness: 1 }));
  hill.position.set(SX, 4, SZ);
  hill.receiveShadow = true;
  parent.add(hill);
  addBox(parent, marble, 52, 3, 40, SX, 10.5, SZ);
  const cols = [];
  for (let x = -20; x <= 20; x += 5.6) cols.push([SX + x, 12, SZ - 14]);
  addColumns(parent, marble, colGeoms, cols);
  addBox(parent, marble, 44, 14, 20, SX, 12 + 7, SZ + 4);
  const shape = new THREE.Shape();
  shape.moveTo(-23, 0); shape.lineTo(23, 0); shape.lineTo(0, 5.2); shape.closePath();
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 21, bevelEnabled: false }), marble);
  roof.position.set(SX, 12 + 14, SZ - 6.4);
  roof.castShadow = true;
  parent.add(roof);
  const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.8, bevelEnabled: false }), marble);
  ped.rotation.y = Math.PI;
  ped.position.set(SX, 12 + 14, SZ - 6.4);
  ped.castShadow = true;
  parent.add(ped);
  // stairs
  for (let i = 0; i < 6; i++) addBox(parent, marble, 16 - i, 0.6, 1.4, SX, 9.3 - i * 1.1, SZ - 20 - i * 1.3);
}

function buildActivity(parent) {
  const CX = -38, CZ = 36;
  const robeCols = [0xe7ddc6, 0xdccfb4, 0x2f2b25, 0x8a6a45, 0xcfc2a6, 0x5c5042];
  const skin = new THREE.MeshStandardMaterial({ color: 0x9c6f4e, roughness: 0.85 });
  const r = rng(77);
  const spot = [
    [-34, -18], [-18, -22], [2, -16], [-38, 2], [-10, 6], [16, 10],
    [-28, 22], [-4, 24], [12, -2], [-40, -8], [20, -8], [-22, 14],
  ];
  for (const [x, z] of spot) {
    const g = new THREE.Group();
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.36, 1.2, 8),
      new THREE.MeshStandardMaterial({ color: robeCols[r() * robeCols.length | 0], roughness: 0.95 }));
    robe.position.y = 0.6;
    robe.castShadow = true;
    g.add(robe);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), skin);
    head.position.y = 1.34;
    head.castShadow = true;
    g.add(head);
    g.position.set(CX + x, 2.6, CZ + z);
    g.rotation.y = r() * Math.PI * 2;
    parent.add(g);
  }
  // scroll crates and amphorae at the steps
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x7a5c3c, roughness: 0.95 });
  const amphoraMat = new THREE.MeshStandardMaterial({ color: 0x8d5a3a, roughness: 0.8 });
  for (const [x, z, ry] of [[-22, -24, 0.3], [-14, -20, -0.2], [-8, -25, 0.8], [-30, -21, 0.1], [-2, -19, -0.5]]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.1), crateMat);
    c.position.set(CX + x, 3.15, CZ + z);
    c.rotation.y = ry;
    c.castShadow = c.receiveShadow = true;
    parent.add(c);
  }
  const amp = new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0), new THREE.Vector2(0.3, 0.05), new THREE.Vector2(0.36, 0.3),
    new THREE.Vector2(0.26, 0.62), new THREE.Vector2(0.12, 0.78), new THREE.Vector2(0.14, 0.9),
  ], 10);
  for (let i = 0; i < 6; i++) {
    const a = new THREE.Mesh(amp, amphoraMat);
    a.position.set(CX - 34 + (i % 3) * 0.9, 2.6, CZ + 12 + Math.floor(i / 3) * 0.9);
    a.rotation.y = r() * Math.PI;
    a.castShadow = true;
    parent.add(a);
  }
}

function buildShips(parent) {
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x5b4330, roughness: 0.9 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x8a6c4c, roughness: 0.95 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xefe3ca, roughness: 0.85, side: THREE.DoubleSide });
  const sailGeo = new THREE.PlaneGeometry(6.4, 5.2, 8, 4);
  {
    const p = sailGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      p.setZ(i, Math.cos((x / 3.2) * 1.1) * 0.55 - 0.55);
    }
    sailGeo.computeVertexNormals();
  }
  const spots = [
    [-96, -46, 0.3, 1], [-72, -50, -0.15, 1], [42, -44, 0.2, 1], [70, -52, -0.4, 1],
    [-18, -78, 2.4, 0], [30, -84, -2.2, 0], [132, -152, 0.6, 1], [-132, -158, 2.8, 1],
  ];
  for (const [x, z, ry, sail] of spots) {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), hullMat);
    hull.scale.set(8.5, 1.15, 2.2);
    hull.position.y = 0.2;
    hull.castShadow = true;
    g.add(hull);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(12, 0.5, 3.2), deckMat);
    deck.position.y = 0.95;
    deck.castShadow = deck.receiveShadow = true;
    g.add(deck);
    if (sail) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 11, 6), hullMat);
      mast.position.y = 6.2;
      mast.castShadow = true;
      g.add(mast);
      const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 7.4, 6), hullMat);
      yard.rotation.z = Math.PI / 2;
      yard.position.y = 8.6;
      g.add(yard);
      const s = new THREE.Mesh(sailGeo, sailMat);
      s.position.set(0, 6.1, 0.15);
      s.castShadow = true;
      g.add(s);
    }
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    parent.add(g);
  }
}

function bez(p0, p1, p2, t) {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
  ];
}
