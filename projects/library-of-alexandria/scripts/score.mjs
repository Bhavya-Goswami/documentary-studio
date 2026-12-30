import fs from 'node:fs';

const SR = 48000, DUR = 90, N = SR * DUR;
const L = new Float32Array(N), Rt = new Float32Array(N);
const add = (buf, i, v) => { if (i >= 0 && i < N) buf[i] += v; };
let seed = 1234567;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const f = (m) => 440 * Math.pow(2, (m - 69) / 12); // midi -> Hz
// chords as midi note lists
const chords = [
  { t0: 0.0, t1: 23.0, notes: [38, 45, 50, 53, 57], gain: 0.50 },   // D2 A2 D3 F3 A3
  { t0: 23.0, t1: 38.0, notes: [41, 48, 53, 57, 60], gain: 0.46 },  // F2 C3 F3 A3 C4
  { t0: 38.0, t1: 44.6, notes: [38, 45, 53, 62], gain: 0.42 },      // Dm sparse
  { t0: 44.6, t1: 50.2, notes: [43, 50, 55, 58], gain: 0.44 },      // Gm
  { t0: 50.2, t1: 55.0, notes: [41, 48, 57, 60], gain: 0.44 },      // F
  { t0: 55.0, t1: 58.66, notes: [46, 53, 58, 62], gain: 0.46 },     // Bb tension
  { t0: 58.66, t1: 72.0, notes: [38, 45, 50, 56], gain: 0.50 },     // Dm low
  { t0: 72.0, t1: 77.66, notes: [46, 53, 58, 65], gain: 0.46 },     // Bb
  { t0: 77.66, t1: 85.0, notes: [38, 50, 54, 57, 62], gain: 0.52 }, // D major add9
  { t0: 85.0, t1: 90.0, notes: [38, 45, 50, 57], gain: 0.40 },      // resolve
];

function fadeEnv(t, t0, t1, a = 1.6, r = 1.8) {
  if (t < t0 || t > t1) return 0;
  const inG = Math.min(1, (t - t0) / a), outG = Math.min(1, (t1 - t) / r);
  return Math.max(0, Math.min(inG, outG));
}

for (const ch of chords) {
  const i0 = Math.floor(ch.t0 * SR), i1 = Math.min(N, Math.ceil(ch.t1 * SR));
  const freqs = ch.notes.map(f);
  for (let i = i0; i < i1; i++) {
    const t = i / SR;
    const env = fadeEnv(t, ch.t0, ch.t1);
    if (env <= 0) continue;
    let s = 0;
    for (let k = 0; k < freqs.length; k++) {
      const fr = freqs[k];
      const det = 1 + (k % 2 ? 0.0011 : -0.0007);
      const lfo = 1 + 0.18 * Math.sin(2 * Math.PI * (0.07 + k * 0.013) * t + k * 1.7);
      s += Math.sin(2 * Math.PI * fr * det * t) * lfo * 0.6 + Math.sin(2 * Math.PI * fr * 2 * det * t + 0.4) * 0.12;
    }
    const v = (s / freqs.length) * ch.gain * env;
    L[i] += v * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.05 * t));
    Rt[i] += v * (0.5 - 0.5 * Math.sin(2 * Math.PI * 0.05 * t + 0.3));
  }
}

// sea air: lowpassed noise with slow swell
let lpL = 0, lpR = 0, lp2L = 0, lp2R = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const nL = rnd() * 2 - 1, nR = rnd() * 2 - 1;
  lpL += (nL - lpL) * 0.045; lp2L += (lpL - lp2L) * 0.045;
  lpR += (nR - lpR) * 0.045; lp2R += (lpR - lp2R) * 0.045;
  const swell = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.055 * t + 1.2);
  const breathe = fadeEnv(t, 0, DUR, 6, 6);
  const g = 0.05 * (0.35 + 0.65 * swell) * breathe;
  L[i] += lp2L * g * 3; Rt[i] += lp2R * g * 3;
}

// soft low pulse during the decline
for (let tp = 55.6; tp < 71.6; tp += 2.7) {
  const amp = 0.10 * fadeEnv(tp, 55.4, 72.4, 0.4, 1.2);
  const i0 = Math.floor(tp * SR);
  for (let j = 0; j < SR * 1.6 && i0 + j < N; j++) {
    const tt = j / SR;
    const th = Math.sin(2 * Math.PI * 52 * tt) * Math.exp(-tt * 5.5) * amp;
    L[i0 + j] += th; Rt[i0 + j] += th;
  }
}

// paper rustle accents
const rustles = [6.4, 14.2, 26.5, 31.8, 41.2, 47.0, 62.0, 67.5];
for (const tr of rustles) {
  const i0 = Math.floor(tr * SR);
  for (let j = 0; j < SR * 0.28 && i0 + j < N; j++) {
    const tt = j / SR;
    const env = Math.sin(Math.PI * (j / (SR * 0.28)));
    let n = rnd() * 2 - 1;
    n = n - (n * 0.5); // brighten crudely via gain
    const v = n * env * 0.012;
    L[i0 + j] += v; Rt[i0 + j] += v * 0.8;
  }
}

// bell plucks at title moments
const bells = [[74.6, 86, 0.16], [77.9, 81, 0.13], [80.7, 78, 0.12], [83.3, 86, 0.15], [86.4, 74, 0.09]];
for (const [tb, note, amp] of bells) {
  const fr = f(note), i0 = Math.floor(tb * SR);
  for (let j = 0; j < SR * 3 && i0 + j < N; j++) {
    const tt = j / SR;
    const env = Math.exp(-tt * 1.9) * Math.min(1, tt / 0.004);
    const s = Math.sin(2 * Math.PI * fr * tt) + 0.35 * Math.sin(2 * Math.PI * fr * 2.01 * tt + 0.2) + 0.14 * Math.sin(2 * Math.PI * fr * 2.99 * tt);
    L[i0 + j] += s * env * amp; Rt[i0 + j] += s * env * amp * 0.92;
  }
}

// gentle tanh saturation + peak normalize
let peak = 0;
for (let i = 0; i < N; i++) {
  L[i] = Math.tanh(L[i] * 1.6); Rt[i] = Math.tanh(Rt[i] * 1.6);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rt[i]));
}
const norm = 0.5 / peak;

const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8);
buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * norm * 32767))), 44 + i * 4);
  buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(Rt[i] * norm * 32767))), 46 + i * 4);
}
fs.mkdirSync('out/audio', { recursive: true });
fs.writeFileSync('out/audio/score.wav', buf);
console.log('score.wav', (buf.length / 1e6).toFixed(1), 'MB');
