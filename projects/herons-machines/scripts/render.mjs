import fs from 'node:fs';
import { spawn, execSync } from 'node:child_process';
import puppeteer from 'puppeteer';
import { serve } from './serve.mjs';

const FPS = 30;
const DUR = 90;
const TOTAL = FPS * DUR;
const FROM = Number(process.env.FROM || 0);
const TO = Number(process.env.TO || TOTAL);
const SEGSTART = Number(process.env.SEGSTART || 0);
const SEG = Number(process.env.SEG || 450);
const out = `out/segments/seg${String(SEGSTART).padStart(4, '0')}.mp4`;
fs.mkdirSync('out/segments', { recursive: true });

if (fs.existsSync(out)) fs.unlinkSync(out);

const { srv, port } = await serve(process.cwd());
const browser = await puppeteer.launch({ headless: true, args: ['--hide-scrollbars', '--force-device-scale-factor=1'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERR', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('PAGE', m.text()); });
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/src/index.html`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.waitForFunction('window.renderAt', { timeout: 60000 });

const ff = spawn('ffmpeg', [
  '-y', '-loglevel', 'error',
  '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '16',
  '-pix_fmt', 'yuv420p', '-g', '60', '-r', String(FPS),
  out,
], { stdio: ['pipe', 'inherit', 'inherit'] });

const t0 = Date.now();
for (let f = FROM; f < Math.min(TO, FROM + SEG); f++) {
  await page.evaluate((tt) => window.renderAt(tt), f / FPS);
  const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
  if (!ff.stdin.write(Buffer.from(buf))) await new Promise((r) => ff.stdin.once('drain', r));
  if (f % 30 === 0) {
    const el = (Date.now() - t0) / 1000;
    console.log(`frame ${f}/${TO}  ${(el / (f - FROM + 1)).toFixed(2)}s/frame`);
  }
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
await browser.close();
srv.close();
console.log('segment done →', out);

if (FROM === 0 && TO === TOTAL) {
  const list = fs.readdirSync('out/segments').filter((f) => f.endsWith('.mp4')).sort();
  fs.writeFileSync('out/segments/list.txt', list.map((f) => `file '${f}'`).join('\n'));
  const audio = fs.existsSync('out/audio/film.wav') ? '-i out/audio/film.wav -map 1:a -c:a aac -b:a 192k' : '';
  execSync(`ffmpeg -y -loglevel error -f concat -safe 0 -i out/segments/list.txt ${audio} -map 0:v -c:v copy -movflags +faststart -shortest out/heron-temple.mp4`);
  console.log('final → out/heron-temple.mp4');
}
