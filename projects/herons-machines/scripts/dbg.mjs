import puppeteer from 'puppeteer';
import { serve } from './serve.mjs';
const { srv, port } = await serve(process.cwd());
const browser = await puppeteer.launch({ headless: true, args: ['--hide-scrollbars','--force-device-scale-factor=1'] });
const page = await browser.newPage();
page.on('pageerror', e => console.log('ERR', e.message));
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/src/index.html`, { waitUntil: 'networkidle0' });
await page.waitForFunction('window.renderAt');
await page.evaluate(async () => {
  await window.renderAt(71.03);
  const c = window.__dbg.camera;
  c.fov = 80; c.updateProjectionMatrix();
  c.position.set(1.2, 2.1, -1.0);
  c.lookAt(-1.7, 1.4, 3.6);
  window.__dbg.renderer.render(window.__dbg.scene, c);
});
await page.screenshot({ path: 'out/dbg_theatre.png' });
await browser.close(); srv.close();
