import fs from 'node:fs';
import puppeteer from 'puppeteer';
import { serve } from './serve.mjs';

const times = process.argv.slice(2).map(Number).filter((n) => !Number.isNaN(n));
const T = times.length ? times : [2, 6, 9];
const outDir = process.env.OUT || 'out/stills';
fs.mkdirSync(outDir, { recursive: true });

const { srv, port } = await serve(process.cwd());
const browser = await puppeteer.launch({ headless: true, args: ['--hide-scrollbars', '--force-device-scale-factor=1'] });
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error') console.log('PAGE', m.text()); });
page.on('pageerror', (e) => console.log('PAGEERR', e.message));
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/src/index.html`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.waitForFunction('window.renderAt', { timeout: 60000 });
for (const t of T) {
  await page.evaluate((tt) => window.renderAt(tt), t);
  const f = `${outDir}/t${t.toFixed(2).padStart(6, '0')}.png`;
  await page.screenshot({ path: f, type: 'png' });
  console.log('shot', f);
}
await browser.close();
srv.close();
