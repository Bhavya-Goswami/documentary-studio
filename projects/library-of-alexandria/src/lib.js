import * as THREE from 'three';

export function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function hash2(i, j, seed) {
  let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function vnoise(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x, y, oct = 4, lac = 2, gain = 0.5, seed = 0) {
  let s = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    s += amp * vnoise(x * f, y * f, seed + i * 17);
    norm += amp; amp *= gain; f *= lac;
  }
  return s / norm;
}

export function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, ctx: c.getContext('2d') };
}

export function texFromCanvas(c, { repeat = [1, 1], srgb = true, wrap = THREE.RepeatWrapping } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = wrap;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/* ── ground ── */
export function makeSandTexture(seed = 7) {
  const { c, ctx } = canvas2d(1024, 1024);
  const r = rng(seed);
  ctx.fillStyle = '#c9ac84';
  ctx.fillRect(0, 0, 1024, 1024);
  // large tonal variation
  for (let i = 0; i < 70; i++) {
    const x = r() * 1024, y = r() * 1024, s = 90 + r() * 260;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    const light = r() > 0.5;
    g.addColorStop(0, light ? 'rgba(226,205,168,0.13)' : 'rgba(158,130,96,0.13)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 1024);
  }
  // wind streaks
  for (let i = 0; i < 240; i++) {
    ctx.strokeStyle = `rgba(${120 + r() * 40 | 0},${100 + r() * 30 | 0},${74 + r() * 26 | 0},${0.04 + r() * 0.05})`;
    ctx.lineWidth = 0.6 + r() * 2.2;
    const y = r() * 1024, x = r() * 1024, len = 40 + r() * 200;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + len * 0.4, y - 6 - r() * 10, x + len * 0.7, y + 4, x + len, y + r() * 8 - 4);
    ctx.stroke();
  }
  // grain
  const img = ctx.getImageData(0, 0, 1024, 1024);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 16;
    d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.9;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function makeStoneTexture(seed = 11, base = [222, 206, 176]) {
  const { c, ctx } = canvas2d(1024, 1024);
  const r = rng(seed);
  ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
  ctx.fillRect(0, 0, 1024, 1024);
  // ashlar courses
  const rows = 8;
  const rh = 1024 / rows;
  for (let row = 0; row < rows; row++) {
    const offset = (row % 2) * rh * 0.9;
    for (let x = -rh; x < 1024; x += rh * 1.8) {
      const bx = x + offset, bw = rh * 1.8 - 3;
      const tone = (r() - 0.5) * 22;
      ctx.fillStyle = `rgba(${base[0] + tone | 0},${base[1] + tone | 0},${base[2] + tone * 0.8 | 0},0.9)`;
      ctx.fillRect(bx + 1.5, row * rh + 1.5, bw, rh - 3);
      ctx.strokeStyle = 'rgba(120,104,82,0.16)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 1.5, row * rh + 1.5, bw, rh - 3);
    }
  }
  // weathering blotches
  for (let i = 0; i < 90; i++) {
    const x = r() * 1024, y = r() * 1024, s = 20 + r() * 120;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    g.addColorStop(0, r() > 0.5 ? 'rgba(150,132,104,0.10)' : 'rgba(236,225,203,0.10)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 1024);
  }
  const img = ctx.getImageData(0, 0, 1024, 1024);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 12;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function makeMarbleTexture(seed = 21) {
  const { c, ctx } = canvas2d(1024, 1024);
  const r = rng(seed);
  ctx.fillStyle = '#f0e7d3';
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 46; i++) {
    const x = r() * 1024, y = r() * 1024;
    const len = 300 + r() * 700;
    const ang = r() * Math.PI;
    ctx.strokeStyle = `rgba(158,143,116,${0.03 + r() * 0.07})`;
    ctx.lineWidth = 0.5 + r() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(
      x + Math.cos(ang) * len * 0.33 + (r() - 0.5) * 90, y + Math.sin(ang) * len * 0.33 + (r() - 0.5) * 90,
      x + Math.cos(ang) * len * 0.66 + (r() - 0.5) * 90, y + Math.sin(ang) * len * 0.66 + (r() - 0.5) * 90,
      x + Math.cos(ang) * len, y + Math.sin(ang) * len,
    );
    ctx.stroke();
  }
  const img = ctx.getImageData(0, 0, 1024, 1024);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 7;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function makeWaterNormal(seed = 5) {
  const S = 512;
  const heights = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S;
      heights[y * S + x] =
        0.5 * fbm(u * 14, v * 14, 4, 2, 0.5, seed) +
        0.5 * fbm(u * 38 + 3.7, v * 38 + 9.1, 3, 2.1, 0.55, seed + 5);
    }
  }
  const { c, ctx } = canvas2d(S, S);
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const at = (x, y) => heights[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 9;
      const dy = (at(x, y + 1) - at(x, y - 1)) * 9;
      const n = new THREE.Vector3(-dx, -dy, 1).normalize();
      const i = (y * S + x) * 4;
      d[i] = (n.x * 0.5 + 0.5) * 255;
      d[i + 1] = (n.y * 0.5 + 0.5) * 255;
      d[i + 2] = (n.z * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function glowTexture(inner = 'rgba(255,236,200,1)', mid = 'rgba(255,196,120,0.45)') {
  const { c, ctx } = canvas2d(512, 512);
  const g = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
  const stops = [[0, inner], [0.08, inner.replace(/[\d.]+\)$/, '0.85)')], [0.2, mid],
    [0.38, mid.replace(/[\d.]+\)$/, '0.18)')], [0.62, 'rgba(255,180,110,0.06)'], [1, 'rgba(255,170,100,0)']];
  for (const [o, col] of stops) g.addColorStop(o, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  return c;
}

export function makePalm(seed = 1, height = 7.5) {
  const r = rng(seed);
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a7457, roughness: 0.95 });
  const trunks = [];
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, height, 7), trunkMat);
  trunk.position.y = height / 2;
  trunk.rotation.z = (r() - 0.5) * 0.08;
  g.add(trunk);
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x55693a, roughness: 0.82, side: THREE.DoubleSide });
  const n = 12;
  for (let i = 0; i < n; i++) {
    const len = 3.8 + r() * 1.3;
    const geo = new THREE.PlaneGeometry(1.05, len, 2, 7);
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const y = pos.getY(v);
      const f = (y + len / 2) / len;
      pos.setX(v, pos.getX(v) * (1 - f * 0.72));
      pos.setZ(v, -f * f * len * 0.55 + Math.sin(f * Math.PI) * 0.06);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, frondMat);
    m.position.y = height - 0.1;
    m.rotation.y = (i / n) * Math.PI * 2 + r() * 0.26;
    m.rotation.x = 0.5 + r() * 0.55;
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

/* ── interior textures ── */
export function makePapyrusTexture(seed = 3) {
  const r = rng(seed);
  const W = 2048, H = 1024;
  const { c, ctx } = canvas2d(W, H);
  ctx.fillStyle = '#dfc9a0';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    const x = r() * W, y = r() * H, s = 60 + r() * 220;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    g.addColorStop(0, r() > 0.5 ? 'rgba(236,219,184,0.20)' : 'rgba(178,148,105,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // fibres
  for (let i = 0; i < 900; i++) {
    ctx.strokeStyle = `rgba(${150 + r() * 40 | 0},${122 + r() * 34 | 0},${84 + r() * 30 | 0},${0.05 + r() * 0.08})`;
    ctx.lineWidth = 0.5 + r();
    const y = r() * H, x = r() * W, len = 30 + r() * 260;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (r() - 0.5) * 4); ctx.stroke();
  }
  for (let i = 0; i < 260; i++) {
    ctx.strokeStyle = `rgba(120,96,66,${0.03 + r() * 0.05})`;
    ctx.lineWidth = 0.5 + r() * 1.6;
    const x = r() * W, y = r() * H, len = 40 + r() * 300;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 3, y + len); ctx.stroke();
  }
  // genuine Euclid, Elements I: definitions (decorative, no invented quotation)
  const cols = [
    ['ΣΗΜΕΙΟΝ', 'ΕΣΤΙΝ ΟΥ', 'ΜΟΡΙΟΝ', 'ΟΥΘΕΝ'],
    ['ΓΡΑΜΜΗ ΔΕ', 'ΜΗΚΟΣ', 'ΑΠΛΑΤΕΣ'],
    ['ΕΠΙΦΑΝΕΙΑ', 'ΔΕ ΕΣΤΙΝ Ο', 'ΜΟΝΟΝ ΜΗΚΟΣ', 'ΚΑΙ ΠΛΑΤΟΣ', 'ΕΧΟΝ'],
    ['ΕΥΘΕΙΑ', 'ΓΡΑΜΜΗ ΕΣΤΙΝ', 'ΗΤΙΣ ΕΞ ΙΣΟΥ', 'ΤΟΙΣ ΕΦ ΕΑΥΤΗΣ', 'ΣΗΜΕΙΟΙΣ', 'ΚΕΙΤΑΙ'],
  ];
  ctx.fillStyle = 'rgba(48,32,16,0.9)';
  ctx.font = '600 58px "Times New Roman", "Didot", serif';
  ctx.textBaseline = 'top';
  cols.forEach((lines, ci) => {
    const x = 150 + ci * 470;
    lines.forEach((ln, li) => {
      if (x + ln.length * 34 < W - 60) ctx.fillText(ln, x, 210 + li * 96);
    });
  });
  // edge darkening
  const edge = ctx.createLinearGradient(0, 0, W, 0);
  edge.addColorStop(0, 'rgba(90,64,36,0.28)'); edge.addColorStop(0.08, 'rgba(90,64,36,0)');
  edge.addColorStop(0.92, 'rgba(90,64,36,0)'); edge.addColorStop(1, 'rgba(90,64,36,0.28)');
  ctx.fillStyle = edge; ctx.fillRect(0, 0, W, H);
  return c;
}

export function makeStreakTexture() {
  const { c, ctx } = canvas2d(256, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, 'rgba(255,222,170,0.85)');
  g.addColorStop(0.55, 'rgba(255,206,140,0.30)');
  g.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 512);
  const m = ctx.createLinearGradient(0, 0, 256, 0);
  m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.5, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = m; ctx.fillRect(0, 0, 256, 512);
  return c;
}

export function makeFacadeTexture(seed = 9) {
  const r = rng(seed);
  const { c, ctx } = canvas2d(256, 512);
  ctx.fillStyle = '#141a1f'; ctx.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 7; x++) {
      const on = r() < 0.42;
      ctx.fillStyle = on
        ? `rgba(${232 + r() * 20 | 0},${196 + r() * 30 | 0},${140 + r() * 40 | 0},${0.55 + r() * 0.45})`
        : 'rgba(30,38,46,0.9)';
      ctx.fillRect(14 + x * 34, 12 + y * 31, 20, 16);
    }
  }
  return c;
}

export function makeEarthTexture() {
  const W = 2048, H = 1024;
  const r = rng(77);
  const { c, ctx } = canvas2d(W, H);
  const P = (lon, lat) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H];
  ctx.fillStyle = '#1b4350'; ctx.fillRect(0, 0, W, H);
  // soft ocean variation
  for (let i = 0; i < 60; i++) {
    const x = r() * W, y = r() * H, s = 80 + r() * 260;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    g.addColorStop(0, 'rgba(52,104,116,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  const land = [
    // Europe
    [[-9,36],[-6,43],[-2,48],[2,51],[5,58],[10,58],[12,62],[18,65],[24,70],[32,70],[38,66],[42,60],[46,58],[48,54],[44,50],[40,46],[30,45],[26,40],[22,38],[18,40],[14,38],[12,44],[6,43],[3,42],[-2,36]],
    // Africa
    [[-16,28],[-10,34],[0,36],[10,37],[18,33],[24,32],[32,31],[35,28],[38,22],[42,15],[44,10],[48,4],[42,-2],[40,-10],[36,-18],[33,-26],[28,-32],[22,-34],[18,-33],[14,-24],[12,-16],[9,-6],[6,4],[0,5],[-8,4],[-14,10],[-18,18],[-17,24]],
    // Asia
    [[26,40],[36,42],[45,40],[50,36],[56,25],[60,25],[66,22],[74,18],[80,8],[86,16],[92,20],[98,10],[100,2],[98,-6],[104,-8],[112,-8],[118,-9],[120,-2],[116,4],[118,12],[110,18],[108,22],[104,28],[96,34],[88,30],[80,28],[72,34],[66,38],[60,44],[50,48],[42,48],[36,46],[32,44]],
    // Britain-ish + islands
    [[-6,50],[-4,56],[-6,58],[-3,59],[0,54],[-1,51]],
  ];
  ctx.fillStyle = '#d8c298';
  for (const poly of land) {
    ctx.beginPath();
    poly.forEach(([lon, lat], i) => {
      const [x, y] = P(lon, lat);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(92,70,44,0.8)'; ctx.lineWidth = 4; ctx.stroke();
  }
  // terrain grain inside land (clip to land)
  ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 500; i++) {
    const x = r() * W, y = r() * H;
    ctx.fillStyle = `rgba(${120 + r() * 60 | 0},${100 + r() * 40 | 0},${70 + r() * 30 | 0},0.10)`;
    ctx.beginPath(); ctx.arc(x, y, 4 + r() * 22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  // antique graticule
  ctx.strokeStyle = 'rgba(232,201,143,0.20)';
  ctx.lineWidth = 1.6;
  for (let lon = -180; lon <= 180; lon += 30) {
    const x = P(lon, 0)[0];
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = P(0, lat)[1];
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(232,201,143,0.34)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
  return c;
}

export function makeColumnGeoms(h = 8) {
  const shaft = new THREE.CylinderGeometry(h * 0.062, h * 0.075, h, 12);
  shaft.translate(0, h / 2, 0);
  const base = new THREE.BoxGeometry(h * 0.2, h * 0.07, h * 0.2);
  base.translate(0, h * 0.035, 0);
  const cap = new THREE.BoxGeometry(h * 0.19, h * 0.07, h * 0.19);
  cap.translate(0, h * 0.965, 0);
  return { shaft, base, cap, h };
}
