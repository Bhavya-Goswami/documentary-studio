import * as THREE from 'three';
import {
  makeSandTexture, makeStoneTexture, makeMarbleTexture, makePalm, texFromCanvas, rng, clamp, glowTexture,
} from './lib.js';
import {
  makeMaterials, parchmentDiagram, parchmentBlank, parchmentText, backdropTexture, labelPlateTexture,
  makeSky, makeParticles, glowSprite, flameSprite, woodMaps,
} from './materials.js';
import { buildMechanism } from './mechanism.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function box(parent, mat, w, h, d, x, y, z, rot = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (rot.rx) m.rotation.x = rot.rx;
  if (rot.ry) m.rotation.y = rot.ry;
  if (rot.rz) m.rotation.z = rot.rz;
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
function cyl(parent, mat, rt, rb, h, x, y, z, seg = 18, rot = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  if (rot.rx) m.rotation.x = rot.rx;
  if (rot.ry) m.rotation.y = rot.ry;
  if (rot.rz) m.rotation.z = rot.rz;
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
function plane(parent, mat, w, h, x, y, z, rot = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  if (rot.rx) m.rotation.x = rot.rx;
  if (rot.ry) m.rotation.y = rot.ry;
  if (rot.rz) m.rotation.z = rot.rz;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/* ══════════════════════════════════════════════════════════
   TEMPLE
   ══════════════════════════════════════════════════════════ */

export function buildTemple(M) {
  const g = new THREE.Group();
  const sandTex = texFromCanvas(makeSandTexture(7), { repeat: [14, 14] });
  const sand = new THREE.MeshStandardMaterial({ map: sandTex, color: 0xc9ac84, roughness: 0.96 });
  const stoneTex = texFromCanvas(makeStoneTexture(11, [214, 198, 168]), { repeat: [3, 1.2] });
  const stone = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xd8c8a8, roughness: 0.78 });
  const stoneDark = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x8a7558, roughness: 0.86 });
  const marbleTex = texFromCanvas(makeMarbleTexture(21), { repeat: [2, 2] });
  const marble = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xf0e7d3, roughness: 0.34 });

  /* ground */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220, 1, 1), sand);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  g.add(ground);
  for (let i = 0; i < 40; i++) {
    const r = rng(100 + i);
    const s = 1 + r() * 5;
    const dune = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 8), sand);
    dune.scale.set(1 + r(), 0.08 + r() * 0.08, 0.7 + r() * 0.8);
    dune.position.set((r() - 0.5) * 150, -0.05, (r() - 0.5) * 150 - 20);
    dune.receiveShadow = true;
    g.add(dune);
  }

  /* platform + steps */
  const plat = box(g, stone, 14, 0.9, 8, 0, 0.45, -7.2);
  box(g, stone, 14.8, 0.18, 8.8, 0, 0.09, -7.2);
  for (let i = 0; i < 3; i++) {
    box(g, stoneDark, 14, 0.3 * (i + 1), 0.78, 0, 0.15 * (i + 1), -1.3 - i * 0.72);
  }
  // paving joints on platform top
  for (let i = 0; i < 5; i++) {
    const j = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 7.9), stoneDark);
    j.position.set(-5 + i * 2.5, 0.906, -7.2); g.add(j);
  }

  /* columns */
  const colGeo = [];
  const colXs = [-4.2, -2.52, -0.84, 0.84, 2.52, 4.2];
  const makeCol = (x, z, h = 5.4) => {
    const grp = new THREE.Group(); grp.position.set(x, 0.9, z);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.33, h, 18), marble);
    shaft.position.y = h / 2; shaft.castShadow = true; shaft.receiveShadow = true; grp.add(shaft);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.18, 0.82), stoneDark);
    base.position.y = 0.09; base.castShadow = true; grp.add(base);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, 0.8), stoneDark);
    cap.position.y = h - 0.1; cap.castShadow = true; grp.add(cap);
    const ab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.9), marble);
    ab.position.y = h + 0.03; ab.castShadow = true; grp.add(ab);
    g.add(grp);
    return grp;
  };
  for (const x of colXs) makeCol(x, -4.6);
  for (const x of [-4.2, 4.2]) { makeCol(x, -6.7, 5.4); makeCol(x, -8.4, 5.4); }

  /* entablature & pediment */
  box(g, marble, 11.8, 0.36, 1.3, 0, 6.48, -4.6);
  box(g, stone, 11.8, 0.7, 1.2, 0, 6.99, -4.6);
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-5.9, 0); pedShape.lineTo(5.9, 0); pedShape.lineTo(0, 2.0); pedShape.lineTo(-5.9, 0);
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 1.1, bevelEnabled: false });
  const ped = new THREE.Mesh(pedGeo, stone);
  ped.position.set(0, 7.34, -5.12); ped.castShadow = true; ped.receiveShadow = true; g.add(ped);
  const tymp = new THREE.Mesh(new THREE.ShapeGeometry(pedShape), stoneDark);
  tymp.position.set(0, 7.34, -4.0); g.add(tymp);
  // roof slabs
  const roofL = box(g, stoneDark, 6.6, 0.16, 8.6, -2.9, 8.3, -8.0, { rz: 0.34 });
  const roofR = box(g, stoneDark, 6.6, 0.16, 8.6, 2.9, 8.3, -8.0, { rz: -0.34 });
  roofL.castShadow = roofR.castShadow = true;

  /* cella wall with doorway */
  const wallMat = M.limestone.clone();
  wallMat.color.setHex(0xd6c3a4);
  wallMat.bumpScale = 0.012;
  const zW = -8.9;
  box(g, wallMat, 2.9, 5.2, 0.62, -2.75, 3.5, zW);
  box(g, wallMat, 2.9, 5.2, 0.62, 2.75, 3.5, zW);
  box(g, wallMat, 2.6, 1.8, 0.62, 0, 5.2, zW);
  box(g, stoneDark, 3.3, 0.16, 0.9, 0, 4.34, zW);
  box(g, stoneDark, 2.9, 0.08, 0.1, 0, 0.93, zW + 0.34);
  // side walls receding
  box(g, wallMat, 0.5, 5.2, 3.6, -4.05, 3.5, -10.6);
  box(g, wallMat, 0.5, 5.2, 3.6, 4.05, 3.5, -10.6);
  box(g, wallMat, 8.6, 5.2, 0.5, 0, 3.5, -12.3);
  // interior floor & ceiling
  box(g, stoneDark, 8.1, 0.1, 3.4, 0, 0.9, -10.6);
  box(g, stoneDark, 8.1, 0.2, 3.4, 0, 6.0, -10.6);

  /* doors */
  const doorL = new THREE.Group();
  const doorR = new THREE.Group();
  doorL.position.set(-1.3, 2.5, zW + 0.36);
  doorR.position.set(1.3, 2.5, zW + 0.36);
  g.add(doorL, doorR);
  const doorMat = new THREE.MeshStandardMaterial({ map: woodMaps(49).map, color: 0x7a4f2c, roughness: 0.8, metalness: 0.05 });
  const doorStud = M.bronzeDark.clone();
  for (const [grp, side] of [[doorL, 1], [doorR, -1]]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.29, 3.3, 0.1), doorMat);
    panel.position.set(side * 0.645, 0, 0);
    panel.castShadow = true; panel.receiveShadow = true;
    grp.add(panel);
    for (let i = 0; i < 4; i++) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.075, 0.024), doorStud);
      strap.position.set(side * 0.645, -1.25 + i * 0.82, 0.06);
      grp.add(strap);
    }
    for (let i = 0; i < 14; i++) {
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), doorStud);
      stud.position.set(side * (0.1 + (i % 7) * 0.17), -1.35 + Math.floor(i / 7) * 2.5, 0.065);
      grp.add(stud);
    }
    // hinge
    for (const yy of [-1.2, 1.2]) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 10), doorStud);
      h.position.set(0, yy, 0); grp.add(h);
    }
  }
  // door pivot detail for macro: bronze pin, rope coil, wall pulley
  const hingeDetail = new THREE.Group();
  hingeDetail.position.set(1.3, 2.5, zW + 0.44);
  const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.5, 14), doorStud);
  hingeDetail.add(hingePin);
  for (let i = 0; i < 3; i++) {
    const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 14), M.bronze.clone());
    knuckle.position.y = -1.3 + i * 1.3; hingeDetail.add(knuckle);
  }
  // rope wound around the pivot
  const coilMat = new THREE.MeshStandardMaterial({ color: 0x9a7a4e, roughness: 0.95 });
  for (let i = 0; i < 9; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.017, 6, 16), coilMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.62 + i * 0.031;
    hingeDetail.add(coil);
  }
  const ropeOut = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.9, 0.02),
    new THREE.Vector3(0.35, 1.02, 0.12),
    new THREE.Vector3(0.85, 0.92, 0.3),
  ]), 24, 0.011, 6, false), coilMat);
  hingeDetail.add(ropeOut);
  const wallPulley = new THREE.Group();
  wallPulley.position.set(0.98, 0.88, 0.26);
  const wp = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.024, 8, 18), M.bronze);
  wp.rotation.y = Math.PI / 2;
  wallPulley.add(wp);
  const wpBracket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.04), M.bronzeDark);
  wpBracket.position.y = 0.2;
  wallPulley.add(wpBracket);
  hingeDetail.add(wallPulley);
  g.add(hingeDetail);
  const hingeKey = new THREE.SpotLight(0xffc084, 6, 5, 0.8, 0.65, 2);
  hingeKey.position.set(2.45, 2.7, -7.1);
  hingeKey.target.position.set(1.28, 2.9, -8.44);
  g.add(hingeKey, hingeKey.target);
  const hingeFill = new THREE.PointLight(0xffb488, 1.5, 3.6, 2);
  hingeFill.position.set(2.15, 1.75, -6.6);
  g.add(hingeFill);

  /* altar */
  const altar = new THREE.Group();
  altar.position.set(0, 0.9, -3.85);
  const altStone = M.limestone.clone();
  altStone.color.setHex(0xd2b892);
  box(altar, altStone, 1.5, 0.18, 1.1, 0, 0.09, 0);
  box(altar, altStone, 1.2, 1.0, 0.86, 0, 0.68, 0);
  box(altar, altStone, 1.42, 0.12, 1.02, 0, 1.24, 0);
  const bowl = cyl(altar, M.bronze, 0.36, 0.26, 0.16, 0, 1.38, 0, 22, { rx: Math.PI });
  cyl(altar, M.bronzeDark, 0.28, 0.28, 0.06, 0, 1.31, 0, 20);
  for (const sx of [-1, 1]) box(altar, M.bronzeDark, 0.12, 0.34, 0.12, sx * 0.56, 1.12, 0.46);
  box(altar, M.bronzeDark, 1.26, 0.03, 0.03, 0, 0.9, 0.44);
  g.add(altar);

  const fire = flameSprite(0.62, 1.02);
  fire.position.set(0, 1.78, 0.0);
  altar.add(fire);
  const fireCore = glowSprite('rgba(255,252,235,1)', 'rgba(255,214,140,0.6)');
  fireCore.position.set(0, 1.62, 0.03);
  fireCore.scale.set(0.3, 0.6, 1);
  altar.add(fireCore);
  const fireLight = new THREE.PointLight(0xff7a33, 6, 7, 2);
  fireLight.position.set(0, 1.9, 0.2);
  altar.add(fireLight);
  const embers = makeParticles({
    count: 120, box: [1.6, 2.8, 1.4], origin: [0, 2.3, 0], color: 0xff9a4e,
    size: 2.6, speed: 0.34, opacity: 0.8, seed: 23, drift: 0.12,
  });
  altar.add(embers.points);

  /* interior lamp */
  const cellaLight = new THREE.PointLight(0xff9a4a, 2.6, 6, 2);
  cellaLight.position.set(0, 3.4, -10.8);
  g.add(cellaLight);
  const lamp = new THREE.Group();
  lamp.position.set(-1.7, 3.7, -10.2);
  cyl(lamp, M.bronzeDark, 0.18, 0.24, 0.16, 0, 0, 0, 16);
  const cellaFlame = flameSprite(0.22, 0.34);
  lamp.add(cellaFlame);
  const chain = cyl(lamp, M.bronzeDark, 0.008, 0.008, 1.4, 0, 0.78, 0, 4);
  g.add(lamp);

  const braziers = [];
  for (const sx of [-3.15, 3.15]) {
    const br = new THREE.Group();
    br.position.set(sx, 0.9, -7.45);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 1.0, 6), M.bronzeDark);
      leg.position.set(Math.cos(a) * 0.16, 0.5, Math.sin(a) * 0.16);
      leg.rotation.z = Math.cos(a) * 0.18;
      leg.rotation.x = -Math.sin(a) * 0.18;
      br.add(leg);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 6, 18), M.bronzeDark);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.82; br.add(ring);
    const brBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.16, 0.18, 18, 1, true), M.bronze);
    brBowl.position.y = 1.02; br.add(brBowl);
    const brBed = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 14), M.fire);
    brBed.position.y = 0.95; br.add(brBed);
    const brFlame = flameSprite(0.26, 0.42);
    brFlame.position.y = 1.1; br.add(brFlame);
    const brLight = new THREE.PointLight(0xff7a33, 1.5, 4.5, 2);
    brLight.position.y = 1.2; br.add(brLight);
    g.add(br);
    braziers.push({ flame: brFlame, light: brLight, ph: sx });
  }

  /* palms and distant city */
  for (const [x, z, h] of [[-8.5, 0.5, 8.2], [-10.6, -3.2, 7.4], [9.2, -1.2, 8.6], [11.5, 2.2, 7.0]]) {
    const p = makePalm(200 + x * 7, h);
    p.position.set(x, 0, z);
    p.rotation.y = x * 0.7;
    g.add(p);
  }
  const farMat = new THREE.MeshStandardMaterial({ color: 0x5a4430, roughness: 1 });
  for (let i = 0; i < 40; i++) {
    const r = rng(300 + i);
    const w = 2 + r() * 6, h = 1.5 + r() * 5, d = 2 + r() * 6;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), farMat);
    b.position.set((r() - 0.5) * 140, h / 2 - 0.2, -35 - r() * 55);
    g.add(b);
  }

  /* dust */
  const dust = makeParticles({
    count: 180, box: [16, 6, 14], origin: [0, 3, -4], color: 0xffd9a0,
    size: 1.5, speed: 0.05, opacity: 0.30, seed: 33, drift: 0.35,
  });
  g.add(dust.points);

  /* underfloor cavity */
  const cav = new THREE.Group();
  cav.position.set(0, 0, 0);
  const cavMat = stoneDark;
  const cavFloor = box(cav, cavMat, 4.6, 0.2, 3.6, 0, -1.9, -6.6);
  box(cav, cavMat, 4.6, 1.8, 0.25, 0, -1.0, -8.3);
  box(cav, cavMat, 4.6, 1.8, 0.25, 0, -1.0, -4.9);
  box(cav, cavMat, 0.25, 1.8, 3.6, -2.2, -1.0, -6.6);
  box(cav, cavMat, 0.25, 1.8, 3.6, 2.2, -1.0, -6.6);
  box(cav, cavMat, 4.6, 0.2, 3.6, 0, -0.18, -6.6);
  // floor stains where a vessel might have stood
  for (let i = 0; i < 3; i++) {
    const st = new THREE.Mesh(new THREE.CircleGeometry(0.24 + i * 0.06, 22), new THREE.MeshStandardMaterial({ color: 0x4a3d2c, roughness: 1, transparent: true, opacity: 0.5 }));
    st.rotation.x = -Math.PI / 2; st.position.set(-1.1 + i * 1.05, -1.79, -6.9); cav.add(st);
  }
  // empty bronze brackets and a broken chain: the machine that was never mounted
  for (const sx of [-1.35, 1.35]) {
    const br = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 18, Math.PI), M.bronzeDark);
    br.position.set(sx, -1.15, -8.1); br.rotation.x = Math.PI / 2; cav.add(br);
  }
  const chainMat = new THREE.MeshStandardMaterial({ color: 0x6b5433, roughness: 0.55, metalness: 0.6 });
  for (let i = 0; i < 8; i++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.013, 6, 12), chainMat);
    link.position.set(0.18 + Math.sin(i * 1.7) * 0.03, -0.5 - i * 0.1, -6.75);
    link.rotation.set(i % 2 ? Math.PI / 2 : 0, i * 0.4, 0);
    cav.add(link);
  }
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 6, 14, Math.PI * 1.6), chainMat);
  hook.position.set(0.18, -1.36, -6.75); hook.rotation.y = 0.6; cav.add(hook);
  // grate above
  for (let i = 0; i < 7; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.04), M.bronzeDark);
    bar.position.set(0, -0.40, -7.3 + i * 0.22); cav.add(bar);
  }
  const cavSpot = new THREE.SpotLight(0xbcd2e0, 8, 6, 0.6, 0.7, 2);
  cavSpot.position.set(0.2, 1.6, -6.6);
  cavSpot.target.position.set(0, -1.7, -6.8);
  cav.add(cavSpot, cavSpot.target);
  const cavFill = new THREE.PointLight(0x9fb6c8, 6.0, 5.5, 2);
  cavFill.position.set(0.4, -0.95, -6.6);
  cav.add(cavFill);
  const cavBack = new THREE.SpotLight(0x9fbad0, 5.0, 5, 1.0, 0.8, 2);
  cavBack.position.set(-1.4, -0.5, -5.25);
  cavBack.target.position.set(0.7, -1.5, -8.0);
  cav.add(cavBack, cavBack.target);
  const cavDust = makeParticles({
    count: 80, box: [3, 1.6, 2.6], origin: [0, -1.1, -6.6], color: 0xbcd2e0,
    size: 1.5, speed: 0.04, opacity: 0.35, seed: 44, drift: 0.2,
  });
  cav.add(cavDust.points);
  g.add(cav);

  /* lights */
  const hemi = new THREE.HemisphereLight(0x4a6076, 0x3a2a18, 0.28);
  g.add(hemi);
  const sun = new THREE.DirectionalLight(0xffc79a, 1.45);
  sun.position.set(-10, 16, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -18; sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 20; sun.shadow.camera.bottom = -10;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0006;
  sun.target.position.set(0, 3, -6);
  g.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0x6d88a8, 0.3);
  rim.position.set(14, 8, -18); g.add(rim);

  const sky = makeSky('#1d2c3d', '#c98a52', '#3a2a1c');
  sky.mesh.position.y = -20;
  g.add(sky.mesh);

  /* state */
  const st = { fire: 1, doors: 0 };
  const setFire = (v) => { st.fire = v; };
  const setDoors = (v) => { st.doors = v; };

  function update(t, shot = '') {
    const fl = st.fire;
    const flick = 0.86 + 0.09 * Math.sin(t * 12.7) + 0.05 * Math.sin(t * 29.3 + 1.1);
    fire.material.opacity = 0.12 + 0.58 * Math.min(1, fl);
    fireCore.material.opacity = 0.1 + 0.55 * Math.min(1, fl);
    fire.scale.set(0.9 * (0.95 + 0.05 * Math.sin(t * 8.7)), 1.45 * flick * (0.35 + 0.65 * Math.min(1, fl)), 1);
    fireCore.scale.set(0.2 * (0.9 + 0.1 * Math.sin(t * 16.1)), 0.4 * flick, 1);
    fireLight.intensity = 6 * Math.min(1.25, fl) * (0.9 + 0.1 * flick);
    embers.mat.uniforms.uTime.value = t;
    embers.mat.uniforms.uOpacity.value = 0.15 + 0.7 * Math.min(1, fl);
    dust.mat.uniforms.uTime.value = t;
    cavDust.mat.uniforms.uTime.value = t;
    sky.mat.uniforms.uTime.value = t;
    const d = clamp(st.doors, 0, 1);
    doorL.rotation.y = -1.22 * d;
    doorR.rotation.y = 1.22 * d;
    cellaLight.intensity = 1.2 + 3.4 * d;
    cellaFlame.material.opacity = 0.5 + 0.4 * Math.sin(t * 11.3);
    for (const b of braziers) {
      const f = 0.8 + 0.14 * Math.sin(t * 13.7 + b.ph) + 0.06 * Math.sin(t * 31.1 + b.ph);
      b.flame.scale.set(0.26 * (0.92 + 0.08 * Math.sin(t * 9.3 + b.ph)), 0.42 * f, 1);
      b.light.intensity = 1.35 * f;
    }
    const breathing = 0.85 + 0.15 * Math.sin(t * 0.6);
    cavSpot.intensity = 8 + 2.5 * breathing;
    altStone.emissiveIntensity = 0;
    // fire light bounce on altar
    fireLight.distance = 9 + 2 * fl;
    if (shot === 'temple-final-ember') {
      fireLight.intensity *= 0.6;
    }
    if (shot === 'credits') {
      const breath = 1 + 0.22 * Math.sin(t * 1.15);
      sun.intensity = 1.45 * breath;
      rim.intensity = 0.3 * (2 - breath);
      hemi.intensity = 0.28 * breath;
    }
  }

  g.visible = false;
  return { group: g, setFire, setDoors, update, st, fireLight, doorL, doorR, hingeDetail };
}

/* ══════════════════════════════════════════════════════════
   CITY
   ══════════════════════════════════════════════════════════ */

export function buildCity(M) {
  const g = new THREE.Group();
  const sandTex = texFromCanvas(makeSandTexture(9), { repeat: [18, 18] });
  const sand = new THREE.MeshStandardMaterial({ map: sandTex, color: 0xbda079, roughness: 0.95 });
  const stoneTex = texFromCanvas(makeStoneTexture(13, [216, 198, 166]), { repeat: [2, 2] });
  const stone = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xd8c3a0, roughness: 0.8 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe8dcc2, roughness: 0.72 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x6a563e, roughness: 0.9 });
  const winTex = texFromCanvas(makeWinTex(), { repeat: [1, 1] });
  const winMat = new THREE.MeshBasicMaterial({ map: winTex, transparent: true, opacity: 0.9 });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 132), sand);
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.1, 54); ground.receiveShadow = true; g.add(ground);

  // sea
  const seaMat = new THREE.MeshStandardMaterial({ color: 0x2c5560, roughness: 0.16, metalness: 0.2 });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(320, 150), seaMat);
  sea.rotation.x = -Math.PI / 2; sea.position.set(5, -0.28, -86); g.add(sea);
  // sun path on the water
  const gleamTex = new THREE.CanvasTexture(glowTexture());
  gleamTex.colorSpace = THREE.SRGBColorSpace;
  const gleam = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 16),
    new THREE.MeshBasicMaterial({ map: gleamTex, color: 0xffb877, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  gleam.rotation.x = -Math.PI / 2; gleam.position.set(4, 0.02, -38); g.add(gleam);

  // harbour quay
  box(g, stone, 90, 1.4, 4, 5, 0.4, -12.5);
  box(g, stone, 3.4, 2.2, 52, -38, 0.6, -30);
  box(g, stone, 3.4, 2.2, 46, 46, 0.6, -28);

  // city blocks
  const r = rng(501);
  for (let ix = -6; ix <= 7; ix++) {
    for (let iz = 0; iz < 7; iz++) {
      if (r() < 0.16) continue;
      const x = ix * 7.4 + (r() - 0.5) * 1.2;
      const z = 2.4 + iz * 5.6 + (r() - 0.5) * 1.0;
      const w = 4.2 + r() * 2.4;
      const d = 3.4 + r() * 1.8;
      const h = 2.2 + r() * (iz < 2 ? 7 : 4.2);
      const mat = r() < 0.18 ? white : stone;
      box(g, mat, w, h, d, x, h / 2, z);
      // roof parapet
      box(g, dark, w + 0.2, 0.22, d + 0.2, x, h + 0.11, z);
      // window strips
      const wp = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.75, h * 0.62), winMat);
      wp.position.set(x, h * 0.45, z + d / 2 + 0.012);
      g.add(wp);
      if (r() < 0.3) {
        const p = makePalm(600 + ix * 13 + iz, 3.2 + r() * 2.4);
        p.position.set(x + w * 0.5 + 0.4, 0, z - d * 0.5);
        p.scale.setScalar(0.7);
        g.add(p);
      }
    }
  }

  // Pharos — octagonal tiers, galleries, lantern with beacon
  const ph = new THREE.Group();
  ph.position.set(34, 0, -24);
  // island platform + seawall
  cyl(g, stone, 13.5, 14.5, 1.3, 34, 0.25, -24, 24);
  const seaWall = new THREE.Mesh(new THREE.CylinderGeometry(14.6, 14.6, 0.9, 24), dark);
  seaWall.position.set(34, -0.05, -24); g.add(seaWall);
  const oct = (rTop, rBot, h, y, mat) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 8), mat);
    m.position.y = y; m.rotation.y = Math.PI / 8; m.castShadow = true; m.receiveShadow = true;
    ph.add(m); return m;
  };
  oct(5.6, 6.4, 13.2, 7.5, white);
  // door + slit windows on the seaward face
  box(ph, dark, 1.5, 2.7, 0.16, 0, 1.75, 5.86);
  box(ph, M.bronzeDark, 1.7, 0.14, 0.2, 0, 3.18, 5.9);
  box(ph, dark, 0.36, 1.2, 0.08, 0, 4.9, 5.7);
  box(ph, dark, 0.36, 1.2, 0.08, 0, 7.6, 5.55);
  box(ph, dark, 0.36, 1.2, 0.08, 0, 10.3, 5.4);
  // gallery 1
  const gal1 = new THREE.Mesh(new THREE.CylinderGeometry(6.55, 6.55, 0.5, 8), white);
  gal1.position.y = 14.35; gal1.rotation.y = Math.PI / 8; ph.add(gal1);
  const rail1 = new THREE.Mesh(new THREE.TorusGeometry(6.45, 0.06, 6, 48), M.bronzeDark);
  rail1.rotation.x = Math.PI / 2; rail1.position.y = 14.75; ph.add(rail1);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.06), white);
    post.position.set(Math.cos(a) * 6.42, 14.78, Math.sin(a) * 6.42); ph.add(post);
  }
  // tier 2
  oct(4.2, 4.9, 8.6, 18.9, white);
  box(ph, dark, 0.32, 1.0, 0.08, 0, 16.6, 4.39);
  box(ph, dark, 0.32, 1.0, 0.08, 0, 20.2, 4.12);
  const gal2 = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.0, 0.44, 8), white);
  gal2.position.y = 23.5; gal2.rotation.y = Math.PI / 8; ph.add(gal2);
  const rail2 = new THREE.Mesh(new THREE.TorusGeometry(4.92, 0.05, 6, 48), M.bronzeDark);
  rail2.rotation.x = Math.PI / 2; rail2.position.y = 23.83; ph.add(rail2);
  // tier 3
  oct(2.35, 2.95, 5.8, 26.7, white);
  const gal3 = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.36, 8), white);
  gal3.position.y = 29.85; gal3.rotation.y = Math.PI / 8; ph.add(gal3);
  // lantern colonnade + dome
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = cyl(ph, white, 0.09, 0.11, 1.5, Math.cos(a) * 1.75, 30.85, Math.sin(a) * 1.75, 8);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.05, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.bronzeDark);
  dome.position.y = 31.6; ph.add(dome);
  const finial = cyl(ph, M.gold, 0.04, 0.09, 0.5, 0, 33.5, 0, 8);
  const phFire = glowSprite();
  phFire.position.set(0, 31.0, 0); phFire.scale.set(3.0, 3.6, 1); ph.add(phFire);
  const phLight = new THREE.PointLight(0xffb066, 160, 40, 2);
  phLight.position.set(0, 31.2, 0); ph.add(phLight);
  g.add(ph);

  // ships
  for (let i = 0; i < 5; i++) {
    const sh = new THREE.Group();
    const rr = rng(700 + i);
    sh.position.set(-30 + rr() * 60, -0.2, -34 - rr() * 22);
    sh.rotation.y = (rr() - 0.5) * 0.6;
    const hull = box(sh, dark, 1.4, 0.8, 6.5, 0, 0.25, 0);
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xd8c8a8, roughness: 0.9, side: THREE.DoubleSide });
    const mast = cyl(sh, dark, 0.06, 0.08, 5.0, 0, 2.8, 0, 8);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.0), sailMat);
    sail.position.set(0, 3.4, 0.1); sh.add(sail);
    g.add(sh);
  }

  // haze bands
  const hazeMat = new THREE.MeshBasicMaterial({ color: 0xc98a52, transparent: true, opacity: 0.10, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const h = new THREE.Mesh(new THREE.PlaneGeometry(220, 18), hazeMat.clone());
    h.material.opacity = 0.05 + i * 0.018;
    h.position.set(0, 2 + i * 6, -45 - i * 12);
    g.add(h);
  }

  // birds
  const birds = [];
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0x2a2018, side: THREE.DoubleSide });
    const w1 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.18), mat);
    const w2 = w1.clone();
    w1.position.x = -0.42; w2.position.x = 0.42;
    w1.rotation.z = 0.3; w2.rotation.z = -0.3;
    b.add(w1, w2);
    b.userData = { x: -40 + i * 12, y: 14 + (i % 4) * 2.2, z: -16 - i * 4, ph: i * 1.7 };
    g.add(b);
    birds.push(b);
  }

  const sky = makeSky('#1b2a3e', '#d69a5c', '#4a3422');
  sky.mesh.position.y = -30;
  g.add(sky.mesh);

  const hemi = new THREE.HemisphereLight(0x6a88a8, 0x6a4a2a, 1.0);
  g.add(hemi);
  const sun = new THREE.DirectionalLight(0xffc088, 3.4);
  sun.position.set(-40, 26, -40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -70; sun.shadow.camera.right = 70;
  sun.shadow.camera.top = 60; sun.shadow.camera.bottom = -40;
  sun.shadow.camera.far = 160;
  sun.shadow.bias = -0.0008;
  g.add(sun);
  const fill = new THREE.DirectionalLight(0x87a0c0, 0.6);
  fill.position.set(30, 20, 30); g.add(fill);

  function update(t) {
    sky.mat.uniforms.uTime.value = t;
    phFire.material.opacity = 0.7 + 0.3 * Math.sin(t * 9.1);
    phLight.intensity = 120 + 60 * Math.sin(t * 11.3);
    for (const b of birds) {
      b.position.set(
        b.userData.x + Math.sin(t * 0.07 + b.userData.ph) * 6,
        b.userData.y + Math.sin(t * 0.5 + b.userData.ph) * 0.35,
        b.userData.z + Math.cos(t * 0.05 + b.userData.ph) * 5,
      );
      b.rotation.z = Math.sin(t * 3.0 + b.userData.ph) * 0.18;
    }
  }

  g.visible = false;
  return { group: g, update };
}

function makeWinTex() {
  const { c, ctx } = (() => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
    return { c: cv, ctx: cv.getContext('2d') };
  })();
  ctx.clearRect(0, 0, 256, 256);
  const r = rng(888);
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 5; x++) {
      if (r() < 0.35) {
        ctx.fillStyle = `rgba(255,${190 + r() * 50 | 0},${120 + r() * 60 | 0},${0.25 + r() * 0.5})`;
        ctx.fillRect(16 + x * 46, 18 + y * 40, 16, 20);
      }
    }
  }
  return c;
}

/* ══════════════════════════════════════════════════════════
   WORKSHOP
   ══════════════════════════════════════════════════════════ */

export function buildWorkshop(M) {
  const g = new THREE.Group();
  const plasterTex = texFromCanvas(makeStoneTexture(17, [206, 190, 160]), { repeat: [3, 1.4] });
  const wall = new THREE.MeshStandardMaterial({ map: plasterTex, color: 0xc9b795, roughness: 0.88 });
  const wallDark = new THREE.MeshStandardMaterial({ map: plasterTex, color: 0x8a7558, roughness: 0.92 });
  const stoneTex = texFromCanvas(makeStoneTexture(19, [196, 180, 152]), { repeat: [4, 4] });
  const floorMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xa89678, roughness: 0.84 });

  /* room shell */
  const R = { x: 4.2, z: 5.2, h: 3.6 };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(R.x * 2, R.z * 2), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0; floor.receiveShadow = true; g.add(floor);
  box(g, wall, 0.3, R.h, R.z * 2, -R.x, R.h / 2, 0);
  box(g, wall, 0.3, R.h, R.z * 2, R.x, R.h / 2, 0);
  box(g, wall, R.x * 2, R.h, 0.3, 0, R.h / 2, -R.z);
  box(g, wall, R.x * 2, R.h, 0.3, 0, R.h / 2, R.z);
  box(g, M.woodDark, R.x * 2, 0.16, R.z * 2, 0, R.h, 0);
  // ceiling beams
  for (let i = 0; i < 6; i++) {
    box(g, M.woodDark, 0.22, 0.26, R.z * 2, -3.5 + i * 1.4, R.h - 0.14, 0);
  }
  // floor tiles joints
  for (let i = -4; i <= 4; i++) {
    const j1 = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.005, R.z * 2), M.woodDark);
    j1.position.set(i, 0.004, 0); g.add(j1);
  }
  for (let i = -5; i <= 5; i++) {
    const j2 = new THREE.Mesh(new THREE.BoxGeometry(R.x * 2, 0.005, 0.015), M.woodDark);
    j2.position.set(0, 0.004, i); g.add(j2);
  }

  /* window on left wall */
  const winFrame = new THREE.Group();
  winFrame.position.set(-R.x + 0.16, 2.1, 1.2);
  box(winFrame, M.woodDark, 0.12, 1.8, 1.5, 0, 0, 0);
  const winHole = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshBasicMaterial({ color: 0x9fc0d8 }));
  winHole.rotation.y = Math.PI / 2; winHole.position.x = 0.07; winFrame.add(winHole);
  for (let i = 0; i < 3; i++) {
    box(winFrame, M.woodDark, 0.06, 1.5, 0.06, 0.08, 0, -0.5 + i * 0.5);
  }
  // shutters
  box(winFrame, M.wood, 0.06, 1.7, 0.7, 0.14, 0, -1.1, { ry: 0.25 });
  box(winFrame, M.wood, 0.06, 1.7, 0.7, 0.14, 0, 1.1, { ry: -0.25 });
  g.add(winFrame);
  // light shaft
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0x9fc0d8, transparent: true, opacity: 0.055, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.9, 6.4, 16, 1, true), shaftMat);
  shaft.rotation.z = Math.PI / 2.6;
  shaft.position.set(-2.1, 1.8, 1.2);
  g.add(shaft);

  /* shelves on left wall */
  const shelf = new THREE.Group();
  shelf.position.set(-R.x + 0.55, 0, -1.4);
  box(shelf, M.wood, 0.9, 0.08, 5.4, 0, 0.1, 0);
  box(shelf, M.woodDark, 0.06, 3.2, 5.4, -0.42, 1.6, 0);
  for (let s = 0; s < 4; s++) {
    box(shelf, M.wood, 0.85, 0.06, 5.3, 0, 0.55 + s * 0.82, 0);
    for (let i = 0; i < 6; i++) {
      const sx = -2.45 + i * 0.82;
      const rr = rng(900 + s * 17 + i);
      for (let k = 0; k < 3; k++) {
        const scroll = cyl(shelf, M.papyrus, 0.055 + rr() * 0.02, 0.055 + rr() * 0.02, 0.44, 0.1 + rr() * 0.3, 0.6 + s * 0.82, sx + (rr() - 0.5) * 0.15, 10, { rx: Math.PI / 2 });
        scroll.rotation.z = (rr() - 0.5) * 0.2;
      }
    }
  }
  // cubby dividers
  for (let i = 0; i <= 6; i++) {
    box(shelf, M.woodDark, 0.8, 3.2, 0.04, 0, 1.7, -2.6 + i * 0.87);
  }
  g.add(shelf);
  // floor props along the shelf wall: clay amphorae + a basket
  const clay = M.limestone.clone(); clay.color.setHex(0xa9613a); clay.roughness = 0.88;
  const clayDark = M.limestone.clone(); clayDark.color.setHex(0x8a4c2e); clayDark.roughness = 0.9;
  for (const [px, pz, s, mat] of [[-3.12, -1.85, 1, clay], [-3.0, -2.45, 0.82, clayDark], [-3.18, 0.55, 0.9, clay]]) {
    const amp = new THREE.Group();
    amp.position.set(px, 0, pz); amp.scale.setScalar(s);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), mat);
    belly.scale.y = 1.25; belly.position.y = 0.3; amp.add(belly);
    cyl(amp, mat, 0.07, 0.09, 0.16, 0, 0.56, 0, 12);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 14), mat);
    lip.rotation.x = Math.PI / 2; lip.position.y = 0.64; amp.add(lip);
    for (const sx of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 5, 10, Math.PI), mat);
      h.position.set(sx * 0.16, 0.44, 0); h.rotation.z = sx * Math.PI / 2; amp.add(h);
    }
    g.add(amp);
  }
  const basketMat = M.wood.clone(); basketMat.color.setHex(0x8a6a3c);
  const basket = cyl(g, basketMat, 0.19, 0.15, 0.24, -3.05, 0.12, 1.15, 12);
  for (let i = 0; i < 3; i++) {
    const s = cyl(g, M.papyrus, 0.045, 0.045, 0.5, -3.05 + (i - 1) * 0.05, 0.32 + i * 0.02, 1.15 + (i - 1) * 0.04, 8, { rz: 0.9 + i * 0.12 });
  }
  // fallen scrolls
  for (let i = 0; i < 4; i++) {
    const rr = rng(950 + i);
    const s = cyl(g, M.papyrus, 0.09, 0.09, 0.6, -3.1 + rr() * 0.5, 0.09, -3.9 + i * 0.5, 10, { rx: Math.PI / 2, rz: rr() });
  }

  /* workbench */
  const bench = new THREE.Group();
  bench.position.set(1.35, 0, -0.7);
  const benchMat = M.wood.clone(); benchMat.color.setHex(0x8a5c32);
  box(bench, benchMat, 3.0, 0.12, 1.15, 0, 0.94, 0);
  for (const sx of [-1.35, 1.35]) {
    for (const sz of [-0.45, 0.45]) box(bench, M.woodDark, 0.1, 0.9, 0.1, sx, 0.45, sz);
  }
  box(bench, M.woodDark, 2.8, 0.08, 0.9, 0, 0.42, 0);
  // clutter: tools, ink, bowls
  cyl(bench, M.bronzeDark, 0.07, 0.09, 0.09, -0.9, 1.05, 0.2, 14);
  box(bench, M.woodDark, 0.4, 0.04, 0.12, 0.9, 1.02, 0.3, { ry: 0.2 });
  cyl(bench, M.limestone, 0.14, 0.1, 0.1, 1.1, 1.05, -0.2, 16);
  // compass
  const comp = new THREE.Group();
  comp.position.set(-0.4, 1.05, 0.25);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.015, 0.42, 6), M.bronze);
    leg.position.set(sx * 0.06, 0.06, 0); leg.rotation.z = sx * 0.24; comp.add(leg);
  }
  cyl(comp, M.bronze, 0.03, 0.03, 0.06, 0, 0.3, 0, 10);
  bench.add(comp);
  g.add(bench);

  /* papyrus sheet on bench */
  const papyrus = new THREE.Group();
  papyrus.position.set(1.25, 1.02, -0.7);
  const sheetTex = texFromCanvas(parchmentDiagram(61, 'vessels'));
  const sheetTex2 = texFromCanvas(parchmentText(63));
  const sheetMat = new THREE.MeshStandardMaterial({ map: sheetTex, roughness: 0.92, side: THREE.DoubleSide });
  const blankMat = new THREE.MeshStandardMaterial({ map: sheetTex2, roughness: 0.92, side: THREE.DoubleSide });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.72, 20, 12), sheetMat);
  const posAttr = sheet.geometry.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i), y = posAttr.getY(i);
    posAttr.setZ(i, Math.sin(x * 2.2) * 0.012 + Math.cos(y * 3.1) * 0.008);
  }
  sheet.geometry.computeVertexNormals();
  sheet.rotation.x = -Math.PI / 2; sheet.rotation.z = 0.08;
  papyrus.add(sheet);
  const blank = sheet.clone();
  blank.material = blankMat;
  blank.visible = false;
  papyrus.add(blank);
  g.add(papyrus);
  // rolls flanking sheet
  cyl(g, M.papyrus, 0.055, 0.055, 1.18, 1.25, 1.04, -0.32, 12, { rz: Math.PI / 2, rx: 0.05 });
  cyl(g, M.papyrus, 0.05, 0.05, 1.18, 1.25, 1.04, -1.06, 12, { rz: Math.PI / 2, rx: 0.05 });

  /* wall diagrams */
  for (let i = 0; i < 3; i++) {
    const t = texFromCanvas(parchmentDiagram(70 + i, ['vessels', 'coin', 'theatre'][i]));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshStandardMaterial({ map: t, roughness: 0.93 }));
    m.position.set(-1.6 + i * 1.6, 2.25 + (i % 2) * 0.2, -R.z + 0.17);
    m.rotation.z = (i - 1) * 0.02;
    g.add(m);
  }
  // hanging bundles
  for (let i = 0; i < 2; i++) {
    const b = cyl(g, M.papyrus, 0.1, 0.1, 0.7, 2.9, 2.9 - i * 0.1, -4.6, 10, { rz: 0.1 });
  }

  /* lamps */
  const lampGrp = new THREE.Group();
  lampGrp.position.set(1.2, 2.55, -0.7);
  cyl(lampGrp, M.bronzeDark, 0.02, 0.02, 0.9, 0, 0.5, 0, 6);
  const lampBody = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), M.bronze.clone());
  lampBody.material.emissive = new THREE.Color(0x6b2f0e);
  lampBody.material.emissiveIntensity = 0.5;
  lampBody.scale.y = 0.55; lampGrp.add(lampBody);
  cyl(lampGrp, M.bronzeDark, 0.05, 0.03, 0.06, 0.13, 0.0, 0, 10, { rz: 1.2 });
  const lampFlame = glowSprite();
  lampFlame.position.set(0.14, 0.03, 0); lampFlame.scale.set(0.3, 0.42, 1); lampGrp.add(lampFlame);
  const lampLight = new THREE.PointLight(0xffb066, 3.0, 7, 2);
  lampLight.position.set(0.16, -0.02, 0.1); lampGrp.add(lampLight);
  g.add(lampGrp);
  const benchKey = new THREE.PointLight(0xffc080, 2.4, 4, 2);
  benchKey.position.set(1.5, 2.35, -0.35); g.add(benchKey);
  const shelfGlow = new THREE.PointLight(0xffb070, 3.2, 4.5, 2);
  shelfGlow.position.set(-3.35, 2.15, 0.35); g.add(shelfGlow);
  const shelfGlow2 = new THREE.PointLight(0xffab66, 2.4, 4.6, 2);
  shelfGlow2.position.set(-3.3, 1.35, -2.1); g.add(shelfGlow2);
  const shelfGlow3 = new THREE.PointLight(0xffbe80, 2.0, 4.2, 2);
  shelfGlow3.position.set(-3.25, 2.5, -3.3); g.add(shelfGlow3);
  // bench lamp
  const bLamp = glowSprite();
  bLamp.position.set(-0.7, 1.14, -0.55); bLamp.scale.set(0.26, 0.36, 1); g.add(bLamp);
  const bLight = new THREE.PointLight(0xffa050, 4.2, 5, 2);
  bLight.position.set(-0.7, 1.2, -0.5); g.add(bLight);

  /* coin machine */
  const coin = buildCoinMachine(M);
  coin.group.position.set(-2.0, 0, 0.7);
  coin.group.rotation.y = 0.22;
  g.add(coin.group);

  /* automaton theatre */
  const th = buildTheatre(M);
  th.group.position.set(-1.75, 0, 3.95);
  th.group.rotation.y = Math.PI - 0.12; // face the room
  g.add(th.group);
  const stageLight = new THREE.PointLight(0xffb070, 7, 6, 2);
  stageLight.position.set(-1.55, 2.2, 2.55); g.add(stageLight);
  const stageSide = new THREE.PointLight(0xff9a5c, 3, 5, 2);
  stageSide.position.set(-3.3, 2.1, 2.1); g.add(stageSide);
  // heavy drape behind the theatre so it reads against fabric, not blank plaster
  const drapeGeo = new THREE.PlaneGeometry(4.9, 3.14, 96, 1);
  const dp = drapeGeo.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const dx = dp.getX(i);
    dp.setZ(i, Math.sin(dx * 12.5) * 0.05 + Math.sin(dx * 4.3 + 1.2) * 0.055);
  }
  drapeGeo.computeVertexNormals();
  const drape = new THREE.Mesh(drapeGeo, new THREE.MeshStandardMaterial({
    color: 0x4e1d15, roughness: 0.97, metalness: 0.0, side: THREE.DoubleSide,
  }));
  drape.position.set(-1.62, 1.58, R.z - 0.16);
  g.add(drape);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 5.0, 12), M.woodDark);
  rod.rotation.z = Math.PI / 2; rod.position.set(-1.62, 3.16, R.z - 0.14); g.add(rod);
  const drapeGlow = new THREE.PointLight(0xff8a4c, 1.6, 3.4, 2);
  drapeGlow.position.set(-1.7, 2.5, 4.55); g.add(drapeGlow);

  /* aeolipile */
  const aeo = buildAeolipile(M);
  aeo.group.position.set(2.75, 0, 1.9);
  g.add(aeo.group);
  // dark alcove behind the showpiece so it reads against the wall
  const alcove = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.96 }),
  );
  alcove.rotation.y = -Math.PI / 2;
  alcove.position.set(4.16, 1.35, 1.9);
  g.add(alcove);

  /* bench scale model (reconstruction) */
  const mock = buildMockup(M);
  mock.group.position.set(2.55, 1.0, -0.75);
  mock.group.rotation.y = -0.5;
  mock.group.scale.setScalar(0.85);
  g.add(mock.group);
  const mockKey = new THREE.SpotLight(0xffc890, 8, 4.5, 0.52, 0.8, 2);
  mockKey.position.set(3.7, 2.9, 1.0);
  mockKey.target.position.set(2.55, 1.15, -0.75);
  g.add(mockKey, mockKey.target);
  const mockFill = new THREE.PointLight(0xffa860, 1.8, 2.6, 2);
  mockFill.position.set(2.9, 1.9, -0.1);
  g.add(mockFill);

  /* dust */
  const dust = makeParticles({
    count: 160, box: [7.6, 3.2, 9], origin: [0, 1.6, 0], color: 0xffd9a0,
    size: 0.9, speed: 0.03, opacity: 0.17, seed: 37, drift: 0.22,
  });
  g.add(dust.points);

  /* lights */
  const hemi = new THREE.HemisphereLight(0x8a7a64, 0x2a2018, 0.55);
  g.add(hemi);
  const windowLight = new THREE.SpotLight(0x9fc0d8, 85, 16, 0.46, 0.7, 2);
  windowLight.position.set(-R.x + 0.3, 2.35, 1.2);
  windowLight.target.position.set(1.2, 1.0, 0.2);
  windowLight.castShadow = true;
  windowLight.shadow.mapSize.set(1024, 1024);
  windowLight.shadow.bias = -0.0006;
  g.add(windowLight, windowLight.target);
  const warm = new THREE.DirectionalLight(0xffb27a, 0.7);
  warm.position.set(-3, 5, 4); g.add(warm);
  const aeoFill = new THREE.PointLight(0xffb070, 1.5, 7, 2);
  aeoFill.position.set(1.2, 2.2, 3.4); g.add(aeoFill);
  const aeoKey = new THREE.SpotLight(0xffc690, 26, 7, 0.5, 0.85, 2);
  aeoKey.position.set(1.3, 3.0, 4.2);
  aeoKey.target.position.set(2.75, 1.4, 1.9);
  g.add(aeoKey, aeoKey.target);

  // practical pools at the two exhibits
  const coinLamp = new THREE.PointLight(0xffb070, 4.2, 4.5, 2);
  coinLamp.position.set(-1.9, 2.4, 1.35);
  g.add(coinLamp);
  const coinTop = new THREE.SpotLight(0xffd0a0, 16, 4, 0.42, 0.7, 2);
  coinTop.position.set(-1.25, 2.65, 1.7);
  coinTop.target.position.set(-2.0, 1.55, 0.75);
  g.add(coinTop, coinTop.target);
  const stageLamp = new THREE.PointLight(0xffb070, 2.6, 4.0, 2);
  stageLamp.position.set(-1.5, 2.5, 3.0);
  g.add(stageLamp);

  /* state */
  const st = { paper: 0, coinStage: 0, theatreStage: 0, aeo: 0 };

  function update(t, shot, u) {
    const dim = shot === 'workshop-dark' ? 0.3 : 1;
    dust.mat.uniforms.uTime.value = t;
    lampFlame.material.opacity = (0.55 + 0.35 * Math.sin(t * 13.1) + 0.1 * Math.sin(t * 27.7)) * (0.4 + 0.6 * dim);
    lampLight.intensity = (2.7 + 0.5 * Math.sin(t * 15.3)) * dim;
    bLamp.material.opacity = (0.5 + 0.4 * Math.sin(t * 12.1 + 0.8)) * dim;
    bLight.intensity = (1.0 + 0.3 * Math.sin(t * 16.7)) * dim;
    windowLight.intensity = (82 + 6 * Math.sin(t * 0.9)) * (0.5 + 0.5 * dim);
    warm.intensity = 0.55 * dim;
    // paper swap for the blank-page shot
    const isBlank = shot === 'text-blank';
    sheet.visible = !isBlank;
    blank.visible = isBlank;
    // paper lift
    const lift = shot === 'papyrus-unroll' ? (1 - u) * 0.5 : 0;
    papyrus.position.y = 1.02 + lift;
    papyrus.rotation.z = shot === 'papyrus-unroll' ? (1 - u) * -0.4 : 0;
    // coin anim
    coin.update(t, shot, u);
    th.update(t, shot, u);
    aeo.update(t, shot, u);
    mock.update(t, shot, u);
    // per-shot framing hacks: lamp shot brightens
    if (shot === 'workshop-lamp') {
      lampFlame.scale.set(0.36, 0.55, 1);
      lampLight.intensity = 4.2;
    } else {
      lampFlame.scale.set(0.3, 0.42, 1);
    }
  }

  g.visible = false;
  return { group: g, update, sheet, blank, papyrus, coin, th, aeo, mock };
}

function buildCoinMachine(M) {
  const g = new THREE.Group();
  const boxM = (mat, w, h, d, x, y, z, rot) => box(g, mat, w, h, d, x, y, z, rot);
  // plinth
  boxM(M.limestone, 0.8, 0.85, 0.7, 0, 0.425, 0);
  boxM(M.limestone, 0.92, 0.08, 0.82, 0, 0.9, 0);
  // cabinet open at front (+z)
  const wood = M.wood.clone(); wood.color.setHex(0x7a4e28);
  boxM(wood, 0.9, 0.08, 0.62, 0, 1.52, 0);
  boxM(wood, 0.9, 0.9, 0.06, 0, 1.05, -0.28);
  boxM(wood, 0.06, 0.9, 0.62, -0.42, 1.05, 0);
  boxM(wood, 0.06, 0.9, 0.62, 0.42, 1.05, 0);
  // front frame
  boxM(wood, 0.9, 0.08, 0.07, 0, 1.48, 0.3);
  boxM(wood, 0.07, 0.9, 0.07, -0.42, 1.05, 0.3);
  boxM(wood, 0.07, 0.9, 0.07, 0.42, 1.05, 0.3);
  // reservoir at the back of the cabinet
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.56, 18), M.bronzeDark);
  tank.position.set(0, 0.78, -0.16); g.add(tank);
  const tankRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 6, 20), M.bronze);
  tankRim.rotation.x = Math.PI / 2; tankRim.position.set(0, 1.06, -0.16); g.add(tankRim);
  const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8), M.bronzeDark);
  chute.position.set(0, 1.42, 0.06); g.add(chute);
  const innerLight = new THREE.PointLight(0xffa050, 0.8, 2.2, 2);
  innerLight.position.set(0, 1.25, 0.12); g.add(innerLight);
  // top slot
  boxM(M.bronze, 0.28, 0.02, 0.12, 0, 1.57, 0.08);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.035), new THREE.MeshBasicMaterial({ color: 0x0a0704 }));
  slot.position.set(0, 1.575, 0.08); g.add(slot);
  // pan & lever
  const pan = new THREE.Group();
  pan.position.set(0, 1.18, 0.04);
  const panBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.03, 16), M.bronze);
  panBody.rotation.x = 0.14; pan.add(panBody);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.36), M.bronzeDark);
  arm.position.set(0, -0.02, -0.2); pan.add(arm);
  g.add(pan);
  // valve & pipe
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 12), M.bronze);
  valve.position.set(0, 0.98, -0.05); g.add(valve);
  const vwheel = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16), M.bronzeDark);
  vwheel.position.set(0, 1.05, -0.05); vwheel.rotation.x = Math.PI / 2; g.add(vwheel);
  const vpipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.34, 10), M.bronzeDark);
  vpipe.position.set(0, 0.84, 0.22); vpipe.rotation.x = 0.5; g.add(vpipe);
  // spout
  const spoutMat = M.bronze.clone(); spoutMat.emissive = new THREE.Color(0x4a240c); spoutMat.emissiveIntensity = 0.6;
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.032, 0.2, 14, 1, false), spoutMat);
  spout.position.set(0, 0.885, 0.55); spout.rotation.x = -0.75; g.add(spout);
  const spoutBand = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 8, 18), M.bronzeDark);
  spoutBand.position.set(0, 0.945, 0.527); spoutBand.rotation.x = Math.PI / 2 - 0.75; g.add(spoutBand);
  const spoutLip = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 8, 18), M.bronze);
  spoutLip.position.set(0, 0.81, 0.617); spoutLip.rotation.x = Math.PI / 2 - 0.75; g.add(spoutLip);
  const spoutInner = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.002, 14), new THREE.MeshBasicMaterial({ color: 0x0a0605 }));
  spoutInner.position.set(0, 0.809, 0.618); spoutInner.rotation.x = -0.75; g.add(spoutInner);
  // basin
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.13, 0.11, 18, 1, true), M.bronze);
  basin.position.set(0, 0.55, 0.57); g.add(basin);
  const basinMat = new THREE.MeshBasicMaterial({ color: 0x24544f, transparent: true, opacity: 0.92 });
  const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 24), basinMat);
  basinWater.position.set(0, 0.585, 0.57); g.add(basinWater);
  // falling coin
  const coinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 20), M.coinGold);
  coinMesh.rotation.x = Math.PI / 2;
  coinMesh.visible = false;
  g.add(coinMesh);
  // water stream
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.009, 0.3, 10), new THREE.MeshBasicMaterial({ color: 0xcfe8ea, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false }));
  stream.position.set(0, 0.69, 0.618);
  const impact = new THREE.Mesh(new THREE.RingGeometry(0.022, 0.034, 24), new THREE.MeshBasicMaterial({ color: 0xdcfff8, transparent: true, opacity: 0.32, side: THREE.DoubleSide }));
  impact.rotation.x = -Math.PI / 2; impact.position.set(0, 0.602, 0.618); g.add(impact);
  stream.visible = false;
  g.add(stream);
  const streamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.003, 0.3, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  streamCore.position.copy(stream.position); streamCore.visible = false; g.add(streamCore);
  const drops = [];
  // spill on plinth top
  const spill = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), new THREE.MeshStandardMaterial({ color: 0x39544e, roughness: 0.12, transparent: true, opacity: 0.35 }));
  spill.rotation.x = -Math.PI / 2; spill.position.set(0, 0.945, 0.3); spill.scale.set(1, 0.7, 1); spill.visible = false; g.add(spill);

  function update(t, shot, u) {
    let coinVis = false, coinY = 1.6, panTilt = 0, flow = 0;
    if (shot === 'coin-slot') { coinVis = u < 0.75; coinY = 1.62 - easeIn(u) * 0.4; }
    if (shot === 'coin-lever') { coinVis = false; panTilt = Math.sin(Math.PI * clamp(u * 1.2, 0, 1)) * 0.35; }
    if (shot === 'coin-spout') { flow = 1; }
    coinMesh.visible = coinVis;
    coinMesh.position.set(0, coinY, 0.08);
    coinMesh.rotation.z = t * 3;
    pan.rotation.x = -panTilt;
    stream.visible = flow > 0.1;
    streamCore.visible = flow > 0.1;
    spill.visible = flow > 0.1;
    stream.scale.y = 0.4 + 0.6 * Math.min(1, flow);
    basinWater.material.opacity = 0.55 + 0.25 * Math.sin(t * 3.2);
    basinWater.scale.setScalar(1 + 0.02 * Math.sin(t * 2.1));
  }
  return { group: g, update, pan };
}

function buildTheatre(M) {
  const g = new THREE.Group();
  const wood = M.wood.clone(); wood.color.setHex(0x6e4526);
  const dark = M.woodDark.clone();
  // cart: open frame so the hidden thunder drum can be seen low
  box(g, dark, 1.9, 0.06, 1.25, 0, 0.56, 0);
  box(g, dark, 0.08, 0.3, 1.25, -0.91, 0.41, 0);
  box(g, dark, 0.08, 0.3, 1.25, 0.91, 0.41, 0);
  box(g, dark, 1.9, 0.3, 0.08, 0, 0.41, -0.59);
  box(g, dark, 1.9, 0.06, 0.08, 0, 0.56, 0.59);
  const wheels = [];
  for (const sx of [-0.75, 0.75]) {
    for (const sz of [-0.42, 0.42]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 16), M.woodDark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx, 0.26, sz);
      wheel.castShadow = true;
      g.add(wheel);
      const spokes = new THREE.Group();
      spokes.position.set(sx, 0.26, sz);
      for (let k = 0; k < 6; k++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.44, 0.03), M.wood);
        sp.rotation.z = (k / 6) * Math.PI;
        spokes.add(sp);
      }
      g.add(spokes);
      wheels.push(spokes);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), M.bronzeDark);
      hub.rotation.z = Math.PI / 2; hub.position.set(sx, 0.26, sz); g.add(hub);
    }
  }
  // cabinet shell with a real proscenium opening (front z+)
  // aperture: 1.3 wide x 0.62 tall, stage floor at y 1.0
  box(g, wood, 1.75, 0.41, 1.1, 0, 0.795, 0);        // below stage
  box(g, wood, 1.75, 0.27, 1.1, 0, 1.755, 0);        // above stage
  box(g, wood, 0.225, 1.3, 1.1, -0.7625, 1.24, 0);   // left post
  box(g, wood, 0.225, 1.3, 1.1, 0.7625, 1.24, 0);    // right post
  box(g, wood, 1.3, 0.62, 0.08, 0, 1.31, -0.51);     // interior back wall
  box(g, dark, 1.3, 0.04, 1.06, 0, 0.98, -0.03);     // stage floor
  // proscenium trim
  box(g, M.gold, 1.6, 0.07, 0.09, 0, 1.655, 0.53);
  box(g, M.gold, 0.07, 0.66, 0.09, -0.72, 1.31, 0.53);
  box(g, M.gold, 0.07, 0.66, 0.09, 0.72, 1.31, 0.53);
  // velvet apron band under the stage lip
  box(g, M.cloth, 1.34, 0.055, 0.02, 0, 0.968, 0.552);
  // guild medallion above the aperture
  const med = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 24), M.gold);
  med.rotation.x = Math.PI / 2; med.position.set(0, 1.76, 0.556); g.add(med);
  const medRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.008, 6, 24), M.bronzeDark);
  medRing.position.set(0, 1.76, 0.558); g.add(medRing);
  // painted backdrop at the back of the stage
  const backTex = texFromCanvas(backdropTexture(71));
  const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.85 });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.58), backMat);
  backdrop.position.set(0, 1.31, -0.46);
  g.add(backdrop);
  // stage practical: warm light inside the aperture so puppets read
  const stageInner = new THREE.PointLight(0xffb070, 3.2, 2.4, 2);
  stageInner.position.set(0, 1.5, 0.28); g.add(stageInner);
  // lift the under-stage cart so it doesn't read as a black void
  const cartGlow = new THREE.PointLight(0xff9a58, 1.6, 3.2, 2);
  cartGlow.position.set(0.1, 0.6, 1.05); g.add(cartGlow);
  // curtains with pleated cloth
  const pleatCv = document.createElement('canvas'); pleatCv.width = 128; pleatCv.height = 128;
  const pctx = pleatCv.getContext('2d');
  pctx.fillStyle = '#7a2c1c'; pctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 8) {
    const g0 = pctx.createLinearGradient(x, 0, x + 8, 0);
    g0.addColorStop(0, 'rgba(30,8,5,0.5)'); g0.addColorStop(0.45, 'rgba(186,78,48,0.55)'); g0.addColorStop(1, 'rgba(30,8,5,0.5)');
    pctx.fillStyle = g0; pctx.fillRect(x, 0, 8, 128);
  }
  const pleatTex = new THREE.CanvasTexture(pleatCv);
  pleatTex.colorSpace = THREE.SRGBColorSpace;
  pleatTex.wrapS = pleatTex.wrapT = THREE.RepeatWrapping;
  const curtainMat = new THREE.MeshStandardMaterial({ map: pleatTex, color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide });
  const curtL = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.6, 8, 1), curtainMat);
  const curtR = curtL.clone();
  const cLPos = curtL.geometry.attributes.position;
  for (let i = 0; i < cLPos.count; i++) cLPos.setZ(i, Math.sin(cLPos.getY(i) * 24) * 0.02);
  curtL.geometry.computeVertexNormals();
  curtL.position.set(-0.46, 1.31, 0.57);
  curtR.position.set(0.46, 1.31, 0.57);
  g.add(curtL, curtR);
  // puppets
  const puppets = [];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.07, 0.24, 8), M.cloth);
    body.position.y = 0.12; p.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), M.bronzeDark);
    head.position.y = 0.28; p.add(head);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 5), M.bronzeDark);
      arm.position.set(sx * 0.06, 0.18, 0); arm.rotation.z = sx * 0.7; p.add(arm);
    }
    p.position.set(-0.4 + i * 0.4, 1, 0.3);
    p.userData = { base: -0.4 + i * 0.4, ph: i * 1.9 };
    g.add(p); puppets.push(p);
  }
  // peg drum on right side (visible cutaway)
  const drum = new THREE.Group();
  drum.position.set(0.98, 0.98, 0.05);
  const drumMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 18), M.bronzeDark);
  drum.add(drumMesh);
  for (let i = 0; i < 8; i++) {
    const peg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.22), M.wood);
    const a = (i / 8) * Math.PI * 2;
    peg.position.set(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17);
    peg.rotation.y = -a;
    drum.add(peg);
  }
  const drumAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), M.bronze);
  drum.add(drumAxle);
  // side panel cutaway frame
  box(g, wood, 0.06, 0.9, 1.0, 0.9, 1.1, 0.05);
  g.add(drum);
  // weight channel
  const weight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), M.limestoneDark);
  weight.position.set(0.99, 1.65, 0.05);
  g.add(weight);
  const wRope = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 5), new THREE.MeshStandardMaterial({ color: 0x8a7048 }));
  wRope.position.set(0.99, 2.05, 0.05); g.add(wRope);
  const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.06, 0.3, 14, 1, true), M.bronzeDark);
  hopper.position.set(0.99, 2.15, 0.05); g.add(hopper);
  const grain = makeParticles({
    count: 50, box: [0.12, 0.5, 0.12], origin: [0.99, 1.9, 0.05], color: 0xd8c08a,
    size: 1.4, speed: 0.5, opacity: 0.6, seed: 55, drift: 0.01, additive: false,
  });
  g.add(grain.points);
  // thunder drum under stage, visible through the open cart front
  const thun = new THREE.Group();
  thun.position.set(0, 0.14, 0.12);
  const drum2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 18), M.bronzeDark);
  drum2.rotation.z = Math.PI / 2; thun.add(drum2);
  for (const bx of [-0.15, 0.15]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.012, 6, 24), M.gold);
    ring.rotation.y = Math.PI / 2; ring.position.x = bx; thun.add(ring);
  }
  // balls rest ON the drum head and skitter as it turns
  const balls = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), M.bronze);
    b.position.set(-0.1 + i * 0.1, 0.285, 0);
    thun.add(b); balls.push(b);
  }
  // cutaway bars on cart front, leaving a clear window on the drum
  for (const bx of [-0.72, -0.44, 0.44, 0.72]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.03), M.woodDark);
    bar.position.set(bx, 0.42, 0.64); g.add(bar);
  }
  g.add(thun);
  // cloth awning above
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.03, 1.3), curtainMat);
  awning.position.set(0, 2.0, 0.1); g.add(awning);
  // footlights along the stage lip
  for (let i = 0; i < 5; i++) {
    const fl = glowSprite('rgba(255,236,190,1)', 'rgba(255,176,90,0.5)');
    fl.position.set(-0.5 + i * 0.25, 0.995, 0.56);
    fl.scale.set(0.07, 0.05, 1);
    g.add(fl);
  }

  function update(t, shot, u) {
    grain.mat.uniforms.uTime.value = t;
    let stageMove = 0;
    if (shot === 'theatre-mechanism') stageMove = u * 0.4;
    if (shot === 'theatre-puppets') stageMove = 0.4 + u * 0.35;
    if (shot === 'theatre-moving' || shot === 'theatre-curtain') stageMove = 0.75 + u * 0.2;
    drum.rotation.y = stageMove * Math.PI * 2.2;
    weight.position.y = 1.65 - stageMove * 0.5;
    wRope.position.y = 2.05 - stageMove * 0.25;
    puppets.forEach((p, i) => {
      const sway = Math.sin(t * 2.2 + p.userData.ph) * 0.03;
      p.position.x = p.userData.base + Math.sin(stageMove * 4 + p.userData.ph) * 0.05;
      p.rotation.z = sway;
      p.rotation.y = Math.sin(t * 1.7 + i) * 0.2;
      p.visible = !(shot === 'theatre-curtain' && u > 0.4);
    });
    curtL.scale.x = shot === 'theatre-curtain' ? 1 + u * 2.6 : 1;
    curtR.scale.x = shot === 'theatre-curtain' ? 1 + u * 2.6 : 1;
    // thunder balls rest on the drum head and skitter as it turns
    const thunderOn = shot === 'theatre-thunder';
    cartGlow.intensity = thunderOn ? 3.6 : 1.6;
    drum2.rotation.x = thunderOn ? t * 1.7 : 0;
    for (let i = 0; i < balls.length; i++) {
      const p = (t * 1.15 + i * 0.31) % 1;
      if (thunderOn) {
        balls[i].position.set(-0.1 + i * 0.1 + Math.sin(t * 2.3 + i * 2.1) * 0.02, 0.285 + Math.abs(Math.sin(p * Math.PI * 2)) * 0.02, Math.cos(t * 1.9 + i) * 0.05);
      } else {
        balls[i].position.set(-0.1 + i * 0.1, 0.285, 0);
      }
      balls[i].visible = thunderOn;
    }
    // wheel spin
    wheels.forEach((w) => { w.rotation.y = stageMove * 9.0; });
  }
  return { group: g, update, drum, puppets, curtains: [curtL, curtR] };
}

function buildAeolipile(M) {
  const g = new THREE.Group();
  // table
  box(g, M.woodDark, 0.9, 0.08, 0.7, 0, 0.78, 0);
  for (const sx of [-0.38, 0.38]) for (const sz of [-0.28, 0.28]) box(g, M.woodDark, 0.06, 0.78, 0.06, sx, 0.39, sz);
  // fire bowl
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.14, 16, 1, true), M.bronzeDark);
  bowl.position.set(0, 0.9, 0); g.add(bowl);
  const emberBed = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 16), M.fire);
  emberBed.position.set(0, 0.88, 0); g.add(emberBed);
  const bowlRim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 24), M.bronze);
  bowlRim.rotation.x = Math.PI / 2; bowlRim.position.y = 0.97; g.add(bowlRim);
  const aeoEmberMat = new THREE.MeshStandardMaterial({ color: 0x3a1d0c, roughness: 0.95, emissive: 0xff5a14, emissiveIntensity: 0.55 });
  for (const [ex, ez, er] of [[-0.07, 0.03, 0.03], [0.05, -0.04, 0.036], [0.0, 0.08, 0.024], [0.08, 0.06, 0.022]]) {
    const ch = new THREE.Mesh(new THREE.DodecahedronGeometry(er, 0), aeoEmberMat);
    ch.position.set(ex, 0.9, ez); g.add(ch);
  }
  const flame = flameSprite(0.42, 0.66);
  flame.position.set(0, 1.05, 0); g.add(flame);
  const fLight = new THREE.PointLight(0xff8a3c, 1.8, 3, 2);
  fLight.position.set(0, 1.1, 0.1); g.add(fLight);
  // supports
  for (const sx of [-0.3, 0.3]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.5, 8), M.bronze);
    post.position.set(sx, 1.2, 0); g.add(post);
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 8), M.bronze);
  axle.rotation.z = Math.PI / 2; axle.position.set(0, 1.42, 0); g.add(axle);
  // sphere
  const spin = new THREE.Group();
  spin.position.set(0, 1.42, 0);
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 16), M.bronze.clone());
  spin.add(sphere);
  // bent tubes
  for (const sx of [-1, 1]) {
    const pts = [
      new THREE.Vector3(0, 0.05 * sx, 0),
      new THREE.Vector3(0.22 * sx, 0.1, 0),
      new THREE.Vector3(0.3 * sx, 0.24, 0.02),
      new THREE.Vector3(0.36 * sx, 0.26, 0.05),
    ];
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.022, 8, false), M.bronzeDark);
    spin.add(tube);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12), M.bronzeDark);
  hub.rotation.z = Math.PI / 2; spin.add(hub);
  g.add(spin);
  // steam
  const steam = makeParticles({
    count: 60, box: [0.9, 0.6, 0.6], origin: [0, 1.7, 0], color: 0xd8ecf0,
    size: 3.2, speed: 0.22, opacity: 0.30, seed: 66, drift: 0.12,
  });
  g.add(steam.points);

  function update(t, shot, u) {
    const active = shot === 'aeolipile';
    steam.mat.uniforms.uTime.value = t;
    steam.mat.uniforms.uOpacity.value = active ? 0.34 : 0.10;
    spin.rotation.x = active ? u * Math.PI * 14 + t * 2.5 : t * 0.25;
    flame.material.opacity = 0.5 + 0.35 * Math.sin(t * 14.1);
    fLight.intensity = 1.6 + 0.7 * Math.sin(t * 17.3);
    emberBed.material.emissiveIntensity = 1.2 + 0.5 * Math.sin(t * 9.1);
  }
  return { group: g, update, spin };
}

function buildMockup(M) {
  const g = new THREE.Group();
  const wood = M.wood.clone(); wood.color.setHex(0x9a6a3c);
  box(g, wood, 0.7, 0.05, 0.5, 0, 0.03, 0);
  // tiny vessel
  const v = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 14), M.bronze);
  v.position.set(-0.16, 0.18, 0); g.add(v);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.11, 12), M.water);
  w.position.set(-0.16, 0.12, 0); g.add(w);
  // pipe
  const p = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 16, Math.PI / 2), M.bronze);
  p.position.set(-0.04, 0.3, 0); p.rotation.z = -0.2; g.add(p);
  // tiny bucket
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 12, 1, true), M.bronze);
  b.position.set(0.16, 0.26, 0); g.add(b);
  // tiny door frame
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.34, 0.025), wood);
    post.position.set(0.42 + sx * 0.12, 0.19, 0.08); g.add(post);
  }
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.012), wood);
  panel.position.set(0.42, 0.18, 0.1); g.add(panel);
  const fire = flameSprite(0.13, 0.19);
  fire.position.set(-0.16, 0.37, 0); g.add(fire);
  function update(t, shot) {
    fire.material.opacity = 0.4 + 0.3 * Math.sin(t * 12.3);
    panel.rotation.y = Math.sin(t * 0.7) * 0.12;
  }
  return { group: g, update };
}

/* ══════════════════════════════════════════════════════════
   MUSEUM
   ══════════════════════════════════════════════════════════ */

export function buildMuseum(M) {
  const g = new THREE.Group();
  const floorTex = texFromCanvas(makeMarbleTexture(23), { repeat: [5, 5] });
  const floor = new THREE.MeshStandardMaterial({ map: floorTex, color: 0x2a2620, roughness: 0.22, metalness: 0.25 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x080808, roughness: 0.9 });
  const plinthMat = new THREE.MeshStandardMaterial({ map: texFromCanvas(makeMarbleTexture(25), { repeat: [1, 1] }), color: 0xb6aa93, roughness: 0.4 });
  const glass = M.glass.clone();
  glass.opacity = 0.032;
  const bronze = M.bronze.clone();

  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floor);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  box(g, wallMat, 16, 7, 0.4, 0, 3.5, -6.5);
  box(g, wallMat, 0.4, 7, 14, -7, 3.5, 0);
  box(g, wallMat, 0.4, 7, 14, 7, 3.5, 0);
  box(g, wallMat, 16, 0.4, 14, 0, 7.1, 0);
  // faint wall panels
  for (let i = -2; i <= 2; i++) {
    box(g, new THREE.MeshStandardMaterial({ color: 0x191919, roughness: 0.9 }), 2.4, 4.4, 0.1, i * 2.8, 3.2, -6.28);
  }

  /* plinth + vitrine */
  const plinth = new THREE.Group();
  plinth.position.set(0, 0, 0);
  box(plinth, plinthMat, 1.5, 0.16, 1.5, 0, 0.08, 0);
  box(plinth, plinthMat, 1.15, 1.0, 1.15, 0, 0.66, 0);
  box(plinth, plinthMat, 1.5, 0.08, 1.5, 0, 1.2, 0);
  // label plate
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.26), new THREE.MeshStandardMaterial({ map: texFromCanvas(labelPlateTexture(['HERON', 'PNEUMATICS'])), roughness: 0.55, metalness: 0.4 }));
  plate.position.set(0, 0.78, 0.581); plinth.add(plate);
  g.add(plinth);

  const caseGrp = new THREE.Group();
  caseGrp.position.set(0, 1.24, 0);
  const gl = (w, h, d, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass);
    m.position.set(x, y, z); m.rotation.y = ry; caseGrp.add(m);
  };
  gl(1.55, 1.15, 0, 0, 0.62, 0.78);
  gl(1.55, 1.15, 0, 0, 0.62, -0.78, Math.PI);
  gl(1.58, 1.15, 0, 0.79, 0.62, 0, -Math.PI / 2);
  gl(1.58, 1.15, 0, -0.79, 0.62, 0, Math.PI / 2);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.56), glass);
  top.rotation.x = -Math.PI / 2; top.position.y = 1.2; caseGrp.add(top);
  for (const sx of [-0.79, 0.79]) for (const sz of [-0.78, 0.78]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.2, 0.02), bronze);
    e.position.set(sx, 0.6, sz); caseGrp.add(e);
  }
  for (const yy of [0.02, 1.18]) {
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.025, 0.025), bronze);
    f1.position.set(0, yy, 0.79); caseGrp.add(f1);
    const f2 = f1.clone(); f2.position.z = -0.79; caseGrp.add(f2);
    const f3 = f1.clone(); f3.rotation.y = Math.PI / 2; f3.position.set(0.79, yy, 0); caseGrp.add(f3);
    const f4 = f3.clone(); f4.position.x = -0.79; caseGrp.add(f4);
  }
  g.add(caseGrp);

  /* model inside case */
  const model = buildMechanism(M, { scale: 0.37, shadows: true, display: true });
  model.group.position.set(0, 1.245, -0.02);
  model.group.rotation.y = 0.5;
  g.add(model.group);
  model.setState({ fire: 0.28, water: 0.62, bucket: 0.55, door: 1, flow: 0, pressure: 0, pulley: 0.6 });

  /* side pedestals, wall diagrams and floor pools: read the hall as a gallery */
  const addPedestal = (x, z) => {
    box(g, plinthMat, 0.85, 0.12, 0.85, x, 0.06, z);
    box(g, plinthMat, 0.62, 1.0, 0.62, x, 0.56, z);
    box(g, plinthMat, 0.85, 0.07, 0.85, x, 1.1, z);
  };
  addPedestal(-3.1, -2.0); addPedestal(3.1, -1.6);
  // bronze gear
  const gear = new THREE.Group(); gear.position.set(-3.1, 1.47, -2.0); gear.rotation.z = 0.06;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 10, 28), M.bronze); gear.add(ring);
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.52, 0.05), M.bronzeDark);
    sp.rotation.z = (i / 8) * Math.PI; gear.add(sp);
  }
  const ghub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 12), M.bronzeDark);
  ghub.rotation.x = Math.PI / 2; gear.add(ghub);
  g.add(gear);
  // clay storage jar
  const clay = M.limestone.clone(); clay.color.setHex(0xa9663c); clay.roughness = 0.9;
  const am = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), clay);
  am.scale.y = 1.3; am.position.set(3.1, 1.44, -1.6); g.add(am);
  cyl(g, clay, 0.07, 0.1, 0.16, 3.1, 1.75, -1.6, 12);
  const alip = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 6, 14), clay);
  alip.rotation.x = Math.PI / 2; alip.position.set(3.1, 1.82, -1.6); g.add(alip);
  // backlit wall diagrams
  const panelKinds = ['vessels', 'coin', 'theatre'];
  for (let i = 0; i < 3; i++) {
    const tx = texFromCanvas(parchmentDiagram(120 + i, panelKinds[i]));
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.05), new THREE.MeshBasicMaterial({ map: tx, color: 0x8f8272 }));
    pm.position.set(-2.8 + i * 2.8, 3.9, -6.19); g.add(pm);
    box(g, new THREE.MeshStandardMaterial({ color: 0x14110d, roughness: 0.8 }), 1.82, 1.16, 0.05, -2.8 + i * 2.8, 3.9, -6.22);
  }
  // gallery floor light pools
  const poolTex = new THREE.CanvasTexture(glowTexture('rgba(255,226,184,0.9)', 'rgba(255,190,120,0.35)'));
  poolTex.colorSpace = THREE.SRGBColorSpace;
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const [px, pz, ps] of [[0, 0, 4.6], [-3.1, -2.0, 2.6], [3.1, -1.6, 2.6]]) {
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(ps, ps), poolMat);
    pool.rotation.x = -Math.PI / 2; pool.position.set(px, 0.012, pz); g.add(pool);
  }
  const sideA = new THREE.SpotLight(0xffd8ac, 12, 7, 0.5, 0.8, 2);
  sideA.position.set(-2.0, 4.2, 0.6); sideA.target.position.set(-3.1, 1.4, -2.0);
  g.add(sideA, sideA.target);
  const sideB = new THREE.SpotLight(0xffd8ac, 12, 7, 0.5, 0.8, 2);
  sideB.position.set(2.2, 4.0, 0.8); sideB.target.position.set(3.1, 1.5, -1.6);
  g.add(sideB, sideB.target);

  /* dust in beam */
  const dust = makeParticles({
    count: 140, box: [4.2, 4.4, 4.2], origin: [0, 3.1, 0], color: 0xffe6c0,
    size: 1.6, speed: 0.02, opacity: 0.26, seed: 77, drift: 0.3,
  });
  g.add(dust.points);

  /* lighting */
  const hemi = new THREE.HemisphereLight(0x2c3644, 0x0a0a0a, 0.22);
  g.add(hemi);
  const key = new THREE.SpotLight(0xffe2b8, 78, 16, 0.34, 0.8, 2);
  key.position.set(2.4, 4.8, 3.0);
  key.target.position.set(0, 1.7, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.01;
  g.add(key, key.target);
  const rim = new THREE.SpotLight(0x6d8aa8, 16, 14, 0.5, 0.85, 2);
  rim.position.set(-3.4, 3.4, -3.4);
  rim.target.position.set(0, 1.8, 0);
  g.add(rim, rim.target);
  const fill = new THREE.DirectionalLight(0x3a4658, 0.14);
  const caseFront = new THREE.PointLight(0xffd0a2, 15, 7, 2);
  caseFront.position.set(1.9, 2.4, 2.6);
  g.add(caseFront);
  fill.position.set(4, 3, 6); g.add(fill);

  function update(t, shot = '') {
    dust.mat.uniforms.uTime.value = t;
    model.update(t, 0);
    model.group.rotation.y = 0.5 + Math.sin(t * 0.12) * 0.06;
    key.intensity = 53 + 1.6 * Math.sin(t * 0.7);
    key.position.x = 2.4 + Math.sin(t * 0.6) * 1.15;
    poolMat.opacity = 0.15;
    sideA.intensity = 12;
    sideB.intensity = 12;
  }

  g.visible = false;
  return { group: g, update, model };
}

/* helpers used above */
function easeIn(x) { return x * x * x; }
