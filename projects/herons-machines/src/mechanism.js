import * as THREE from 'three';
import { glowSprite, flameSprite, makeParticles } from './materials.js';
import { clamp } from './lib.js';

export function buildMechanism(mats, { scale = 1, shadows = false, display = false } = {}) {
  const g = new THREE.Group();
  const B = () => mats.bronze.clone();
  const BD = () => mats.bronzeDark.clone();
  const W = () => mats.woodDark.clone();
  const S = () => mats.marble.clone();

  const parts = {};
  const anchors = {};

  const mkPart = (key) => {
    const grp = new THREE.Group();
    g.add(grp);
    parts[key] = grp;
    return grp;
  };

  /* ── timber deck on a stone plinth ── */
  const frame = mkPart('base');
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.18, 3.3), mats.limestoneDark);
  skirt.position.y = -0.09;
  skirt.receiveShadow = shadows;
  frame.add(skirt);
  const deckMat = W();
  deckMat.color.setHex(0x6b4a2e);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.58, 0.08, 2.98), deckMat);
  deck.position.y = -0.04;
  deck.receiveShadow = shadows;
  frame.add(deck);
  for (const [w, d, x, z] of [[3.62, 0.06, 0, 1.49], [3.62, 0.06, 0, -1.49], [0.06, 3.02, 1.79, 0], [0.06, 3.02, -1.79, 0]]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), BD());
    trim.position.set(x, 0.015, z);
    frame.add(trim);
  }

  /* ── altar with fire ── */
  const altar = mkPart('altar');
  altar.position.set(-1.12, 0, -0.12);
  const aMat = mats.limestone.clone();
  aMat.color.setHex(0xc9b08a);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.16, 1.04), aMat);
  base.position.y = 0.08; base.castShadow = shadows; base.receiveShadow = shadows; altar.add(base);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.9, 0.82), aMat);
  shaft.position.y = 0.61; shaft.castShadow = shadows; shaft.receiveShadow = shadows; altar.add(shaft);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 0.96), aMat);
  cap.position.y = 1.12; cap.castShadow = shadows; cap.receiveShadow = shadows; altar.add(cap);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.14, 20, 1, true), B());
  bowl.position.y = 1.25; bowl.castShadow = shadows; altar.add(bowl);
  const bowlFloor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 20), new THREE.MeshStandardMaterial({ color: 0x1d0e07, roughness: 0.9, emissive: 0xff3a08, emissiveIntensity: 0.28 }));
  bowlFloor.position.y = 1.18; altar.add(bowlFloor);
  for (let i = 0; i < 3; i++) {
    const ln = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.012, 0.012), BD());
    ln.position.set(0, 0.42 + i * 0.16, 0.415); altar.add(ln);
  }
  for (const sx of [-1, 1]) {
    const vol = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.1), BD());
    vol.position.set(sx * 0.5, 1.02, 0.4); altar.add(vol);
  }
  const fire = flameSprite(0.5, 0.9);
  fire.position.set(0, 1.4, 0);
  altar.add(fire);
  const fireCore = glowSprite('rgba(255,252,235,1)', 'rgba(255,214,140,0.55)');
  fireCore.position.set(0, 1.34, 0.02);
  fireCore.scale.set(0.13, 0.26, 1);
  altar.add(fireCore);
  const fireLight = new THREE.PointLight(0xff7a33, 6, 7, 2);
  fireLight.position.set(0, 1.58, 0.12);
  altar.add(fireLight);
  const emberMat = new THREE.MeshStandardMaterial({ color: 0x24120a, roughness: 0.95, emissive: 0xff5a14, emissiveIntensity: 0.9 });
  for (const [ex, ez, er] of [[-0.1, 0.07, 0.03], [0.08, -0.05, 0.036], [0.02, 0.12, 0.024], [-0.02, -0.09, 0.027], [0.13, 0.09, 0.022]]) {
    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(er, 0), emberMat);
    chunk.position.set(ex, 1.2, ez);
    chunk.rotation.set(ex * 9, ez * 7, 0);
    altar.add(chunk);
  }
  const embers = makeParticles({
    count: 80, box: [1.0, 1.4, 0.85], origin: [0, 1.9, 0], color: 0xff9a4e,
    size: 1.9, speed: 0.4, opacity: 0.8, seed: 17, drift: 0.06,
  });
  altar.add(embers.points);

  /* ── sealed vessel, cut away to show the water ── */
  const vessel = mkPart('vessel');
  const vx = 0.12, vz = 0.02;
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.92), mats.limestoneDark);
  pedestal.position.set(vx, 0.17, vz); pedestal.castShadow = shadows; pedestal.receiveShadow = shadows;
  vessel.add(pedestal);
  const shellMat = B();
  shellMat.side = THREE.DoubleSide;
  shellMat.roughness = 0.42;
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 1.3, 30, 1, true, 0.55, Math.PI * 2 - 1.1),
    shellMat,
  );
  shell.position.set(vx, 1.03, vz);
  shell.castShadow = shadows;
  vessel.add(shell);
  // cut edges
  for (const sx of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.024, 1.3, 0.045), BD());
    edge.position.set(vx + sx * 0.221, 1.03, vz + 0.358);
    vessel.add(edge);
  }
  // bands
  for (const yy of [0.5, 0.98, 1.56]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.424, 0.018, 8, 32), BD());
    ring.rotation.x = Math.PI / 2;
    ring.position.set(vx, yy, vz);
    vessel.add(ring);
  }
  // rivets along the front lip
  for (let i = 0; i < 12; i++) {
    const a = -0.86 + (i / 11) * 1.72;
    const rv = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), BD());
    rv.position.set(vx + Math.sin(a) * 0.421, 1.6, vz + Math.cos(a) * 0.421);
    vessel.add(rv);
  }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.2, 16), B());
  neck.position.set(vx, 1.78, vz); vessel.add(neck);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.05, 30), BD());
  lid.position.set(vx, 1.69, vz); vessel.add(lid);
  const lidDome = new THREE.Mesh(new THREE.SphereGeometry(0.43, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), BD());
  lidDome.scale.y = 0.28; lidDome.position.set(vx, 1.7, vz); vessel.add(lidDome);
  // internal riser
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 10), BD());
  riser.position.set(vx, 1.2, vz); vessel.add(riser);
  // water
  const waterMat = mats.water.clone();
  waterMat.opacity = 0.82;
  if (waterMat.color) waterMat.color.setHex(0x2f625c);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.375, 0.82, 28), waterMat);
  water.position.set(vx, 0.79, vz);
  vessel.add(water);
  const surface = new THREE.Mesh(
    new THREE.CylinderGeometry(0.376, 0.376, 0.012, 28),
    new THREE.MeshStandardMaterial({ color: 0x9ed6c9, roughness: 0.04, metalness: 0.16, transparent: true, opacity: 0.85, emissive: 0x17433d, emissiveIntensity: 0.6 }),
  );
  surface.position.set(vx, 1.2, vz);
  vessel.add(surface);
  const waterline = new THREE.Mesh(
    new THREE.TorusGeometry(0.377, 0.011, 6, 40),
    new THREE.MeshStandardMaterial({ color: 0xbfe6da, roughness: 0.2, metalness: 0.2, emissive: 0x143430, emissiveIntensity: 0.35 }),
  );
  waterline.rotation.x = Math.PI / 2;
  for (let i = 1; i <= 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09 + i * 0.075, 0.0035, 4, 40), new THREE.MeshBasicMaterial({ color: 0xaee6da, transparent: true, opacity: 0.16, depthWrite: false }));
    ring.rotation.x = Math.PI / 2; ring.position.set(vx, 1.208, vz); vessel.add(ring);
  }
  waterline.position.set(vx, 1.2, vz);
  vessel.add(waterline);
  const airMat = new THREE.MeshBasicMaterial({
    color: 0xff8a3c, transparent: true, opacity: 0.10, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const air = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.48, 24), airMat);
  air.position.set(vx, 1.45, vz);
  vessel.add(air);
  // pressure rings
  const pressureRings = [];
  for (let i = 0; i < 3; i++) {
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffb066, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.47 + i * 0.05, 0.007, 6, 40), ringMat);
    ring.rotation.x = Math.PI / 2 + 0.12;
    ring.position.set(vx, 1.2, vz);
    vessel.add(ring);
    pressureRings.push(ring);
  }

  /* ── pipe, valve and spout ── */
  const pipe = mkPart('pipe');
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(vx, 1.86, vz),
    new THREE.Vector3(0.46, 2.02, 0.05),
    new THREE.Vector3(0.82, 2.12, 0.24),
    new THREE.Vector3(1.0, 2.06, 0.45),
  ]);
  const pipeMat = BD();
  pipeMat.color.setHex(0x7a4622);
  pipeMat.envMapIntensity = 0.2;
  pipeMat.metalness = 0.35;
  pipeMat.roughness = 0.58;
  const pipeMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.045, 12, false), pipeMat);
  pipeMesh.castShadow = shadows; pipe.add(pipeMesh);
  for (const p of [curve.getPoint(0), curve.getPoint(1)]) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 14), BD());
    flange.position.copy(p);
    flange.rotation.z = 0.9;
    pipe.add(flange);
  }
  const valve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.17, 0.14), B());
  valve.position.set(0.74, 2.11, 0.18); pipe.add(valve);
  const valveWheel = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16), BD());
  valveWheel.position.set(0.74, 2.24, 0.18); pipe.add(valveWheel);
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.01, 0.01), BD());
    spoke.position.copy(valveWheel.position); spoke.rotation.z = (i / 3) * Math.PI; pipe.add(spoke);
  }
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.045, 0.2, 10), BD());
  spout.position.set(1.0, 1.96, 0.45); pipe.add(spout);
  const droplets = [];
  for (let i = 0; i < 10; i++) {
    const dMat = new THREE.MeshBasicMaterial({ color: 0x9fd8cf, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.017 + (i % 3) * 0.004, 8, 6), dMat);
    d.visible = false;
    pipe.add(d);
    droplets.push(d);
  }
  // gently swinging bucket chain from the pipe
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 5), BD());
  chain.position.set(1.0, 1.86, 0.45); pipe.add(chain);

  /* ── gallows, pulley and bucket ── */
  const pulley = mkPart('pulley');
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.94, 0.1), W());
  post.position.set(1.44, 1.47, 0.6); post.castShadow = shadows; pulley.add(post);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 0.09), W());
  arm.position.set(1.16, 2.9, 0.52); arm.castShadow = shadows; pulley.add(arm);
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.7, 0.09), W());
  brace.position.set(1.31, 2.62, 0.56); brace.rotation.z = -0.7; pulley.add(brace);
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(1.0, 2.63, 0.45);
  wheelPivot.rotation.y = Math.PI / 2;
  pulley.add(wheelPivot);
  const wheelSpin = new THREE.Group();
  wheelPivot.add(wheelSpin);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 10, 28), B());
  wheel.castShadow = shadows;
  wheelSpin.add(wheel);
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.29, 0.012), BD());
    sp.rotation.z = (i / 4) * Math.PI;
    wheelSpin.add(sp);
  }
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12), BD());
  wheelHub.rotation.x = Math.PI / 2;
  wheelSpin.add(wheelHub);

  const bucketGrp = new THREE.Group();
  bucketGrp.position.set(1.0, 1.5, 0.45);
  pulley.add(bucketGrp);
  parts.bucket = bucketGrp;
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.22, 0.47, 24, 1, true), B());
  bucket.castShadow = shadows; bucketGrp.add(bucket);
  const bucketFloor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 22), B());
  bucketFloor.position.y = -0.235; bucketGrp.add(bucketFloor);
  for (const yy of [-0.17, 0.02]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.01, 6, 24), BD());
    hoop.rotation.x = Math.PI / 2; hoop.position.y = yy; bucketGrp.add(hoop);
  }
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.012, 6, 22, Math.PI), BD());
  handle.position.y = 0.235; bucketGrp.add(handle);
  const bucketWaterMat = mats.water.clone();
  bucketWaterMat.opacity = 0.9;
  const bucketWater = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.3, 20), bucketWaterMat);
  bucketWater.position.y = -0.1; bucketGrp.add(bucketWater);

  /* ── rope run: bucket → pulley → torsion bar ── */
  const ropes = mkPart('ropes');
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xa88a58, roughness: 0.95 });
  const ropePts = [
    new THREE.Vector3(1.0, 1.76, 0.45),
    new THREE.Vector3(1.0, 2.47, 0.45),
    new THREE.Vector3(1.0, 2.66, 0.45),
    new THREE.Vector3(0.66, 2.7, 0.6),
    new THREE.Vector3(0.25, 2.3, 0.8),
    new THREE.Vector3(0.0, 1.85, 0.86),
    new THREE.Vector3(0.0, 1.58, 0.84),
  ];
  const ropeMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropePts), 100, 0.016, 6, false), ropeMat);
  ropes.add(ropeMesh);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.5, 10), BD());
  bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.58, 0.84); ropes.add(bar);
  for (const sx of [-1, 1]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 6), ropeMat);
    cord.position.set(sx * 0.6, 1.68, 0.87); cord.rotation.z = sx * 0.16; ropes.add(cord);
  }

  /* ── door frame, pivots and two leaves ── */
  const pivot = mkPart('pivot');
  const frameMat = S();
  frameMat.color.setHex(0xbfae90);
  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.46, 0.2), frameMat);
    jamb.position.set(sx * 0.96, 1.27, 0.92);
    jamb.castShadow = shadows; jamb.receiveShadow = shadows; pivot.add(jamb);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.28), frameMat);
    plinth.position.set(sx * 0.96, 0.07, 0.92); pivot.add(plinth);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.22, 0.24), frameMat);
  lintel.position.set(0, 2.59, 0.92); lintel.castShadow = shadows; pivot.add(lintel);
  const doorsGroup = new THREE.Group();
  pivot.add(doorsGroup);
  parts.doors = doorsGroup;
  const doorGrpL = new THREE.Group();
  const doorGrpR = new THREE.Group();
  doorGrpL.position.set(-0.62, 1.3, 0.9);
  doorGrpR.position.set(0.62, 1.3, 0.9);
  doorsGroup.add(doorGrpL, doorGrpR);
  const doorMat = W();
  doorMat.color.setHex(0x8a6038);
  const seamMat = new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.9 });
  for (const [grp, side] of [[doorGrpL, 1], [doorGrpR, -1]]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.74, 12), B());
    grp.add(shaft);
    for (const yy of [-0.72, 0.72]) {
      const cap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 12), BD());
      cap2.position.y = yy; grp.add(cap2);
    }
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.68, 0.06), doorMat);
    panel.position.set(side * 0.29, 0, 0);
    panel.castShadow = shadows;
    grp.add(panel);
    // vertical plank seams
    for (let i = 1; i < 5; i++) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.008, 1.62, 0.004), seamMat);
      seam.position.set(side * (0.29 - 0.29 + (i / 5) * 0.58), 0, 0.032);
      grp.add(seam);
    }
    // two iron straps + studs
    for (const yy of [-0.4, 0.4]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.014), BD());
      strap.position.set(side * 0.29, yy, 0.036);
      grp.add(strap);
      for (let i = 0; i < 4; i++) {
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), BD());
        stud.position.set(side * (0.12 + i * 0.11), yy, 0.048);
        grp.add(stud);
      }
    }
    const pull = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12), BD());
    pull.position.set(side * 0.5, -0.02, 0.04); grp.add(pull);
  }
  // rope coils on the right pivot
  for (let i = 0; i < 7; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.013, 6, 16), ropeMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(0.93, 1.46 + i * 0.03, 1.06);
    pivot.add(coil);
  }

  /* ── anchors for labels ── */
  const mkAnchor = (key, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    g.add(o);
    anchors[key] = o;
  };
  mkAnchor('altar', -1.12, 1.62, 0.05);
  mkAnchor('vessel', 0.12, 1.22, 0.45);
  mkAnchor('pipe', 0.8, 2.12, 0.3);
  mkAnchor('bucket', 1.3, 1.55, 0.45);
  mkAnchor('pulley', 1.31, 2.63, 0.45);
  mkAnchor('ropes', 0.42, 2.45, 0.7);
  mkAnchor('pivot', 0.8, 1.7, 0.95);
  mkAnchor('doors', -0.1, 1.25, 1.2);

  /* ── state ── */
  const state = { fire: 0.4, water: 1, bucket: 0, door: 0.6, flow: 0, pulley: 0, pressure: 0 };

  function setState(s = {}) {
    Object.assign(state, s);
    const w = clamp(state.water, 0.02, 1);
    water.scale.y = w;
    water.position.y = 0.38 + 0.41 * w;
    surface.position.y = 0.38 + 0.82 * w;
    waterline.position.y = 0.38 + 0.82 * w;
    const airH = clamp(1 - w, 0.02, 1);
    air.scale.y = airH;
    air.position.y = 0.38 + 0.48 * w + 0.24 * airH;
    air.material.opacity = 0.03 + 0.16 * (1 - w) * (0.5 + 0.5 * state.fire);

    const b = clamp(state.bucket, 0, 1);
    bucketWater.scale.y = Math.max(0.02, b);
    bucketWater.position.y = -0.2 + 0.12 * b;
    bucketGrp.position.y = 1.5 - 0.15 * b;

    const d = clamp(state.door, 0, 1);
    doorGrpL.rotation.y = -1.52 * d;
    doorGrpR.rotation.y = 1.52 * d;

    wheelSpin.rotation.z = -state.pulley;
    const fl = clamp(state.fire, 0, 1.4);
    fire.visible = !display;
    fireCore.visible = !display;
    embers.points.visible = !display;
    fire.material.opacity = display ? 0 : 0.2 + 0.6 * Math.min(1, fl);
    fireCore.material.opacity = display ? 0 : 0.1 + 0.38 * Math.min(1, fl);
    fireLight.intensity = display ? 0 : 1.7 + 3.0 * fl;
    embers.mat.uniforms.uOpacity.value = 0.1 + 0.55 * Math.min(1.2, fl);

    for (let i = 0; i < droplets.length; i++) {
      droplets[i].visible = state.flow > 0.02;
    }
    pressureRings.forEach((ring, i) => {
      const p = (state.pressure * 1.4 + i * 0.33) % 1;
      ring.position.y = 0.8 + p * 0.8;
      ring.scale.setScalar(0.85 + p * 0.35);
      ring.material.opacity = 0.12 * state.pressure;
    });
  }

  function highlight(key, amt = 0) {
    for (const [k, grp] of Object.entries(parts)) {
      const active = k === key ? amt : 0;
      grp.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const m = o.material;
        if (!m.isMeshStandardMaterial || !m.emissive) return;
        if (!m.userData.baseEm) {
          m.userData.baseEm = m.emissive.getHex();
          m.userData.baseEmI = m.emissiveIntensity;
        }
        if (active > 0.001) {
          m.emissive.setHex(k === 'vessel' || k === 'pipe' ? 0x2f6f66 : 0xb5561f);
          m.emissiveIntensity = active * 0.55;
        } else {
          m.emissive.setHex(m.userData.baseEm);
          m.emissiveIntensity = m.userData.baseEmI;
        }
      });
    }
  }

  function update(t, local = 0) {
    const fl = state.fire;
    const f1 = 0.84 + 0.1 * Math.sin(t * 13.1) + 0.06 * Math.sin(t * 27.7 + 1.3);
    const f2 = 0.9 + 0.1 * Math.sin(t * 17.3 + 0.6);
    fire.scale.set(0.5 * (0.94 + 0.06 * Math.sin(t * 9.1)) * (0.4 + 0.6 * Math.min(1, fl)), 0.9 * f1 * (0.3 + 0.7 * Math.min(1, fl)), 1);
    fireCore.scale.set(0.13 * f2, 0.26 * f1, 1);
    fire.position.y = 1.4 + 0.011 * Math.sin(t * 11.7);
    if (!display) fireLight.intensity = (1.7 + 3.0 * Math.min(1.3, fl)) * (0.9 + 0.1 * f1);
    embers.mat.uniforms.uTime.value = t;

    if (state.flow > 0.02) {
      for (let i = 0; i < droplets.length; i++) {
        const p = (t * 0.6 + i / droplets.length) % 1;
        const pos = curve.getPoint(p);
        droplets[i].position.copy(pos);
        const sc = Math.sin(Math.PI * Math.min(1, p * 1.15));
        droplets[i].scale.setScalar(0.4 + sc * 0.8);
        droplets[i].material.opacity = 0.8 * sc * clamp(state.flow, 0, 1);
      }
    }
  }

  g.scale.setScalar(scale);
  setState();
  update(0, 0);
  if (display) {
    pivot.visible = false;
    ropes.visible = false;
    parts.doors.visible = false;
  }

  return { group: g, parts, anchors, setState, highlight, update, state, curve };
}
