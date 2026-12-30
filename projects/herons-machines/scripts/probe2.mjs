import fs from 'node:fs';
import puppeteer from 'puppeteer';
import { serve } from './serve.mjs';

const t = Number(process.argv[2] || 17.5);
const hide = process.argv.slice(3).map(Number);
fs.mkdirSync('out/debug', { recursive: true });
const { srv, port } = await serve(process.cwd());
const browser = await puppeteer.launch({ headless: true, args: ['--hide-scrollbars', '--force-device-scale-factor=1'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERR', e.message));
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/src/index.html`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.waitForFunction('window.renderAt', { timeout: 60000 });
await page.evaluate(async ({ tt, hide }) => {
  window.__world.mech.group.children.forEach((c, i) => { if (hide.includes(i)) c.visible = false; });
  await window.renderAt(tt);
}, { tt: t, hide });
const name = `out/debug/t${t.toFixed(1)}${hide.length ? '-h' + hide.join('_') : ''}.png`;
await page.screenshot({ path: name });
console.log(name);
await browser.close();
srv.close();
