import * as THREE from 'three';
import { makeMaterials, makeParticles, glowSprite } from './materials.js';
import { buildTemple, buildCity, buildWorkshop, buildMuseum } from './sets.js';
import { buildMechanism } from './mechanism.js';
import { clamp, canvas2d } from './lib.js';

const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const easeInOut = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

export function buildWorld(scene) {
  const M = makeMaterials();

  const temple = buildTemple(M);
  const city = buildCity(M);
  const workshop = buildWorkshop(M);
  const museum = buildMuseum(M);
  const mech = buildMechanism(M, { scale: 1, shadows: true });
  mech.group.position.y = 0.02;

  scene.add(temple.group, city.group, workshop.group, museum.group, mech.group);

  /* void-cutaway staging */
  const mechStage = new THREE.Group();
  mech.group.add(mechStage);
  const mechKey = new THREE.DirectionalLight(0xf4e2c8, 2.6);
  mechKey.position.set(5.5, 8.5, 6.5);
  mechKey.castShadow = true;
  mechKey.shadow.mapSize.set(2048, 2048);
  mechKey.shadow.camera.left = -6; mechKey.shadow.camera.right = 6;
  mechKey.shadow.camera.top = 7; mechKey.shadow.camera.bottom = -3;
  mechKey.shadow.camera.near = 1; mechKey.shadow.camera.far = 30;
  mechKey.shadow.bias = -0.0005;
  mechKey.target.position.set(0, 1.4, 0);
  mech.group.add(mechKey, mechKey.target);
  const mechRim = new THREE.DirectionalLight(0xff9a52, 1.1);
  mechRim.position.set(-6, 4, -5);
  mech.group.add(mechRim);
  const mechHemi = new THREE.HemisphereLight(0x4a5a6e, 0x1a120c, 0.3);
  mech.group.add(mechHemi);
  const mechFill = new THREE.DirectionalLight(0x8fa4c0, 0.28);
  mechFill.position.set(-2, 3.5, 7);
  mech.group.add(mechFill);
  const { c: gcv, ctx: gctx } = canvas2d(512, 512);
  const gg = gctx.createRadialGradient(256, 256, 10, 256, 256, 256);
  gg.addColorStop(0, '#2a2620');
  gg.addColorStop(0.42, '#151310');
  gg.addColorStop(1, '#070707');
  gctx.fillStyle = gg; gctx.fillRect(0, 0, 512, 512);
  const gtex = new THREE.CanvasTexture(gcv);
  gtex.colorSpace = THREE.SRGBColorSpace;
  const mechFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshStandardMaterial({ map: gtex, color: 0x8a8278, roughness: 0.9, metalness: 0.06 }),
  );
  mechFloor.rotation.x = -Math.PI / 2;
  mechFloor.position.y = 0.004;
  mechFloor.receiveShadow = true;
  mech.group.add(mechFloor);
  const mechShadow = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.5 }));
  mechShadow.rotation.x = -Math.PI / 2;
  mechShadow.position.y = 0.005;
  mechShadow.receiveShadow = true;
  mech.group.add(mechShadow);
  const mechDust = makeParticles({
    count: 120, box: [8, 5, 8], origin: [0, 2.4, 0], color: 0xffd9b0,
    size: 1.5, speed: 0.03, opacity: 0.26, seed: 91, drift: 0.3,
  });
  mech.group.add(mechDust.points);

  const credGrp = new THREE.Group();
  const credDust = makeParticles({
    count: 150, box: [10, 6, 4], origin: [0, 2.6, 1.5], color: 0xffd9a8,
    size: 11, speed: 0.12, opacity: 0.5, seed: 131, drift: 0.5,
  });
  credGrp.add(credDust.points);
  const bokeh = [];
  const bkSeed = [[-3.1, 3.9, 1.2, 0.3], [2.6, 4.3, 0.6, 0.26], [-1.2, 1.0, 1.9, 0.22],
    [3.4, 1.6, 1.4, 0.24], [0.4, 3.2, 0.3, 0.28], [-2.6, 1.8, 2.1, 0.2]];
  for (let i = 0; i < bkSeed.length; i++) {
    const [bx, by, bz, bo] = bkSeed[i];
    const sp = glowSprite('rgba(255,226,180,0.9)', 'rgba(255,170,88,0.18)');
    sp.position.set(bx, by, bz);
    const sc = 1.9 + (i % 3) * 0.7;
    sp.scale.set(sc, sc, 1);
    sp.material.opacity = bo;
    credGrp.add(sp);
    bokeh.push({ sp, bx, by, ph: i * 1.7 });
  }
  credGrp.visible = false;
  scene.add(credGrp);

  const fogs = {
    temple: new THREE.FogExp2(0x8a6646, 0.0045),
    city: new THREE.FogExp2(0x9a6a44, 0.0032),
    workshop: new THREE.FogExp2(0x120c08, 0.028),
    museum: null,
    mech: null,
  };
  const bgs = {
    temple: null,
    city: null,
    workshop: new THREE.Color(0x0a0705),
    museum: new THREE.Color(0x060606),
    mech: new THREE.Color(0x050607),
  };

  const mechShots = new Set([
    'mech-wide', 'mech-altar', 'ember-macro', 'mech-pressure', 'pipe-macro', 'mech-bucket',
    'mech-ropes', 'mech-pivot', 'mech-full-run', 'mech-pressure-close', 'mech-bucket-drop',
    'mech-doors-open', 'gear-macro',
  ]);

  let lastScene = '';
  function setScene(name) {
    if (name === lastScene) return;
    lastScene = name;
    temple.group.visible = name === 'temple';
    city.group.visible = name === 'city';
    workshop.group.visible = name === 'workshop';
    museum.group.visible = name === 'museum';
    mech.group.visible = name === 'mech';
    scene.fog = fogs[name] || null;
    scene.background = bgs[name] || null;
  }

  function update(t, beat) {
    const u = clamp((t - beat.t) / beat.dur, 0, 1);
    setScene(beat.scene);
    const shot = beat.shot;

    if (beat.scene === 'temple') {
      let fire = 1, doors = 0;
      if (shot === 'temple-fire-ignite') { fire = 0.04 + 0.96 * easeOut(u * 1.4); doors = 0; }
      else if (shot === 'temple-doors-crack') { fire = 1; doors = 0.34 * easeOut(u); }
      else if (shot === 'temple-doors-open') { fire = 1; doors = 0.34 + 0.66 * easeOut(u); }
      else if (shot === 'temple-wide-dusk') { fire = 0.9; doors = 1; }
      else if (shot === 'pivot-macro') { fire = 0.75; doors = 1; }
      else if (shot === 'temple-interior-light') { fire = 0.72 - 0.22 * u; doors = 1; }
      else if (shot === 'temple-ember-close') { fire = 0.5 * (1 - easeInOut(u)); doors = 1 - 0.85 * easeInOut(u); }
      else if (shot === 'temple-cavity') { fire = 0; doors = 0; }
      else if (shot === 'temple-hold') { fire = 0.5; doors = 1; }
      else if (shot === 'temple-final-ember') { fire = 0.16 * (1 - u); doors = 0.5; }
      else if (shot === 'credits') { fire = 0.45 + 0.05 * Math.sin(t * 2.4); doors = 0.42; }
      temple.setFire(fire);
      temple.setDoors(doors);
      temple.update(t, shot);
    } else if (beat.scene === 'city') {
      city.update(t);
    } else if (beat.scene === 'workshop') {
      workshop.update(t, shot, u);
    } else if (beat.scene === 'museum') {
      museum.update(t, shot, u);
    }

    if (mechShots.has(shot)) {
      mech.group.visible = true;
      updateMech(t, shot, u);
    }

    if (shot === 'credits') {
      temple.group.visible = true;
      city.group.visible = false;
      workshop.group.visible = false;
      museum.group.visible = false;
      mech.group.visible = false;
      scene.fog = fogs.temple || null;
      scene.background = bgs.temple || null;
      credGrp.visible = false;
    } else {
      credGrp.visible = false;
    }
  }

  function updateMech(t, shot, u) {
    let s = { fire: 0.3, water: 1, bucket: 0, door: 0, flow: 0, pressure: 0, pulley: 0 };
    let hi = null, amt = 0;
    switch (shot) {
      case 'mech-wide':
        s = { fire: 0.2 + 0.7 * easeOut(u), water: 0.7, bucket: 0, door: 0.72, flow: 0, pressure: 0.25, pulley: 0 };
        break;
      case 'mech-altar':
        s = { fire: 0.9, water: 0.86, bucket: 0, door: 0.92, flow: 0, pressure: 0.35, pulley: 0 };
        hi = 'altar'; amt = 0.55;
        break;
      case 'ember-macro':
        s = { fire: 1.15, water: 0.82, bucket: 0, door: 0.92, flow: 0, pressure: 0.5, pulley: 0 };
        hi = 'altar'; amt = 1;
        break;
      case 'mech-pressure':
        s = { fire: 1, water: 1 - 0.2 * easeOut(u), bucket: 0.1 * u, door: 0.9, flow: 0.5, pressure: 0.9, pulley: 0 };
        hi = 'vessel'; amt = 0.8;
        break;
      case 'pipe-macro':
        s = { fire: 1, water: 0.78, bucket: 0.08, door: 0.9, flow: 1, pressure: 1, pulley: 0 };
        hi = 'pipe'; amt = 1;
        break;
      case 'mech-bucket':
        s = { fire: 1, water: 0.62, bucket: 0.15 + 0.5 * easeOut(u), door: 0.9, flow: 1, pressure: 0.85, pulley: 0.5 + u * 1.4 };
        hi = 'bucket'; amt = 0.8;
        break;
      case 'mech-ropes':
        s = { fire: 0.95, water: 0.4, bucket: 0.72, door: 0.95, flow: 0.7, pressure: 0.7, pulley: 1.7 + u * 0.8 };
        hi = 'ropes'; amt = 0.9;
        break;
      case 'mech-pivot':
        s = { fire: 0.9, water: 0.3, bucket: 0.85, door: 0.55 + 0.4 * easeOut(u), flow: 0.5, pressure: 0.55, pulley: 2.4 + u * 0.6 };
        hi = 'pivot'; amt = 0.9;
        break;
      case 'mech-full-run':
        s = {
          fire: 0.15 + 0.95 * easeOut(Math.min(1, u * 2.4)),
          water: 1 - 0.72 * easeOut(Math.max(0, u * 1.3 - 0.15)),
          bucket: 0.92 * easeOut(Math.max(0, u * 1.4 - 0.25)),
          door: 0.95 * easeOut(Math.max(0, u * 1.5 - 0.35)),
          flow: 0.3 + 0.7 * Math.min(1, u * 2),
          pressure: 0.3 + 0.7 * Math.min(1, u * 1.6),
          pulley: u * 4,
        };
        break;
      case 'mech-pressure-close':
        s = { fire: 1, water: 0.9 - 0.32 * u, bucket: 0.18 + 0.28 * u, door: 0.95, flow: 0.85, pressure: 1, pulley: 2 + u };
        hi = 'vessel'; amt = 0.75;
        break;
      case 'mech-bucket-drop':
        s = { fire: 0.85, water: 0.55 - 0.35 * u, bucket: 0.45 + 0.42 * u, door: 0.95, flow: 0.7, pressure: 0.6, pulley: 3 + u * 2 };
        hi = 'bucket'; amt = 0.85;
        break;
      case 'mech-doors-open':
        s = { fire: 0.7, water: 0.2, bucket: 0.92, door: 0.72 + 0.28 * easeOut(u), flow: 0.4, pressure: 0.4, pulley: 5 + u };
        hi = 'pivot'; amt = 0.85;
        break;
      case 'gear-macro':
        s = { fire: 0.55, water: 0.55, bucket: 0.55, door: 0.95, flow: 0.2, pressure: 0.5, pulley: 1.2 + u * 0.5 };
        hi = 'pulley'; amt = 0.85;
        break;
    }
    s.pulley = s.pulley || 0;
    mech.parts.pivot.visible = ['mech-pivot', 'mech-full-run', 'mech-bucket-drop', 'mech-doors-open'].includes(shot);
    mech.parts.ropes.visible = ['mech-bucket', 'mech-ropes', 'mech-pivot', 'mech-full-run', 'mech-bucket-drop', 'mech-doors-open'].includes(shot);
    mech.setState(s);
    mech.highlight(hi, amt);
    mech.update(t, u);
    mechDust.mat.uniforms.uTime.value = t;
  }

  return { update, temple, city, workshop, museum, mech, M };
}
