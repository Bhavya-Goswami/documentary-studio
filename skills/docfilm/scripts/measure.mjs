#!/usr/bin/env node
// Boredom gate for docfilm shorts: per-second visual-change energy, dead windows, detected cuts.
// usage: node measure.mjs <video> [--floor 3] [--window 3] [--fps 6]
// pass  = median energy >= floor AND no `window`-second stretch below floor.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const argv = process.argv.slice(2);
const file = argv[0];
if (!file) {
  console.error('usage: node measure.mjs <video> [--floor 3] [--window 3] [--fps 6]');
  process.exit(2);
}
const opt = (k, d) => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? Number(argv[i + 1]) : d;
};
const floor = opt('floor', 3);
const win = opt('window', 3);
const fps = opt('fps', 6);

const tmp = path.join(os.tmpdir(), `docfilm-motion-${Date.now()}.txt`);
const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf',
  `fps=${fps},scale=216:384,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=${tmp}`,
  '-an', '-f', 'null', '-'], { encoding: 'utf8' });
if (r.status !== 0) {
  console.error(r.stderr || 'ffmpeg failed');
  process.exit(2);
}

const ts = [], vals = [];
let cur = null;
for (const line of fs.readFileSync(tmp, 'utf8').split('\n')) {
  const mt = /pts_time:([\d.]+)/.exec(line);
  if (mt) cur = +mt[1];
  const mv = /YAVG=([\d.]+)/.exec(line);
  if (mv && cur != null) { ts.push(cur); vals.push(+mv[1]); }
}
fs.unlinkSync(tmp);

const buckets = new Map();
for (let i = 0; i < ts.length; i++) {
  const s = Math.floor(ts[i]);
  if (!buckets.has(s)) buckets.set(s, []);
  buckets.get(s).push(vals[i]);
}
const per = [...buckets.entries()].sort((a, b) => a[0] - b[0])
  .map(([s, a]) => [s, a.reduce((x, y) => x + y, 0) / a.length]);
const series = per.map((p) => p[1]);
const sorted = [...series].sort((a, b) => a - b);
const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
const mean = series.reduce((a, b) => a + b, 0) / series.length;

const cut = spawnSync('ffmpeg', ['-v', 'info', '-i', file, '-vf',
  "fps=4,select='gt(scene,0.22)',showinfo", '-an', '-f', 'null', '-'], { encoding: 'utf8' });
const cuts = [...(cut.stderr || '').matchAll(/pts_time:([\d.]+)/g)].map((m) => +m[1]);

const dead = [];
for (let i = 0; i + win <= series.length; i++) {
  const w = series.slice(i, i + win);
  const m = w.reduce((a, b) => a + b, 0) / w.length;
  if (m < floor) dead.push([per[i][0], m]);
}

const f = (v) => v.toFixed(2);
console.log(`file      ${file}`);
console.log(`duration  ${per.length}s   mean ${f(mean)}  median ${f(q(0.5))}  p90 ${f(q(0.9))}`);
console.log(`cuts      ${cuts.length}${cuts.length ? '  @ ' + cuts.map((c) => c.toFixed(1)).join(' ') : ''}`);
console.log(`dead      ${dead.length} window(s) of ${win}s < ${floor}`);
for (const [s, m] of dead.slice(0, 12)) console.log(`  dead ${win}s @ ${s}s  avg ${f(m)}`);
console.log(`series    ${series.map(f).join(' ')}`);

const pass = q(0.5) >= floor && dead.length === 0;
console.log(pass ? 'PASS' : 'FAIL  (median >= floor, no dead windows)');
process.exit(pass ? 0 : 1);
