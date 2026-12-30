import * as THREE from 'three';
import { rng, canvas2d, texFromCanvas, glowTexture, makeMarbleTexture } from './lib.js';

/* ── metal ─────────────────────────────────────────────── */

export function bronzeMaps(seed = 31) {
  const r = rng(seed);
  const S = 512;
  const { c, ctx } = canvas2d(S, S);
  ctx.fillStyle = '#9a6632';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 240; i++) {
    const y = r() * S;
    ctx.strokeStyle = `rgba(${60 + r() * 90 | 0},${38 + r() * 60 | 0},${16 + r() * 40 | 0},${0.04 + r() * 0.10})`;
    ctx.lineWidth = 0.6 + r() * 1.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(S * 0.3, y + (r() - 0.5) * 7, S * 0.7, y + (r() - 0.5) * 7, S, y + (r() - 0.5) * 5);
    ctx.stroke();
  }
  for (let i = 0; i < 36; i++) {
    const x = r() * S, y = r() * S, s = 8 + r() * 40;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    const green = r() > 0.42;
    g.addColorStop(0, green ? 'rgba(70,96,74,0.30)' : 'rgba(210,150,84,0.24)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  }
  // scratch highlights
  for (let i = 0; i < 60; i++) {
    ctx.strokeStyle = `rgba(255,214,150,${0.03 + r() * 0.06})`;
    ctx.lineWidth = 0.5 + r();
    const x = r() * S, y = r() * S, len = 8 + r() * 60;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (r() - 0.5) * 3); ctx.stroke();
  }
  const rough = canvas2d(S, S);
  rough.ctx.fillStyle = '#7a7a7a';
  rough.ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 300; i++) {
    rough.ctx.fillStyle = `rgba(${40 + r() * 140 | 0},${40 + r() * 140 | 0},${40 + r() * 140 | 0},0.12)`;
    rough.ctx.beginPath(); rough.ctx.arc(r() * S, r() * S, 3 + r() * 26, 0, Math.PI * 2); rough.ctx.fill();
  }
  return {
    map: texFromCanvas(c, { repeat: [2, 2] }),
    rough: texFromCanvas(rough.c, { repeat: [2, 2], srgb: false }),
    bump: texFromCanvas(rough.c, { repeat: [2, 2], srgb: false }),
  };
}

export function woodMaps(seed = 41, dark = false) {
  const r = rng(seed);
  const S = 512;
  const { c, ctx } = canvas2d(S, S);
  ctx.fillStyle = dark ? '#2a1b10' : '#5a3a22';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const y = r() * S;
    ctx.strokeStyle = `rgba(${(dark ? 12 : 30) + r() * 40 | 0},${(dark ? 8 : 20) + r() * 26 | 0},${(dark ? 4 : 10) + r() * 16 | 0},${0.05 + r() * 0.12})`;
    ctx.lineWidth = 0.4 + r() * 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(S * 0.35, y + Math.sin(y * 0.05) * 3, S * 0.7, y + Math.cos(y * 0.04) * 3, S, y);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    ctx.strokeStyle = 'rgba(10,6,3,0.35)';
    ctx.lineWidth = 1.4;
    const x = i * S / 8;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke();
  }
  const rough = canvas2d(S, S);
  rough.ctx.fillStyle = '#c8c8c8';
  rough.ctx.fillRect(0, 0, S, S);
  const bump = canvas2d(S, S);
  bump.ctx.drawImage(c, 0, 0);
  return {
    map: texFromCanvas(c, { repeat: [1, 1] }),
    rough: texFromCanvas(rough.c, { srgb: false }),
    bump: texFromCanvas(bump.c, { srgb: false }),
  };
}

/* ── plaster / stone ───────────────────────────────────── */

export function plasterMaps(seed = 51, tint = '#c9b795') {
  const r = rng(seed);
  const S = 512;
  const { c, ctx } = canvas2d(S, S);
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    const x = r() * S, y = r() * S, s = 20 + r() * 120;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    g.addColorStop(0, r() > 0.5 ? 'rgba(240,228,204,0.16)' : 'rgba(120,100,74,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  }
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = `rgba(92,74,52,${0.05 + r() * 0.08})`;
    ctx.lineWidth = 0.6 + r() * 1.2;
    const x = r() * S, y = r() * S;
    ctx.beginPath(); ctx.moveTo(x, y);
    let cx = x, cy = y;
    for (let k = 0; k < 5; k++) { cx += (r() - 0.5) * 40; cy += r() * 26; ctx.lineTo(cx, cy); }
    ctx.stroke();
  }
  const img = ctx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 12;
    d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.9;
  }
  ctx.putImageData(img, 0, 0);
  return { map: texFromCanvas(c, { repeat: [2, 1.4] }), bump: texFromCanvas(c, { repeat: [2, 1.4], srgb: false }) };
}

/* ── papyrus with pneumatic diagrams (no invented text) ── */

export function parchmentDiagram(seed = 61, kind = 'vessels') {
  const r = rng(seed);
  const W = 1024, H = 640;
  const { c, ctx } = canvas2d(W, H);
  ctx.fillStyle = '#ddc79d';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = r() * H, s = 50 + r() * 180;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    g.addColorStop(0, r() > 0.5 ? 'rgba(240,224,188,0.18)' : 'rgba(170,140,98,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  for (let i = 0; i < 420; i++) {
    ctx.strokeStyle = `rgba(${150 + r() * 40 | 0},${120 + r() * 30 | 0},${82 + r() * 24 | 0},${0.05 + r() * 0.07})`;
    ctx.lineWidth = 0.5 + r();
    const y = r() * H;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + (r() - 0.5) * 3); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(52,34,16,0.85)';
  ctx.fillStyle = 'rgba(52,34,16,0.85)';
  ctx.lineWidth = 3;
  ctx.font = 'italic 44px "Times New Roman", "Didot", serif';
  ctx.textBaseline = 'middle';

  if (kind === 'vessels') {
    // left: altar + sealed vessel + pipe into bucket
    ctx.strokeRect(150, 120, 150, 46);                 // altar
    ctx.beginPath(); ctx.moveTo(225, 166); ctx.lineTo(225, 240); ctx.stroke();
    ctx.beginPath(); ctx.arc(225, 315, 78, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(225, 315, 56, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(303, 315); ctx.quadraticCurveTo(390, 300, 430, 260); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(430, 230); ctx.lineTo(500, 230); ctx.lineTo(500, 300);
    ctx.moveTo(470, 230); ctx.lineTo(470, 300); ctx.lineTo(530, 300); ctx.lineTo(530, 230);
    ctx.lineTo(500, 230); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(515, 230); ctx.lineTo(515, 120); ctx.stroke();
    ctx.beginPath(); ctx.arc(515, 105, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(515, 89); ctx.lineTo(600, 70); ctx.stroke();
    // letters
    ctx.fillText('Α', 140, 100); ctx.fillText('Β', 128, 340); ctx.fillText('Γ', 455, 340); ctx.fillText('Δ', 540, 100);
    // arrows
    ctx.beginPath(); ctx.moveTo(330, 250); ctx.lineTo(370, 250); ctx.lineTo(362, 242); ctx.moveTo(370, 250); ctx.lineTo(362, 258); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(515, 180); ctx.lineTo(515, 150); ctx.lineTo(507, 158); ctx.moveTo(515, 150); ctx.lineTo(523, 158); ctx.stroke();
  } else if (kind === 'coin') {
    // shrine box, coin path, lever, valve, spout
    ctx.strokeRect(330, 90, 260, 300);
    ctx.beginPath(); ctx.moveTo(460, 90); ctx.lineTo(460, 130); ctx.stroke();
    ctx.beginPath(); ctx.arc(400, 95, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(400, 110); ctx.lineTo(400, 210); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(330, 250); ctx.lineTo(430, 240); ctx.lineTo(500, 275); ctx.stroke();
    ctx.beginPath(); ctx.arc(500, 275, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(500, 275); ctx.lineTo(590, 275); ctx.lineTo(590, 330); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(560, 360); ctx.lineTo(620, 360); ctx.lineTo(620, 390); ctx.lineTo(560, 390); ctx.closePath(); ctx.stroke();
    ctx.fillText('Ε', 300, 60); ctx.fillText('Ζ', 300, 230); ctx.fillText('Η', 610, 230);
  } else {
    // theatre / peg cylinder
    ctx.strokeRect(250, 200, 420, 210);
    ctx.beginPath(); ctx.moveTo(250, 410); ctx.lineTo(670, 410); ctx.stroke();
    ctx.beginPath(); ctx.arc(330, 452, 42, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(590, 452, 42, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(460, 300, 60, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(460 + Math.cos(a) * 60, 300 + Math.sin(a) * 60);
      ctx.lineTo(460 + Math.cos(a) * 76, 300 + Math.sin(a) * 76); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(460, 360); ctx.lineTo(460, 420); ctx.stroke();
    ctx.fillText('Θ', 220, 170); ctx.fillText('Ι', 690, 170);
  }

  // edge darkening + foxing
  const edge = ctx.createLinearGradient(0, 0, W, 0);
  edge.addColorStop(0, 'rgba(90,62,32,0.32)'); edge.addColorStop(0.09, 'rgba(90,62,32,0)');
  edge.addColorStop(0.91, 'rgba(90,62,32,0)'); edge.addColorStop(1, 'rgba(90,62,32,0.32)');
  ctx.fillStyle = edge; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = `rgba(120,84,44,${0.05 + r() * 0.12})`;
    ctx.beginPath(); ctx.arc(r() * W, r() * H, 2 + r() * 9, 0, Math.PI * 2); ctx.fill();
  }
  return c;
}

export function parchmentBlank(seed = 63) {
  const r = rng(seed);
  const W = 1024, H = 640;
  const { c, ctx } = canvas2d(W, H);
  ctx.fillStyle = '#dcc69c'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 700; i++) {
    ctx.strokeStyle = `rgba(${140 + r() * 50 | 0},${110 + r() * 40 | 0},${72 + r() * 30 | 0},${0.04 + r() * 0.08})`;
    ctx.lineWidth = 0.5 + r();
    const y = r() * H;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + (r() - 0.5) * 2); ctx.stroke();
  }
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(150,116,66,${0.04 + r() * 0.10})`;
    ctx.beginPath(); ctx.arc(r() * W, r() * H, 3 + r() * 30, 0, Math.PI * 2); ctx.fill();
  }
  const edge = ctx.createLinearGradient(0, 0, 0, H);
  edge.addColorStop(0, 'rgba(90,62,32,0.20)'); edge.addColorStop(0.1, 'rgba(90,62,32,0)');
  edge.addColorStop(0.9, 'rgba(90,62,32,0)'); edge.addColorStop(1, 'rgba(90,62,32,0.24)');
  ctx.fillStyle = edge; ctx.fillRect(0, 0, W, H);
  return c;
}

/* ── papyrus page of handwriting (abstract strokes, no real words) ── */

export function parchmentText(seed = 63) {
  const r = rng(seed);
  const W = 1024, H = 640;
  const { c, ctx } = canvas2d(W, H);
  ctx.fillStyle = '#ddc79d'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) {
    const x = r() * W, y = r() * H, s = 40 + r() * 160;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    g.addColorStop(0, r() > 0.5 ? 'rgba(242,226,190,0.20)' : 'rgba(172,142,100,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // faint ruled fibres
  for (let i = 0; i < 380; i++) {
    ctx.strokeStyle = `rgba(${150 + r() * 40 | 0},${120 + r() * 30 | 0},${82 + r() * 24 | 0},${0.04 + r() * 0.06})`;
    ctx.lineWidth = 0.5 + r();
    const y = r() * H;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + (r() - 0.5) * 3); ctx.stroke();
  }
  const ink = 'rgba(50,32,15,0.82)';
  ctx.strokeStyle = ink; ctx.fillStyle = ink;
  ctx.lineCap = 'round';
  // three columns of cursive, right-to-left
  const cols = [W - 360, W - 660, W - 960];
  const colW = 240, top = 64, lineH = 19;
  for (let ci = 0; ci < 3; ci++) {
    let y = top;
    for (let ln = 0; ln < 25; ln++) {
      let x = cols[ci] + 6 + r() * 8;
      const end = cols[ci] + colW - (ln > 22 ? colW * 0.45 : 4 + r() * 14);
      while (x < end) {
        // a word: short run of joined bumps
        const wl = 14 + r() * 34;
        ctx.lineWidth = 1.5 + r() * 0.9;
        ctx.beginPath();
        ctx.moveTo(x, y + (r() - 0.5) * 2);
        let px = x;
        const bumps = 3 + (r() * 4 | 0);
        for (let b = 0; b < bumps; b++) {
          const step = wl / bumps;
          const amp = (2.2 + r() * 3.4) * (b % 2 ? -1 : 1);
          ctx.quadraticCurveTo(px + step * 0.5, y + amp, px + step, y + (r() - 0.5) * 2);
          px += step;
        }
        ctx.stroke();
        x += wl + 5 + r() * 7;
      }
      // occasional tall letter at line start
      if (r() < 0.22) {
        ctx.lineWidth = 2;
        ctx.beginPath();
        const lx = cols[ci] + 1, ly = y;
        ctx.moveTo(lx, ly + 5); ctx.lineTo(lx + 1.5, ly - 7);
        ctx.moveTo(lx + 1.5, ly - 7); ctx.quadraticCurveTo(lx + 9, ly - 5, lx + 5, ly + 6);
        ctx.stroke();
      }
      y += lineH;
    }
  }
  // red rubric heading, top right column
  ctx.strokeStyle = 'rgba(142,52,30,0.72)';
  ctx.lineWidth = 2.4;
  for (let k = 0; k < 3; k++) {
    const y = 30 + k * 8;
    ctx.beginPath(); ctx.moveTo(W - 330, y);
    for (let x = W - 330; x < W - 200; x += 12) ctx.lineTo(x, y + (r() - 0.5) * 4);
    ctx.stroke();
  }
  // edge darkening + foxing
  const edge = ctx.createLinearGradient(0, 0, W, 0);
  edge.addColorStop(0, 'rgba(90,62,32,0.32)'); edge.addColorStop(0.09, 'rgba(90,62,32,0)');
  edge.addColorStop(0.91, 'rgba(90,62,32,0)'); edge.addColorStop(1, 'rgba(90,62,32,0.32)');
  ctx.fillStyle = edge; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = `rgba(120,84,44,${0.05 + r() * 0.1})`;
    ctx.beginPath(); ctx.arc(r() * W, r() * H, 2 + r() * 9, 0, Math.PI * 2); ctx.fill();
  }
  return c;
}

/* ── painted automaton-theatre backdrop ───────────────── */

export function backdropTexture(seed = 71) {
  const r = rng(seed);
  const W = 1024, H = 768;
  const { c, ctx } = canvas2d(W, H);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#2c2016'); sky.addColorStop(0.55, '#402918'); sky.addColorStop(1, '#24160e');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // painted columns
  for (const x of [120, 904]) {
    ctx.fillStyle = 'rgba(190,150,96,0.5)';
    ctx.fillRect(x - 34, 60, 68, 560);
    ctx.fillStyle = 'rgba(90,58,30,0.55)';
    for (let k = 0; k < 6; k++) ctx.fillRect(x - 34 + k * 12, 60, 2, 560);
    ctx.fillStyle = 'rgba(220,178,116,0.55)';
    ctx.fillRect(x - 52, 46, 104, 24);
    ctx.fillRect(x - 52, 606, 104, 24);
  }
  // ivy
  for (let i = 0; i < 90; i++) {
    const x = r() * W, y = r() * H;
    if (Math.abs(x - 512) < 240 && y > 250) continue;
    ctx.strokeStyle = `rgba(${46 + r() * 30 | 0},${64 + r() * 30 | 0},${34 + r() * 22 | 0},${0.25 + r() * 0.4})`;
    ctx.lineWidth = 1 + r() * 2;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 20, y + 20, x - 12, y + 46, x + 18, y + 70);
    ctx.stroke();
    ctx.fillStyle = `rgba(${54 + r() * 26 | 0},${76 + r() * 26 | 0},${40 + r() * 20 | 0},0.4)`;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath(); ctx.ellipse(x + r() * 34 - 12, y + k * 16 + r() * 10, 7, 4, r() * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // mask silhouette: tragic, low contrast
  ctx.fillStyle = 'rgba(168,126,78,0.55)';
  ctx.beginPath();
  ctx.ellipse(512, 330, 96, 128, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(34,22,13,0.6)';
  ctx.beginPath(); ctx.ellipse(474, 304, 20, 11, -0.18, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(550, 304, 20, 11, 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(512, 324); ctx.lineTo(501, 366); ctx.lineTo(523, 366); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(34,22,13,0.55)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(470, 416); ctx.quadraticCurveTo(512, 392, 554, 416); ctx.stroke();
  // thyrsus
  ctx.strokeStyle = 'rgba(170,128,74,0.55)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(790, 660); ctx.lineTo(742, 300); ctx.stroke();
  ctx.fillStyle = 'rgba(96,120,70,0.5)';
  ctx.beginPath(); ctx.arc(738, 276, 34, 0, Math.PI * 2); ctx.fill();
  // paint wear
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(20,12,7,${0.05 + r() * 0.12})`;
    ctx.beginPath(); ctx.arc(r() * W, r() * H, 1 + r() * 6, 0, Math.PI * 2); ctx.fill();
  }
  return c;
}

export function labelPlateTexture(lines = ['HERON', 'PNEUMATICS']) {
  const { c, ctx } = canvas2d(512, 256);
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = 'rgba(240,220,180,0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 476, 220);
  ctx.fillStyle = 'rgba(246,232,206,0.92)';
  ctx.textAlign = 'center';
  ctx.font = '500 34px "Avenir Next", "Helvetica Neue", sans-serif';
  lines.forEach((ln, i) => ctx.fillText(ln, 256, 108 + i * 54));
  return c;
}

/* ── sky ───────────────────────────────────────────────── */

export function makeSky(top = '#22394e', horizon = '#c88a4e', bottom = '#3a2a1c') {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uHorizon: { value: new THREE.Color(horizon) },
      uBottom: { value: new THREE.Color(bottom) },
      uSunDir: { value: new THREE.Vector3(0.55, 0.06, -0.83).normalize() },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 uTop, uHorizon, uBottom, uSunDir;
      uniform float uTime;
      void main(){
        float h = vDir.y;
        vec3 col = mix(uHorizon, uTop, smoothstep(0.02, 0.62, h));
        col = mix(uBottom, col, smoothstep(-0.30, 0.02, h));
        float s = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
        col += vec3(1.0,0.55,0.22) * pow(s, 90.0) * 1.4;
        col += vec3(1.0,0.42,0.16) * pow(s, 12.0) * 0.26;
        col += vec3(0.9,0.5,0.24) * pow(1.0 - abs(h), 8.0) * 0.06;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat);
  mesh.frustumCulled = false;
  return { mesh, mat };
}

/* ── particles ─────────────────────────────────────────── */

export function makeParticles({
  count = 120, box = [4, 4, 4], origin = [0, 0, 0], color = 0xffc886,
  size = 2.4, speed = 0.25, opacity = 0.5, seed = 5, drift = 0.15, additive = true,
}) {
  const r = rng(seed);
  const pos = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (r() - 0.5) * box[0];
    pos[i * 3 + 1] = (r() - 0.5) * box[1];
    pos[i * 3 + 2] = (r() - 0.5) * box[2];
    phase[i] = r();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uSize: { value: size },
      uOpacity: { value: opacity },
      uBox: { value: new THREE.Vector3(...box) },
      uSpeed: { value: speed },
      uDrift: { value: drift },
      uPix: { value: 1 },
    },
    vertexShader: `
      attribute float aPhase;
      uniform float uTime, uSpeed, uDrift, uSize;
      uniform vec3 uBox;
      varying float vA;
      void main(){
        vec3 p = position;
        float ph = aPhase * 6.2831;
        p.y = mod(p.y + uBox.y * 0.5 + uTime * uSpeed * (0.5 + aPhase), uBox.y) - uBox.y * 0.5;
        p.x += sin(uTime * 0.31 + ph) * uDrift;
        p.z += cos(uTime * 0.23 + ph * 1.7) * uDrift;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (0.4 + aPhase) * 6.0 / max(-mv.z, 1.0);
        vA = 0.35 + 0.65 * aPhase;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying float vA;
      void main(){
        vec2 d = gl_PointCoord - 0.5;
        float a = smoothstep(0.5, 0.05, length(d));
        gl_FragColor = vec4(uColor, a * uOpacity * vA);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.position.set(...origin);
  points.frustumCulled = false;
  return { points, mat };
}

export function glowSprite(inner = 'rgba(255,240,205,1)', mid = 'rgba(255,180,96,0.40)') {
  const tex = new THREE.CanvasTexture(glowTexture(inner, mid));
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: 0.9,
  });
  return new THREE.Sprite(mat);
}

export function flameSprite(w = 1, h = 1) {
  const W = 220, H = 440;
  const { c, ctx } = canvas2d(W, H);
  const r = rng(31);
  ctx.clearRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  const baseY = H - 18;
  const topY = 24;

  const silhouette = (cx, height, width, phase, seed) => {
    const p = new Path2D();
    const n = 64;
    const left = [], right = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const y = baseY - Math.pow(t, 0.94) * height;
      const narrowed = Math.pow(1 - Math.pow(t, 1.7), 0.5);
      const hw = width * narrowed * (0.82 + 0.18 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.06)));
      const wob = Math.sin(t * 7.1 + phase) * width * 0.1 * t
        + Math.sin(t * 15.3 + phase * 2 + seed) * width * 0.045 * t
        + (r() - 0.5) * width * 0.05 * (0.3 + t);
      const xL = cx + wob - hw * 0.5;
      const xR = cx + wob + hw * 0.5;
      left.push([xL, y]); right.push([xR, y]);
    }
    p.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i < left.length; i++) p.lineTo(left[i][0], left[i][1]);
    p.lineTo(cx + Math.sin(phase) * width * 0.1, baseY - height - width * 0.12);
    for (let i = right.length - 1; i >= 0; i--) p.lineTo(right[i][0], right[i][1]);
    p.closePath();
    return p;
  };

  const paint = (path, bottom, alpha) => {
    const g = ctx.createLinearGradient(0, baseY + 8, 0, baseY - 430);
    g.addColorStop(0, `rgba(${bottom.join(',')},${alpha})`);
    g.addColorStop(0.22, `rgba(255,224,150,${alpha * 0.92})`);
    g.addColorStop(0.5, 'rgba(255,170,72,0.72)');
    g.addColorStop(0.78, 'rgba(250,106,34,0.34)');
    g.addColorStop(1, 'rgba(224,52,16,0.02)');
    ctx.fillStyle = g;
    ctx.fill(path);
  };

  ctx.filter = 'blur(3.2px)';
  // broad outer glow shape
  paint(silhouette(W / 2, 380, 150, 0.4, 1), [255, 150, 60], 0.35);
  // three main tongues
  paint(silhouette(W / 2 - 16, 330, 92, 1.7, 2), [255, 170, 60], 0.7);
  paint(silhouette(W / 2 + 18, 300, 84, 3.9, 3), [255, 176, 72], 0.62);
  paint(silhouette(W / 2 + 2, 390, 104, 2.6, 4), [255, 190, 90], 0.85);
  // inner hot bodies
  paint(silhouette(W / 2, 250, 62, 5.1, 5), [255, 235, 170], 0.85);
  paint(silhouette(W / 2 + 4, 170, 44, 4.2, 6), [255, 248, 210], 0.95);
  ctx.filter = 'none';

  // core glow at the base (radial, smooth)
  const core = ctx.createRadialGradient(W / 2, baseY - 26, 2, W / 2, baseY - 26, 62);
  core.addColorStop(0, 'rgba(255,255,235,0.95)');
  core.addColorStop(0.35, 'rgba(255,225,150,0.55)');
  core.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.ellipse(W / 2, baseY - 26, 42, 30, 0, 0, Math.PI * 2); ctx.fill();

  // sparks
  for (let i = 0; i < 7; i++) {
    const xx = W / 2 + (r() - 0.5) * 60, y = 18 + r() * 120, s2 = 0.8 + r() * 1.5;
    const g2 = ctx.createRadialGradient(xx, y, 0, xx, y, s2 * 2.4);
    g2.addColorStop(0, `rgba(255,225,170,${0.35 + r() * 0.35})`);
    g2.addColorStop(1, 'rgba(255,110,30,0)');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.arc(xx, y, s2 * 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.92,
  }));
  sp.scale.set(w, h, 1);
  return sp;
}

/* ── shared materials factory ──────────────────────────── */

function makeEnvMap() {
  const { c, ctx } = canvas2d(256, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#4c3d2c');
  g.addColorStop(0.46, '#241b12');
  g.addColorStop(1, '#070605');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 128);
  const spot = ctx.createRadialGradient(58, 30, 0, 58, 30, 52);
  spot.addColorStop(0, 'rgba(255,196,130,0.85)');
  spot.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = spot; ctx.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeMaterials() {
  const bronze = bronzeMaps(31);
  const bronzeLight = bronzeMaps(37);
  const wood = woodMaps(41);
  const woodDark = woodMaps(43, true);
  const plaster = plasterMaps(51);
  const plasterDark = plasterMaps(53, '#8f7b5d');
  const env = makeEnvMap();
  const marbleTex = texFromCanvas(makeMarbleTexture(21), { repeat: [1, 1] });
  const M = {
    marble: new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xf0e7d3, roughness: 0.4, metalness: 0.02, envMap: env, envMapIntensity: 0.3 }),
    limestone: new THREE.MeshStandardMaterial({ map: plaster.map, bumpMap: plaster.bump, bumpScale: 0.015, color: 0xd8c8a8, roughness: 0.8 }),
    limestoneDark: new THREE.MeshStandardMaterial({ map: plasterDark.map, bumpMap: plasterDark.bump, bumpScale: 0.02, color: 0x9a8564, roughness: 0.86 }),
    bronze: new THREE.MeshStandardMaterial({ map: bronze.map, roughnessMap: bronze.rough, bumpMap: bronze.bump, bumpScale: 0.004, color: 0xc98a4c, roughness: 0.36, metalness: 0.8, envMap: env, envMapIntensity: 1.0 }),
    bronzeDark: new THREE.MeshStandardMaterial({ map: bronzeLight.map, roughnessMap: bronzeLight.rough, bumpMap: bronzeLight.bump, bumpScale: 0.005, color: 0xa96f3c, roughness: 0.44, metalness: 0.74, envMap: env, envMapIntensity: 0.8 }),
    wood: new THREE.MeshStandardMaterial({ map: wood.map, roughnessMap: wood.rough, bumpMap: wood.bump, bumpScale: 0.012, color: 0x8a5c32, roughness: 0.82 }),
    woodDark: new THREE.MeshStandardMaterial({ map: woodDark.map, roughnessMap: woodDark.rough, bumpMap: woodDark.bump, bumpScale: 0.016, color: 0x5a3a22, roughness: 0.86 }),
    papyrus: new THREE.MeshStandardMaterial({ color: 0xe6d2a8, roughness: 0.93, metalness: 0, side: THREE.DoubleSide }),
    coinGold: new THREE.MeshStandardMaterial({ color: 0xffd27a, metalness: 0.9, roughness: 0.22, emissive: 0x5a3a08, emissiveIntensity: 0.5, envMap: env, envMapIntensity: 1.2 }),
    waterSurface: new THREE.MeshStandardMaterial({ color: 0x9ed6c9, roughness: 0.04, metalness: 0.16, transparent: true, opacity: 0.85, emissive: 0x17433d, emissiveIntensity: 0.6, envMap: env, envMapIntensity: 0.7 }),
    waterShared: new THREE.MeshStandardMaterial({ color: 0xcfeae2, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.9, emissive: 0x2a4a42, emissiveIntensity: 0.5 }),
    water: new THREE.MeshStandardMaterial({ color: 0x2c5a55, roughness: 0.16, metalness: 0.08, transparent: true, opacity: 0.82, emissive: 0x08201d, emissiveIntensity: 0.22, envMap: env, envMapIntensity: 0.5 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xd8e4e6, roughness: 0.16, metalness: 0.0, transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.35 }),
    fire: new THREE.MeshStandardMaterial({ color: 0xe8641f, emissive: 0xe8641f, emissiveIntensity: 2.2, roughness: 0.8 }),
    cloth: new THREE.MeshStandardMaterial({ color: 0x6b2e1e, roughness: 0.95, side: THREE.DoubleSide }),
    floor: new THREE.MeshStandardMaterial({ color: 0x14110d, roughness: 0.28, metalness: 0.15 }),
    black: new THREE.MeshStandardMaterial({ color: 0x070707, roughness: 0.9 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xc98a3e, roughness: 0.28, metalness: 0.85, envMap: env, envMapIntensity: 0.8 }),
  };
  return M;
}
