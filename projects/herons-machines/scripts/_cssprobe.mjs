import puppeteer from 'puppeteer';
import { serve } from '/Users/bhavyagoswmi/Desktop/github/video/documentary-studio/projects/herons-machines/scripts/serve.mjs';
const cwd='/Users/bhavyagoswmi/Desktop/github/video/documentary-studio/projects/herons-machines';
const { srv, port } = await serve(cwd);
const b = await puppeteer.launch({ headless: true });
const p = await b.newPage();
await p.setViewport({ width: 1080, height: 1920 });
await p.goto(`http://127.0.0.1:${port}/src/index.html`, { waitUntil: 'networkidle0' });
await p.waitForFunction('window.renderAt');
const r = await p.evaluate(async () => {
  await window.renderAt(87);
  const el = document.getElementById('credits');
  const cs = getComputedStyle(el, '::before');
  return { bg: cs.backgroundImage.slice(0, 120), content: cs.content, w: cs.width, h: cs.height, op: getComputedStyle(el).opacity, vis: getComputedStyle(el).visibility, z: getComputedStyle(el).zIndex, rect: el.getBoundingClientRect().toJSON() };
});
console.log(JSON.stringify(r, null, 1));
await b.close(); srv.close();
