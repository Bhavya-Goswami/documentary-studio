import puppeteer from 'puppeteer';
import { serve } from './serve.mjs';

const t = Number(process.argv[2] || 81.1);
const { srv, port } = await serve(process.cwd());
const browser = await puppeteer.launch({ headless: true, args: ['--hide-scrollbars'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERR', e.message));
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/src/index.html`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.waitForFunction('window.renderAt', { timeout: 60000 });
const info = await page.evaluate((tt) => {
  const T = window.__THREE, cam = window.__cam, scene = window.__scene;
  return window.renderAt(tt).then(() => {
    const rc = new T.Raycaster();
    rc.setFromCamera(new T.Vector2(0, 0), cam);
    const hits = rc.intersectObject(scene, true).filter((h) => h.distance > 0.05 && h.object.material && h.object.material.type !== "ShaderMaterial");
    const out = hits.slice(0, 6).map((h) => ({
      d: +h.distance.toFixed(2),
      geo: h.object.geometry.type,
      mat: h.object.material.type,
      col: h.object.material.color ? '#' + h.object.material.color.getHexString() : null,
      pos: h.object.getWorldPosition(new T.Vector3()).toArray().map((v) => +v.toFixed(2)),
    }));
    return { cam: cam.position.toArray().map((v) => +v.toFixed(2)), fov: cam.fov, hits: out };
  });
}, t);
console.log(JSON.stringify(info, null, 1));
await browser.close();
srv.close();