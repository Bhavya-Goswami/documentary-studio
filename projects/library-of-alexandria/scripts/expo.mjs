import fs from 'node:fs';
import puppeteer from 'puppeteer';
import { serve } from './serve.mjs';

const t = Number(process.argv[2] || 4);
const exps = (process.argv[3] || '1,2,3,4,6,8').split(',').map(Number);
fs.mkdirSync('out/expo', { recursive: true });

const { srv, port } = await serve(process.cwd());
const browser = await puppeteer.launch({ headless: true, args: ['--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/src/index.html`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.waitForFunction('window.renderAt');
for (const e of exps) {
  await page.evaluate((tt, ee) => window.renderAt(tt, ee), t, e);
  await page.screenshot({ path: `out/expo/e${e}.png`, type: 'png' });
  console.log('expo', e);
}
await browser.close();
srv.close();
