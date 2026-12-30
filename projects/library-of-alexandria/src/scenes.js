import * as THREE from 'three';
import {
  rng, smooth, clamp, canvas2d, texFromCanvas,
  makeStoneTexture, makeMarbleTexture, makePapyrusTexture,
  makeStreakTexture, makeFacadeTexture, makeEarthTexture,
  glowTexture, makeColumnGeoms,
} from './lib.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function box(parent, mat, w, h, d, x, y, z, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = receive;
  parent.add(m);
  return m;
}

export function buildScenes(scene, world) {
  const marble = new THREE.MeshStandardMaterial({
    map: texFromCanvas(makeMarbleTexture(31), { repeat: [8, 14] }), roughness: 0.78, metalness: 0.0, color: 0xa2947c,
  });
  const marblePlain = new THREE.MeshStandardMaterial({
    map: texFromCanvas(makeMarbleTexture(33), { repeat: [1, 3] }), roughness: 0.6, color: 0xd3c2a2,
  });
  const stoneWall = new THREE.MeshStandardMaterial({
    map: texFromCanvas(makeStoneTexture(13, [206, 178, 138]), { repeat: [4, 2] }), roughness: 0.92, color: 0xd8c8ac,
  });
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3323, roughness: 0.86 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x2e2015, roughness: 0.9 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x9c6f3b, roughness: 0.34, metalness: 0.85 });
  const papyrusMat = new THREE.MeshStandardMaterial({
    map: texFromCanvas(makePapyrusTexture(3), { repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping }),
    roughness: 0.96, side: THREE.DoubleSide, color: 0xf2e2c0,
  });
  const scrollMat = new THREE.MeshStandardMaterial({ color: 0xbe9a69, roughness: 0.96 });
  const figureMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x9a7452, roughness: 0.88 });
  const robeCols = [0xa89074, 0x96805f, 0x8a7458, 0xb09877, 0x9c8668];

  const groups = {};
  for (const k of ['hall', 'math', 'globe', 'study', 'memory', 'scrollhall', 'modern', 'credits']) {
    groups[k] = new THREE.Group();
    groups[k].visible = false;
    scene.add(groups[k]);
  }

  /* ══════════════════════ HALL ══════════════════════ */
  const H = groups.hall;
  H.add(new THREE.HemisphereLight(0xffe2bc, 0x241a10, 0.36));
  box(H, marble, 32, 0.6, 54, 0, -0.3, 0, false, true);

  for (const sx of [-1, 1]) {
    box(H, stoneWall, 0.8, 4.6, 54, sx * 16.2, 2.3, 0);
    box(H, stoneWall, 0.8, 1.8, 54, sx * 16.2, 9.5, 0);
    for (let z = -25; z <= 25; z += 6.6) box(H, stoneWall, 0.8, 3.2, 1.7, sx * 16.2, 6.8, z);
  }
  box(H, stoneWall, 32, 10.4, 0.9, 0, 5.2, -27.45);
  box(H, stoneWall, 13, 10.4, 0.9, -9.5, 5.2, 27.45);
  box(H, stoneWall, 13, 10.4, 0.9, 9.5, 5.2, 27.45);
  box(H, stoneWall, 6, 5.8, 0.9, 0, 7.5, 27.45);
  box(H, woodDark, 32, 0.5, 54, 0, 10.65, 0, false, false);
  for (let z = -25; z <= 25; z += 4) box(H, wood, 32, 0.4, 0.55, 0, 10.32, z, false, false);

  const colGeoms = makeColumnGeoms(7);
  for (const sx of [-10, 10]) {
    for (let z = -22.5; z <= 22.5; z += 7.5) {
      const base = new THREE.Mesh(colGeoms.base, marblePlain);
      const shaft = new THREE.Mesh(colGeoms.shaft, marblePlain);
      const cap = new THREE.Mesh(colGeoms.cap, marblePlain);
      base.position.set(sx, 0, z); shaft.position.set(sx, 0, z); cap.position.set(sx, 0, z);
      base.castShadow = shaft.castShadow = cap.castShadow = true;
      H.add(base, shaft, cap);
    }
    box(H, marblePlain, 0.9, 0.6, 50, sx, 7.3, 0);
  }

  // wall racks
  const rackZ = [];
  for (let z = -22.9; z <= 22.9; z += 4.4) rackZ.push(z);
  const scrollGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.5, 7, 1);
  scrollGeo.rotateZ(Math.PI / 2);
  const perRack = 5 * 10;
  const scrolls = new THREE.InstancedMesh(scrollGeo, scrollMat, rackZ.length * 2 * perRack + 620);
  scrolls.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const cScr = new THREE.Color();
  let si = 0;
  const rkRng = rng(91);
  for (const sx of [-1, 1]) {
    for (const z of rackZ) {
      if (Math.abs(z) > 23) continue;
      const x = sx * 15.0;
      box(H, woodDark, 0.55, 3.7, 4.05, x, 1.85, z);
      for (let s = 0; s < 5; s++) {
        box(H, wood, 0.62, 0.07, 4.1, x, 0.55 + s * 0.72, z);
        for (let i = 0; i < 10; i++) {
          p.set(x - sx * 0.31, 0.72 + s * 0.72, z - 1.75 + i * 0.39 + (rkRng() - 0.5) * 0.06);
          q.setFromEuler(new THREE.Euler(0, (rkRng() - 0.5) * 0.12, 0));
          m4.compose(p, q, sc);
          scrolls.setMatrixAt(si, m4);
          cScr.setHSL(0.11, 0.24 + rkRng() * 0.12, 0.62 + rkRng() * 0.14);
          scrolls.setColorAt(si, cScr);
          si++;
        }
      }
    }
  }
  // cabinet wall on the end of the hall
  for (const bx of [-8.4, 0, 8.4]) {
    box(H, woodDark, 7.6, 6.2, 0.9, bx, 3.1, -26.9);
    for (let s = 0; s < 6; s++) {
      box(H, wood, 7.8, 0.08, 1.05, bx, 0.8 + s * 0.95, -26.85);
      for (let i = 0; i < 12; i++) {
        p.set(bx - 3.5 + i * 0.62, 0.95 + s * 0.95, -26.4);
        q.setFromEuler(new THREE.Euler(0, 0, 0));
        m4.compose(p, q, sc.set(0.9, 0.9, 0.9));
        scrolls.setMatrixAt(si, m4);
        cScr.setHSL(0.11, 0.26, 0.58 + rkRng() * 0.14);
        scrolls.setColorAt(si, cScr);
        si++;
      }
    }
  }
  // free-standing double-sided racks forming an aisle
  for (const sx of [-1, 1]) {
    for (let z = -16; z <= -7; z += 3) {
      const x = sx * 4.4;
      box(H, woodDark, 0.62, 3.7, 2.5, x, 1.85, z);
      for (let s = 0; s < 5; s++) {
        box(H, wood, 0.7, 0.07, 2.55, x, 0.55 + s * 0.72, z);
        for (const face of [-1, 1]) {
          for (let i = 0; i < 5; i++) {
            p.set(x + face * 0.33, 0.72 + s * 0.72, z - 0.95 + i * 0.48 + (rkRng() - 0.5) * 0.05);
            q.setFromEuler(new THREE.Euler(0, Math.PI / 2 + (rkRng() - 0.5) * 0.1, 0));
            m4.compose(p, q, sc.set(1, 1, 1));
            scrolls.setMatrixAt(si, m4);
            cScr.setHSL(0.11, 0.24 + rkRng() * 0.12, 0.55 + rkRng() * 0.14);
            scrolls.setColorAt(si, cScr);
            si++;
          }
        }
      }
    }
  }
  scrolls.count = si;
  scrolls.castShadow = true;
  if (scrolls.instanceColor) scrolls.instanceColor.needsUpdate = true;
  H.add(scrolls);

  // desks + figures
  const deskSpots = [[-6.2, 3.9], [-6.2, -9], [-6.2, 17], [6.2, -16], [6.2, 8], [6.2, 24], [-6.2, 27]];
  const seatRng = rng(55);
  let macroDesk = null;
  deskSpots.forEach(([dx, dz], di) => {
    const g = new THREE.Group();
    g.position.set(dx, 0, dz);
    box(g, wood, 1.75, 0.1, 1.0, 0, 0.8, 0);
    for (const [lx, lz] of [[-0.78, -0.4], [0.78, -0.4], [-0.78, 0.4], [0.78, 0.4]]) {
      box(g, wood, 0.09, 0.78, 0.09, lx, 0.39, lz);
    }
    // copyist
    const fm = figureMat(robeCols[di % robeCols.length]);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.52, 4, 8), fm);
    torso.position.set(0.02, 0.82, -0.78); torso.rotation.x = -0.22;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), skinMat);
    head.position.set(0.02, 1.28, -0.88);
    const shoulder = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.34, 4, 8), fm);
    shoulder.rotation.z = Math.PI / 2; shoulder.position.set(0.02, 1.13, -0.82); shoulder.rotation.x = -0.22;
    g.add(torso, head, shoulder);
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.38, 4, 6), fm);
      arm.position.set(0.02 + s * 0.22, 1.02, -0.66);
      arm.rotation.set(-0.85, 0, s * 0.18);
      g.add(arm);
    }
    // scrolls + ink
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.46, 7), scrollMat);
    roll.rotation.z = Math.PI / 2; roll.position.set(-0.35, 0.87, -0.1); roll.rotation.y = 0.3;
    const roll2 = roll.clone(); roll2.position.set(0.55, 0.87, -0.34); roll2.scale.set(0.8, 0.9, 0.8);
    const ink = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.09, 10), woodDark);
    ink.position.set(0.15, 0.9, -0.35);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), papyrusMat);
    sheet.rotation.x = -Math.PI / 2 + 0.02; sheet.position.set(-0.05, 0.86, 0.05);
    g.add(roll, roll2, ink, sheet);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    roll.castShadow = roll2.castShadow = false;
    H.add(g);
    if (dx === -6.2 && dz === 3.9) macroDesk = g;
  });

  // the scroll that unrolls in macro shot
  const unroll = { reveal: 0 };
  if (macroDesk) {
    const top = 0.87;
    const sheetMat = papyrusMat.clone();
    sheetMat.map = texFromCanvas(makePapyrusTexture(5), { wrap: THREE.ClampToEdgeWrapping });
    sheetMat.color.setHex(0xfff0d0);
    sheetMat.emissive = new THREE.Color(0x241503);
    sheetMat.emissiveIntensity = 0.55;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.5), sheetMat);
    sheet.rotation.x = -Math.PI / 2;
    sheet.position.set(-0.06, top + 0.004, 0.05);
    macroDesk.add(sheet);
    const rollA = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.52, 24), scrollMat);
    const rollB = rollA.clone();
    rollA.rotation.z = Math.PI / 2; rollB.rotation.z = Math.PI / 2;
    rollA.position.y = rollB.position.y = top + 0.03;
    rollA.position.z = rollB.position.z = 0.05;
    macroDesk.add(rollA, rollB);
    const readLamp = new THREE.PointLight(0xffd7a0, 10, 4.5, 2);
    readLamp.position.set(0.4, 1.7, 0.5);
    macroDesk.add(readLamp);
    unroll.sheet = sheet; unroll.rollA = rollA; unroll.rollB = rollB;
    // standing scholars nearby
    for (let k = 0; k < 3; k++) {
      const sg = new THREE.Group();
      sg.position.set(-8.6 + k * 1.15, 0, 1.2 - k * 1.4);
      const fm = figureMat(robeCols[(k + 2) % robeCols.length]);
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.72, 4, 8), fm);
      torso.position.y = 1.02;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), skinMat);
      head.position.y = 1.62;
      const shoulder = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.3, 4, 8), fm);
      shoulder.rotation.z = Math.PI / 2; shoulder.position.y = 1.38;
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 7), scrollMat);
      roll.rotation.set(0, 0.5, 1.1); roll.position.set(-0.22, 1.2, -0.12);
      sg.add(torso, head, shoulder, roll);
      for (const s of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.36, 4, 6), fm);
        arm.position.set(s * 0.2, 1.06, -0.05);
        arm.rotation.set(0.12, 0, s * 0.14);
        sg.add(arm);
      }
      sg.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      H.add(sg);
    }
  }

  // lamps
  const lampGlowTex = texFromCanvas(glowTexture(), { wrap: THREE.ClampToEdgeWrapping });
  for (const z of [-14, 0, 14]) {
    box(H, bronze, 0.04, 1.0, 0.04, 0, 9.7, z, false, false);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), bronze);
    bowl.rotation.x = Math.PI; bowl.position.set(0, 9.15, z);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({
      map: lampGlowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9,
    }));
    flame.scale.setScalar(1.3); flame.position.set(0, 9.15, z);
    const pl = new THREE.PointLight(0xffb26b, 46, 24, 2);
    pl.position.set(0, 8.6, z);
    H.add(bowl, flame, pl);
  }
  H.add(new THREE.PointLight(0xffcf9e, 30, 40, 2).translateY(8));

  // sun shafts through the +x clerestory
  const streak = texFromCanvas(makeStreakTexture(), { wrap: THREE.ClampToEdgeWrapping });
  const dir = world.sunDir.clone().normalize();
  const sunQ = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir);
  const shaftMat = new THREE.MeshBasicMaterial({
    map: streak, transparent: true, opacity: 0.105, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, color: 0xffd9a8, fog: false,
  });
  for (let z = -25; z <= 25; z += 6.6) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 26), shaftMat);
    m.position.copy(V3(14.8, 8.2, z)).addScaledVector(dir, -13);
    m.quaternion.copy(sunQ);
    H.add(m);
    const patch = new THREE.Sprite(new THREE.SpriteMaterial({
      map: lampGlowTex, transparent: true, opacity: 0.03, blending: THREE.AdditiveBlending,
      depthWrite: false, color: 0xffc887, fog: false,
    }));
    patch.position.copy(V3(14.8, 0.12, z)).addScaledVector(dir, -26);
    patch.scale.set(9, 5, 1);
    H.add(patch);
  }

  // dust
  const DN = 700;
  const dustRng = rng(12);
  const dustPos = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) {
    dustPos[i * 3] = -15 + dustRng() * 30;
    dustPos[i * 3 + 1] = 0.5 + dustRng() * 8.5;
    dustPos[i * 3 + 2] = -26 + dustRng() * 52;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xffe2b4, size: 0.045, transparent: true, opacity: 0.5,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
  }));
  dust.frustumCulled = false;
  H.add(dust);

  function updateHall(t) {
    if (!H.visible) return;
    const p = smooth(30.5, 34.0, t);
    unroll.reveal = p;
    if (unroll.sheet) {
      const scx = 0.06 + p * 0.94;
      unroll.sheet.scale.x = scx;
      unroll.sheet.position.x = -0.66 + scx * 0.62;
      unroll.rollA.position.x = -0.66;
      unroll.rollB.position.x = -0.66 + scx * 1.24;
    }
    const pos = dustGeo.attributes.position;
    for (let i = 0; i < DN; i++) {
      const bx = dustPos[i * 3], by = dustPos[i * 3 + 1], bz = dustPos[i * 3 + 2];
      pos.setX(i, bx + Math.sin(t * 0.16 + i) * 0.22);
      pos.setY(i, by + Math.sin(t * 0.11 + i * 1.7) * 0.18);
      pos.setZ(i, bz + Math.cos(t * 0.13 + i * 0.7) * 0.18);
    }
    pos.needsUpdate = true;
  }

  /* ══════════════════════ MATH ══════════════════════ */
  const M = groups.math;
  M.add(new THREE.HemisphereLight(0x9fb4c8, 0x120d08, 0.25));
  const mathWall = new THREE.Mesh(new THREE.BoxGeometry(16, 11, 0.7), new THREE.MeshStandardMaterial({
    map: texFromCanvas(makeStoneTexture(17, [72, 64, 54]), { repeat: [4, 3] }), roughness: 0.95,
  }));
  mathWall.position.set(0, 5, -1.6); mathWall.receiveShadow = true;
  M.add(mathWall);
  box(M, woodDark, 16, 0.4, 7, 0, -0.2, 2);
  const dCanvas = canvas2d(1024, 1024);
  const dBg = canvas2d(1024, 1024);
  {
    const r = rng(23), ctx = dBg.ctx;
    ctx.fillStyle = '#161310'; ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 90; i++) {
      const x = r() * 1024, y = r() * 1024, s = 30 + r() * 160;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, s);
      gr.addColorStop(0, r() > 0.5 ? 'rgba(58,50,40,0.35)' : 'rgba(8,7,6,0.4)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, 1024, 1024);
    }
  }
  const dTex = new THREE.CanvasTexture(dCanvas.c);
  dTex.colorSpace = THREE.SRGBColorSpace;
  const dMat = new THREE.MeshStandardMaterial({
    map: dTex, emissive: 0xffc678, emissiveMap: dTex, emissiveIntensity: 0.42,
    roughness: 0.85, metalness: 0.0,
  });
  const dPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), dMat);
  dPlane.position.set(0, 2.9, 0);
  dPlane.rotation.x = -0.06;
  M.add(dPlane);
  const mathKey = new THREE.PointLight(0xffd2a0, 30, 16, 2);
  mathKey.position.set(2.6, 4.8, 4.2);
  M.add(mathKey);
  const wallWash = new THREE.PointLight(0xffb87e, 16, 18, 2);
  wallWash.position.set(-3.6, 3.4, 2.4);
  M.add(wallWash);
  // foreground table, out of focus
  box(M, wood, 2.6, 0.09, 1.2, 0.2, 0.82, 4.9);
  for (const [lx, lz] of [[-1.0, -0.45], [1.4, -0.45], [-1.0, 0.45], [1.4, 0.45]]) {
    box(M, wood, 0.1, 0.8, 0.1, 0.2 + lx, 0.4, 4.9 + lz);
  }
  const fgRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 7), scrollMat);
  fgRoll.rotation.set(0, 0.4, Math.PI / 2);
  fgRoll.position.set(0.2, 0.92, 4.95);
  M.add(fgRoll);
  const fgSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), papyrusMat);
  fgSheet.rotation.x = -Math.PI / 2;
  fgSheet.position.set(-0.4, 0.875, 4.8);
  M.add(fgSheet);

  const O = [512, 640], RR = 300, A = [512, 340], B = [212, 640], Cc = [812, 640];
  function drawMath(t) {
    const ctx = dCanvas.ctx;
    ctx.drawImage(dBg.c, 0, 0);
    const eased = (a, b) => smooth(a, b, t);
    const p0 = eased(38.35, 39.1);
    const p1 = eased(39.0, 39.9);
    const p2 = eased(39.85, 40.7);
    const p3 = eased(40.65, 41.45);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(246,215,160,0.92)';
    ctx.shadowColor = 'rgba(255,196,110,0.8)';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 5;
    if (p0 > 0) {
      ctx.beginPath(); ctx.arc(O[0], O[1], RR, -Math.PI / 2, -Math.PI / 2 + p0 * Math.PI * 2); ctx.stroke();
    }
    if (p1 > 0) {
      const lines = [[A, B], [B, Cc], [Cc, A]];
      ctx.beginPath();
      lines.forEach(([u, v], i) => {
        const q0 = clamp(p1 * 3 - i, 0, 1);
        if (q0 <= 0) return;
        ctx.moveTo(u[0], u[1]);
        ctx.lineTo(u[0] + (v[0] - u[0]) * q0, u[1] + (v[1] - u[1]) * q0);
      });
      ctx.stroke();
    }
    if (p2 > 0) {
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(O[0], O[1]);
      ctx.lineTo(O[0] + (A[0] - O[0]) * p2, O[1] + (A[1] - O[1]) * p2);
      ctx.stroke();
    }
    if (p3 > 0) {
      ctx.shadowBlur = 10;
      ctx.fillStyle = 'rgba(250,226,184,' + (0.9 * p3).toFixed(2) + ')';
      ctx.font = 'italic 44px "Times New Roman", serif';
      ctx.fillText('Α', A[0] - 12, A[1] - 26);
      ctx.fillText('Β', B[0] - 56, B[1] + 4);
      ctx.fillText('Γ', Cc[0] + 22, Cc[1] + 4);
      ctx.fillText('Ο', O[0] + 14, O[1] - 16);
    }
    ctx.shadowBlur = 0;
    dTex.needsUpdate = true;
  }

  /* ══════════════════════ GLOBE ══════════════════════ */
  const G = groups.globe;
  G.add(new THREE.HemisphereLight(0x8aa0b8, 0x100b08, 0.3));
  const backdrop = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({
    color: 0x080706, side: THREE.BackSide, fog: false,
  }));
  G.add(backdrop);
  const earthTex = texFromCanvas(makeEarthTexture(), { repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1.6, 64, 48), new THREE.MeshStandardMaterial({
    map: earthTex, roughness: 0.86, metalness: 0.0, color: 0xffffff,
  }));
  globe.position.y = 1.85;
  G.add(globe);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.018, 8, 96), bronze);
  ring.position.y = 1.85;
  ring.rotation.x = Math.PI / 2 - 0.35;
  G.add(ring);
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: lampGlowTex, color: 0xffd9a0, blending: THREE.AdditiveBlending, transparent: true,
    opacity: 0.95, depthWrite: false, fog: false,
  }));
  sunSprite.scale.setScalar(2.6); sunSprite.position.set(4.4, 3.2, 1.4);
  G.add(sunSprite);
  const sunL = new THREE.PointLight(0xffd9a8, 40, 30, 2);
  sunL.position.copy(sunSprite.position);
  G.add(sunL);

  const latlon = (lat, lon, r) => {
    const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180;
    return V3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th)).add(V3(0, 1.85, 0));
  };
  const pins = [];
  for (const [lat, lon] of [[31.2, 29.92], [24.09, 32.9]]) {
    const n = latlon(lat, lon, 1.6).sub(V3(0, 1.85, 0)).normalize();
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.34, 6), new THREE.MeshStandardMaterial({
      color: 0xffcf80, emissive: 0xff9a3c, emissiveIntensity: 1.2, roughness: 0.4,
    }));
    pin.position.copy(latlon(lat, lon, 1.68)).sub(V3(0, 1.85, 0));
    pin.quaternion.setFromUnitVectors(V3(0, 1, 0), n);
    globe.add(pin);
    pins.push(pin);
  }
  // glowing meridian arc between the two cities
  {
    const pts = [];
    for (let k = 0; k <= 40; k++) {
      const u = k / 40;
      pts.push(latlon(31.2 + (24.09 - 31.2) * u, 29.92 + (32.9 - 29.92) * u, 1.615).sub(V3(0, 1.85, 0)));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const arcMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.007, 5, false), new THREE.MeshBasicMaterial({
      color: 0xffcf8c, transparent: true, opacity: 0.9, fog: false,
    }));
    globe.add(arcMesh);
  }
  // turned wooden stand so the globe sits in the room
  const standMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 0.7, metalness: 0.05 });
  const standTop = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.5, 0.16, 24), standMat);
  standTop.position.y = 0.33;
  const standStem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.5, 16), standMat);
  standStem.position.y = 0.05;
  const standFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.86, 0.1, 24), standMat);
  standFoot.position.y = -0.2;
  G.add(standTop, standStem, standFoot);
  const rim = new THREE.PointLight(0x9fc4e8, 22, 9, 2);
  rim.position.set(-3.6, 4.1, -2.8);
  G.add(rim);
  const glint = new THREE.PointLight(0xffe6c0, 6, 4, 2);
  glint.position.set(2.2, 2.6, 2.6);
  G.add(glint);

  /* ══════════════════════ STUDY STILL-LIFE ══════════════════════ */
  const S = groups.study;
  S.add(new THREE.HemisphereLight(0xa8bcd0, 0x140e09, 0.25));
  const sBack = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({
    color: 0x17120d, side: THREE.BackSide, fog: false,
  }));
  S.add(sBack);
  const sWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshStandardMaterial({
    map: texFromCanvas(makeStoneTexture(41, [96, 82, 66]), { repeat: [3, 2] }), roughness: 0.95, color: 0x8f7c62,
  }));
  sWall.position.set(0, 3.6, -2.6); sWall.receiveShadow = true;
  S.add(sWall);
  const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texFromCanvas(glowTexture(), { wrap: THREE.ClampToEdgeWrapping }), color: 0xffc07a,
    blending: THREE.AdditiveBlending, transparent: true, opacity: 0.8, depthWrite: false, fog: false,
  }));
  lampGlow.scale.setScalar(1.4); lampGlow.position.set(-2.4, 3.3, -1.4);
  S.add(lampGlow);
  const lampL = new THREE.PointLight(0xffb877, 18, 9, 2);
  lampL.position.set(-2.4, 3.2, -1.2);
  S.add(lampL);
  box(S, wood, 4.2, 0.16, 2.5, 0, 0.95, 0);
  for (const [lx, lz] of [[-1.9, -1.05], [1.9, -1.05], [-1.9, 1.05], [1.9, 1.05]]) box(S, wood, 0.15, 0.95, 0.15, lx, 0.47, lz);
  const objs = new THREE.Group();
  objs.position.set(0, 1.03, 0);
  // astrolabe
  const astro = new THREE.Group();
  astro.position.set(0.62, 0.42, -0.3);
  astro.rotation.x = 0.3;
  for (const [r, tilt] of [[0.54, 0], [0.44, 0.5], [0.33, -0.7]]) {
    const tm = new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 8, 64), bronze);
    tm.rotation.y = tilt;
    astro.add(tm);
  }
  const astroPin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 6), bronze);
  astroPin.rotation.x = Math.PI / 2;
  astro.add(astroPin);
  objs.add(astro);
  // two open sheets with Greek text
  for (const [sx, sz, rot] of [[-0.55, 0.15, 0.08], [0.15, 0.28, -0.14]]) {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.56), papyrusMat);
    sh.rotation.set(-Math.PI / 2, 0, rot);
    sh.position.set(sx, 0.012, sz);
    objs.add(sh);
  }
  // scrolls
  for (let i = 0; i < 5; i++) {
    const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.05 + (i % 2) * 0.02, 0.05, 0.6, 7), scrollMat);
    rl.rotation.set(0, 0.25 + i * 0.4, Math.PI / 2 + (i % 2 ? 0.05 : 0));
    rl.position.set(-1.35 + (i % 3) * 0.24, 0.055 + Math.floor(i / 3) * 0.1, 0.55 - i * 0.06);
    objs.add(rl);
  }
  // dividers
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.62, 0.025), bronze);
    leg.position.set(-0.6, 0.32, 0.35); leg.rotation.z = s * 0.28; leg.position.x += s * 0.07;
    objs.add(leg);
  }
  // inkwell + wax tablet
  const iw = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.13, 12), woodDark);
  iw.position.set(-0.05, 0.07, 0.6);
  objs.add(iw);
  const wax = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.34), new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.7 }));
  wax.position.set(-0.05, 0.03, 0.62); wax.rotation.y = -0.2;
  objs.add(wax);
  objs.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  S.add(objs);
  const sKey = new THREE.PointLight(0xffcd96, 60, 14, 2);
  sKey.position.set(1.6, 2.8, 1.9);
  S.add(sKey);
  const sFill = new THREE.PointLight(0xffb27a, 22, 12, 2);
  sFill.position.set(-2.2, 2.2, 0.6);
  S.add(sFill);
  const sGlint = new THREE.PointLight(0xffe0b0, 9, 3.6, 2);
  sGlint.position.set(0.15, 1.85, 1.15);
  S.add(sGlint);

  /* ══════════════════════ MEMORY ══════════════════════ */
  const Y = groups.memory;
  Y.add(new THREE.HemisphereLight(0x8d9aae, 0x140d07, 0.5));
  Y.add(new THREE.Mesh(new THREE.SphereGeometry(46, 24, 16), new THREE.MeshBasicMaterial({
    color: 0x0b0907, side: THREE.BackSide, fog: false,
  })));
  const sheetMats = [];
  const sheetRng = rng(64);
  for (let i = 0; i < 11; i++) {
    const mat = new THREE.MeshStandardMaterial({
      map: texFromCanvas(makePapyrusTexture(40 + i), { wrap: THREE.ClampToEdgeWrapping }),
      roughness: 0.95, transparent: true, opacity: 0.94, side: THREE.DoubleSide,
      color: 0xd9ba8b, emissive: 0x3a2408, emissiveIntensity: 0.9,
    });
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2, 10, 14), mat);
    const pa = sh.geometry.attributes.position;
    for (let v = 0; v < pa.count; v++) {
      const x = pa.getX(v), y = pa.getY(v);
      pa.setZ(v, 0.085 * Math.sin(y * 1.5 + 0.6) + 0.05 * Math.sin(x * 2.4 + y * 0.7) + 0.03 * Math.sin(y * 3.3));
    }
    pa.needsUpdate = true;
    sh.geometry.computeVertexNormals();
    const bg = i < 9;
    const cfg = bg
      ? [(i % 3 - 1) * 2.9, 2.2 + Math.floor(i / 3) * 2.3, -2.8 - (i % 3) * 0.5 - Math.floor(i / 3) * 0.8]
      : [(i === 9 ? -1 : 1) * 1.6, 3.2 + (i - 9) * 1.6, 0.7];
    sh.position.set(
      cfg[0] + (sheetRng() - 0.5) * 0.5,
      cfg[1] + (sheetRng() - 0.5) * 0.4,
      cfg[2] - sheetRng() * 0.9,
    );
    sh.rotation.set((sheetRng() - 0.5) * 0.16, (sheetRng() - 0.5) * 0.9, (sheetRng() - 0.5) * 0.08);
    Y.add(sh);
    sheetMats.push(sh);
  }
  const fire = new THREE.PointLight(0xff6a22, 0, 26, 2);
  fire.position.set(3.2, 2.4, 3.2);
  Y.add(fire);
  Y.add(new THREE.PointLight(0xffc487, 26, 24, 2).translateY(6));
  Y.add(new THREE.PointLight(0xffd7ab, 10, 18, 2).translateZ(6));

  /* ══════════════════════ SCROLL HALL ══════════════════════ */
  const R = groups.scrollhall;
  R.add(new THREE.HemisphereLight(0x9aa8b4, 0x33220f, 0.55));
  R.add(new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), new THREE.MeshBasicMaterial({
    color: 0x070605, side: THREE.BackSide, fog: false,
  })));
  const darkStone = new THREE.MeshStandardMaterial({
    map: texFromCanvas(makeStoneTexture(19, [96, 84, 68]), { repeat: [8, 5] }), roughness: 0.94,
  });
  const shelfWood = new THREE.MeshStandardMaterial({
    color: 0x6f4f31, roughness: 0.85, emissive: 0x241608, emissiveIntensity: 0.5,
  });
  box(R, darkStone, 44, 0.6, 40, 0, -0.3, 2);
  box(R, darkStone, 44, 17, 0.8, 0, 8.5, -8);
  box(R, darkStone, 0.8, 17, 40, -22, 8.5, 2);
  box(R, darkStone, 0.8, 17, 40, 22, 8.5, 2);
  box(R, darkStone, 44, 0.5, 40, 0, 17.1, 2, false, false);

  // back-wall scroll rack grid
  const cells = [];
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 12; col++) cells.push([-19.8 + col * 3.6, 1.7 + row * 2.5]);
  }
  const shScrollGeo = new THREE.CylinderGeometry(0.135, 0.135, 1.6, 8, 1);
  shScrollGeo.rotateZ(Math.PI / 2);
  const wallScrolls = new THREE.InstancedMesh(shScrollGeo, scrollMat, cells.length * 6 + 80);
  const shRng = rng(72);
  let wi = 0;
  box(R, woodDark, 44.2, 16.4, 0.3, 0, 8.2, -8.05);
  for (let x = -21.6; x <= 21.6; x += 3.6) box(R, shelfWood, 0.16, 16.4, 0.55, x, 8.2, -7.72);
  for (let y = 0.45; y <= 15.5; y += 2.5) box(R, shelfWood, 44.2, 0.16, 0.55, 0, y, -7.72);
  for (const [cx, cy] of cells) {
    for (let k = 0; k < 6; k++) {
      const pile = k >= 4;
      p.set(
        pile ? cx - 0.5 + (k - 4) * 0.95 : cx - 1.2 + k * 0.8,
        cy - 1.035 + (pile ? (k - 3) * 0.24 : 0) + shRng() * 0.06,
        -7.5 + (pile ? 0.05 : 0),
      );
      q.setFromEuler(new THREE.Euler(0, (shRng() - 0.5) * 0.14, 0));
      m4.compose(p, q, sc.set(1, 1, 1));
      wallScrolls.setMatrixAt(wi, m4);
      cScr.setHSL(0.105, 0.3, 0.66 + shRng() * 0.18);
      wallScrolls.setColorAt(wi, cScr);
      wi++;
    }
  }
  R.add(wallScrolls);
  // side racks
  for (const sx of [-1, 1]) {
    for (let z = -14; z <= 14; z += 6) {
      box(R, woodDark, 1.0, 11, 4.6, sx * 18.5, 5.5, z);
      for (let k = 0; k < 4; k++) {
        p.set(sx * 17.9, 2 + k * 2.6, z);
        q.setFromEuler(new THREE.Euler(0, 0, 0));
        m4.compose(p, q, sc.set(1, 1, 1));
        if (wi < wallScrolls.instanceMatrix.count) {
          wallScrolls.setMatrixAt(wi, m4);
          cScr.setHSL(0.105, 0.24, 0.66 + shRng() * 0.18);
          wallScrolls.setColorAt(wi, cScr);
          wi++;
        }
      }
    }
  }
  wallScrolls.count = wi;
  wallScrolls.instanceMatrix.needsUpdate = true;
  if (wallScrolls.instanceColor) wallScrolls.instanceColor.needsUpdate = true;
  const poolTex = texFromCanvas(glowTexture('rgba(255,214,160,1)', 'rgba(255,170,90,0.5)'), { wrap: THREE.ClampToEdgeWrapping });
  for (let i = 0; i < 5; i++) {
    const x = -14 + i * 7;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: poolTex, color: 0xffc58a, blending: THREE.AdditiveBlending, transparent: true,
      opacity: 0.2, depthWrite: false, fog: false,
    }));
    sp.scale.set(4.2, 4.2, 1);
    sp.position.set(x, 8.0, -6.5);
    R.add(sp);
    const pl = new THREE.PointLight(0xffb071, 240, 34, 2);
    pl.userData.base = 240;
    pl.position.set(x, 8.6, -4.2);
    R.add(pl);
  }
  const shCool = new THREE.PointLight(0xbdd0e4, 110, 45, 2);
  shCool.userData.base = 110;
  shCool.position.set(0, 13, 6);
  R.add(shCool);
  const shFront = new THREE.PointLight(0xffc999, 90, 24, 2);
  shFront.userData.base = 90;
  shFront.position.set(0, 5, 6.5);
  R.add(shFront);
  // floor glow pools
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: poolTex, color: 0xffb678, blending: THREE.AdditiveBlending, transparent: true,
      opacity: 0.14, depthWrite: false, fog: false,
    }));
    sp.scale.set(10, 4, 1);
    sp.position.set(-14 + i * 7, 0.1, -1.5);
    R.add(sp);
  }
  // hanging lamp for depth cue + low fill so shelf undersides aren't black
  {
    const lx = -2.4, lz = 2.0;
    box(R, bronze, 0.03, 5.8, 0.03, lx, 14.1, lz);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.55, 0.5, 14, 1, true), bronze);
    shade.position.set(lx, 11.45, lz);
    shade.material.side = THREE.DoubleSide;
    R.add(shade);
    const g = new THREE.Sprite(new THREE.SpriteMaterial({
      map: poolTex, color: 0xffcb92, blending: THREE.AdditiveBlending, transparent: true,
      opacity: 0.85, depthWrite: false, fog: false,
    }));
    g.scale.setScalar(1.4);
    g.position.set(lx, 11.15, lz);
    R.add(g);
    const lp = new THREE.PointLight(0xffb877, 26, 16, 2);
    lp.userData.base = 26;
    lp.position.set(lx, 11.0, lz);
    R.add(lp);
  }
  const shLow = new THREE.PointLight(0xffaa76, 70, 30, 2);
  shLow.userData.base = 70;
  shLow.position.set(-3, 2.6, 4.5);
  R.add(shLow);

  /* ══════════════════════ MODERN ══════════════════════ */
  const MD = groups.modern;
  MD.add(new THREE.HemisphereLight(0x5d6f88, 0x1a1712, 0.5));
  const skyCv = canvas2d(64, 512);
  {
    const g = skyCv.ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#0a1220');
    g.addColorStop(0.5, '#2c3148');
    g.addColorStop(0.72, '#6a4a58');
    g.addColorStop(0.86, '#c07a54');
    g.addColorStop(1, '#e5a86a');
    skyCv.ctx.fillStyle = g; skyCv.ctx.fillRect(0, 0, 64, 512);
  }
  const domeTex = new THREE.CanvasTexture(skyCv.c);
  domeTex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.MeshBasicMaterial({
    map: domeTex, side: THREE.BackSide, fog: false,
  }));
  MD.add(dome);
  const mSeaMat = new THREE.MeshStandardMaterial({ color: 0x132b38, roughness: 0.16, metalness: 0.0, envMapIntensity: 1.6 });
  const mSea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), mSeaMat);
  mSea.rotation.x = -Math.PI / 2; mSea.position.y = -0.4;
  MD.add(mSea);
  const mGround = new THREE.Mesh(new THREE.PlaneGeometry(1400, 400), new THREE.MeshStandardMaterial({ color: 0x2a2b2a, roughness: 0.95 }));
  mGround.rotation.x = -Math.PI / 2; mGround.position.set(0, 0, 220);
  MD.add(mGround);
  const facade = texFromCanvas(makeFacadeTexture(9), { repeat: [1, 1] });
  const bMat = new THREE.MeshStandardMaterial({
    map: facade, emissiveMap: facade, emissive: 0xffc78e, emissiveIntensity: 0.9, roughness: 0.85,
  });
  const bGeo = new THREE.BoxGeometry(1, 1, 1);
  const N = 110;
  const bld = new THREE.InstancedMesh(bGeo, bMat, N);
  const br = rng(101);
  for (let i = 0; i < N; i++) {
    const x = -247 + i * 4.5 + (br() - 0.5) * 2;
    const z = 26 + Math.sin(i * 0.3) * 8 + br() * 26;
    const h = 9 + Math.pow(br(), 2.0) * 64;
    const w = 7 + br() * 8, d = 8 + br() * 9;
    p.set(x, h / 2 - 0.4, z);
    q.setFromEuler(new THREE.Euler(0, 0, 0));
    m4.compose(p, q, sc.set(w, h, d));
    bld.setMatrixAt(i, m4);
  }
  MD.add(bld);
  // Bibliotheca Alexandrina — tilted disc on the corniche
  {
    const bib = new THREE.Group();
    bib.position.set(-30, 0, 34);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(84, 2.4, 30), new THREE.MeshStandardMaterial({ color: 0x2c2e30, roughness: 0.9 }));
    plinth.position.y = 1.2; bib.add(plinth);
    const face = new THREE.Group();
    face.position.y = 22;
    face.rotation.x = -0.55;
    bib.add(face);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 6, 72), new THREE.MeshStandardMaterial({
      color: 0x39424a, roughness: 0.42, metalness: 0.55, envMapIntensity: 1.2,
    }));
    disc.rotation.x = Math.PI / 2;
    face.add(disc);
    for (const zz of [3.06, -3.06]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(22.05, 0.34, 8, 96), new THREE.MeshStandardMaterial({
        color: 0xffd9a4, emissive: 0xffb055, emissiveIntensity: 1.5, roughness: 0.5,
      }));
      rim.position.z = zz;
      face.add(rim);
    }
    const winRng = rng(55);
    const wins = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.42, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xffd49a }), 90,
    );
    for (let i = 0; i < 90; i++) {
      const a = winRng() * Math.PI * 2, rr = 3 + winRng() * 18;
      p.set(Math.cos(a) * rr, Math.sin(a) * rr, -3.08);
      q.setFromEuler(new THREE.Euler(0, 0, 0));
      m4.compose(p, q, sc.set(1, 1, 1));
      wins.setMatrixAt(i, m4);
    }
    face.add(wins);
    const bibGlow = new THREE.PointLight(0xffc07a, 140, 110, 2);
    bibGlow.position.set(0, 34, 12);
    bib.add(bibGlow);
    MD.add(bib);
  }
  // dusk moon
  {
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({
      map: lampGlowTex, color: 0xe4ebf5, transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    }));
    moon.scale.setScalar(34); moon.position.set(-80, 150, 430);
    MD.add(moon);
  }
  // corniche lights
  const liteGeo = new THREE.SphereGeometry(0.38, 6, 5);
  const liteMat = new THREE.MeshBasicMaterial({ color: 0xffc27a });
  const lites = new THREE.InstancedMesh(liteGeo, liteMat, 150);
  for (let i = 0; i < 150; i++) {
    p.set(-240 + i * 3.2, 1.2 + br() * 0.6, 16 + Math.sin(i * 0.19) * 5);
    q.setFromEuler(new THREE.Euler(0, 0, 0));
    m4.compose(p, q, sc.set(1, 1, 1));
    lites.setMatrixAt(i, m4);
  }
  MD.add(lites);
  const mKey = new THREE.DirectionalLight(0xffb682, 1.6);
  mKey.position.set(-120, 40, 120);
  MD.add(mKey);
  MD.add(new THREE.AmbientLight(0x445066, 0.55));

  /* ══════════════════════ CREDITS ══════════════════════ */
  const C2 = groups.credits;
  C2.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.MeshBasicMaterial({
    color: 0x090807, side: THREE.BackSide, fog: false,
  })));
  C2.add(new THREE.HemisphereLight(0x807060, 0x080706, 0.3));
  const cdRng = rng(33);
  const cdPos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    cdPos[i * 3] = -14 + cdRng() * 28;
    cdPos[i * 3 + 1] = 0.5 + cdRng() * 10;
    cdPos[i * 3 + 2] = -18 + cdRng() * 20;
  }
  const cdGeo = new THREE.BufferGeometry();
  cdGeo.setAttribute('position', new THREE.BufferAttribute(cdPos, 3));
  const cdDust = new THREE.Points(cdGeo, new THREE.PointsMaterial({
    color: 0xffd9a8, size: 0.05, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  cdDust.frustumCulled = false;
  C2.add(cdDust);

  /* ══════════════════════ switches ══════════════════════ */
  function update(t) {
    groups.hall.visible = (t >= 23 && t < 38) || (t >= 55 && t < 58.66);
    groups.math.visible = t >= 38 && t < 44.6;
    groups.globe.visible = t >= 44.6 && t < 50.2;
    groups.study.visible = t >= 50.2 && t < 55;
    groups.memory.visible = t >= 58.66 && t < 72;
    groups.scrollhall.visible = t >= 72 && t < 77.66;
    groups.modern.visible = t >= 77.66 && t < 85.2;
    groups.credits.visible = t >= 85.2;
    world.sky.visible = t < 23;
    world.glow.visible = t < 23;

    updateHall(t);

    if (groups.math.visible) drawMath(t);

    if (groups.globe.visible) {
      globe.rotation.y = -2.094 + (t - 44.6) * 0.05;
      const pulse = 1 + 0.25 * Math.sin(t * 2.4);
      for (const pin of pins) pin.material.emissiveIntensity = pulse;
    }

    if (groups.study.visible) {
      objs.rotation.y = Math.sin((t - 50.2) * 0.16) * 0.10;
    }

    if (groups.memory.visible) {
      const fireOn = smooth(58.9, 59.8, t) * (1 - smooth(63.2, 65.2, t));
      fire.intensity = fireOn * (26 + 9 * Math.sin(t * 9.1) + 5 * Math.sin(t * 15.7 + 2));
      const drift = (t - 58.66) * 0.06;
      sheetMats.forEach((sh, i) => {
        sh.position.z -= 0.0;
        sh.rotation.y += Math.sin(t * 0.2 + i) * 0.0004;
        sh.material.opacity = 0.94 - drift * (0.3 + i * 0.05);
      });
    }

    if (groups.scrollhall.visible) {
      const b = 1 + 0.05 * Math.sin(t * 0.7);
      R.children.forEach((o) => { if (o.isPointLight) o.intensity = (o.userData.base || 48) * b; });
    }
  }

  return { update, groups };
}
