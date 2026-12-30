import puppeteer from 'puppeteer';
import { serve } from './serve.mjs';

const t = Number(process.argv[2] || 73.5);
const px = Number(process.argv[3] || 540);
const py = Number(process.argv[4] || 1240);

const { srv, port } = await serve(process.cwd());
const browser = await puppeteer.launch({ headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/src/index.html`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.waitForFunction('window.renderAt', { timeout: 60000 });
await page.evaluate((tt) => window.renderAt(tt), t);
const hits = await page.evaluate((cx, cy) => {
  const { THREE, camera, scene } = window.__dbg;
  const rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2((cx / 1080) * 2 - 1, -(cy / 1920) * 2 + 1), camera);
  const shown = (o) => { let p = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; };
  return rc.intersectObjects(scene.children, true).filter((h) => shown(h.object)).slice(0, 6).map((h) => {
    const o = h.object;
    const wp = o.getWorldPosition(new THREE.Vector3());
    return {
      type: o.geometry?.type, mat: o.material?.type, color: o.material?.color?.getHexString?.(),
      pos: [wp.x, wp.y, wp.z].map((n) => +n.toFixed(2)), scale: [o.scale.x, o.scale.y, o.scale.z].map((n) => +n.toFixed(2)),
      hitPt: [h.point.x, h.point.y, h.point.z].map((n) => +n.toFixed(2)),
      dist: +h.distance.toFixed(2), visible: o.visible, parentVisible: o.parent.visible,
    };
  });
}, px, py);
console.log(JSON.stringify(hits, null, 1));
await browser.close();
srv.close();
