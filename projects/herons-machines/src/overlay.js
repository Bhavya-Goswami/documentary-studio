import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const $ = (id) => document.getElementById(id);
const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
const smoothN = (a, b, x) => {
  const t = clampN((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

const items = [];

const CHAPTERS = [
  [4.45, 9.35, 'ALEXANDRIA', 'ROMAN EGYPT'],
  [9.95, 13.55, 'HERON', 'THE ENGINEER OF ALEXANDRIA'],
  [37.9, 45.5, 'OTHER WONDERS', 'MACHINES FOR WONDER'],
  [46.0, 52.25, 'THE AUTOMATON THEATRE', 'A STAGE THAT MOVES ITSELF'],
  [56.2, 57.9, 'WONDER, NOT WORK', ''],
  [58.15, 64.8, 'THE MECHANISM', 'RUNNING'],
  [65.05, 68.15, 'MUSEUM RECONSTRUCTION', 'A LATER INTERPRETATION'],
];

const FACTS = [
  [11.9, 15.85, 'HIS DATES ARE DISPUTED · c. 150 BC – AD 250'],
  [18.1, 19.35, 'I · THE ALTAR'],
  [20.95, 22.5, 'II · PRESSURE'],
  [22.65, 24.0, 'WATER'],
  [24.15, 25.65, 'III · THE BUCKET'],
  [25.75, 27.2, 'ROPE AND PULLEY'],
  [27.35, 28.85, 'IV · THE PIVOT'],
  [32.1, 35.6, 'NO EXAMPLE OF THIS MACHINE SURVIVES'],
  [35.9, 37.7, 'MODERN RECONSTRUCTION'],
  [39.7, 41.3, 'COIN-OPERATED HOLY-WATER DISPENSER'],
  [41.45, 42.7, 'COIN'],
  [42.85, 44.2, 'LEVER → VALVE'],
  [51.0, 52.25, 'THUNDER · METAL BALLS ON A DRUM'],
  [54.3, 55.9, 'THE AEOLIPILE · A SHOWPIECE, NOT AN ENGINE'],
  [63.25, 64.8, 'NO HANDS'],
  [73.45, 74.9, 'WHETHER ANY TEMPLE USED IT IS UNKNOWN'],
];

// [in, out, text, fadeIn, fadeOut]
const SUBS = [
  [0.45, 2.9, 'Fire is lit. The temple doors open.', 1, 0],
  [2.9, 4.55, 'No hands. Just heat.', 0, 1],
  [4.6, 6.9, 'Two thousand years ago, an engineer', 1, 0],
  [6.9, 9.5, 'wrote down how to stage a miracle.', 0, 1],
  [10.0, 11.75, 'His name was Heron.', 1, 0],
  [11.75, 13.7, 'Even his century is uncertain.', 0, 1],
  [14.0, 15.95, 'His treatise describes a machine beneath the altar.', 1, 1],
  [18.0, 19.7, 'Sealed air and water sit below the fire.', 1, 1],
  [19.8, 20.85, 'Flame heats the air.', 1, 1],
  [20.95, 22.55, 'It expands, pushing water through a hidden pipe.', 1, 1],
  [24.15, 27.15, 'The water fills a hanging bucket, which pulls ropes around the door pivots.', 1, 1],
  [27.35, 28.9, 'The doors open.', 1, 0],
  [29.0, 31.85, 'When the fire dies, they close.', 0, 1],
  [32.1, 34.0, 'No machine survives.', 1, 0],
  [34.0, 37.6, 'We have only the text, and reconstructions.', 0, 1],
  [38.0, 41.3, 'Heron also described a coin machine that poured holy water.', 1, 1],
  [46.0, 49.2, 'And a theatre that moved itself, staging the myth of Dionysus.', 1, 1],
  [52.5, 55.8, 'Not tools for saving labor. Machines for wonder.', 1, 1],
  [58.1, 61.4, 'The first robots were not built to work.', 1, 0],
  [66.75, 69.85, 'No hidden hand. No god. Only air, water, and weight.', 1, 1],
  [75.2, 79.7, 'They were built to be believed.', 1, 1],
];

const LABELS = {
  altar: 'ALTAR', vessel: 'SEALED AIR', pipe: 'PIPE', bucket: 'BUCKET',
  ropes: 'ROPE', pivot: 'PIVOT', pulley: 'PULLEY',
};

const LABEL_WINDOWS = [
  [17.9, 19.35, 'altar'],
  [19.5, 20.85, 'altar'],
  [20.95, 22.5, 'vessel'],
  [22.65, 24.0, 'pipe'],
  [24.15, 25.65, 'bucket'],
  [25.75, 27.2, 'ropes'],
  [27.35, 28.85, 'pivot'],
  [58.2, 59.75, 'vessel'],
  [59.8, 61.45, 'pipe'],
  [61.5, 63.15, 'bucket'],
  [63.2, 64.8, 'pivot'],
  [66.7, 68.2, 'pulley'],
];

export function initOverlay(anchors) {
  $('chapter').textContent = '';
  $('subhead').textContent = '';
  $('fact').textContent = '';
  $('caption').textContent = '';
  $('recon').textContent = 'INTERPRETIVE RECONSTRUCTION';

  $('titlecard').innerHTML = `
    <div class="t1">THE TEMPLE THAT<br/>OPENED ITS OWN DOORS</div>
    <div class="rule"></div>
    <div class="t2">HERON OF ALEXANDRIA AND THE MACHINES OF WONDER</div>`;
  fade($('titlecard'), 82.1, 86.0);

  $('credits').innerHTML = `
    <div class="cr-title">RESEARCH SOURCES</div>
    <div class="cr-gap"></div>
    <div class="cr-row">
      Encyclopaedia Britannica — Hero of Alexandria<br/>
      World History Encyclopedia — Hero of Alexandria<br/>
      MacTutor History of Mathematics — Heron of Alexandria<br/>
      Perseus Digital Library — Hero, <i>Pneumatics</i><br/>
      Woodcroft translation of <i>Pneumatics</i> (1851)<br/>
      Tybjerg, “Wonder-Making and Philosophical Wonder<br/>in Hero of Alexandria” (2003)<br/>
      Landels, <i>Engineering in the Ancient World</i>
    </div>
    <div class="cr-gap"></div>
    <div class="cr-row small">
      NO EXAMPLE OF THIS MACHINE SURVIVES<br/>
      ARCHITECTURE AND MODELS ARE INTERPRETIVE RECONSTRUCTIONS<br/>
      NARRATION AND SCORE PRODUCED FOR THIS FILM
    </div>`;
  fade($('credits'), 86.15, 92.0);

  // CSS2D mechanism labels
  const labelObjs = [];
  if (anchors) {
    for (const [key, anchor] of Object.entries(anchors)) {
      if (!LABELS[key]) continue;
      const el = document.createElement('div');
      el.className = 'mlab';
      el.innerHTML = `<span>${LABELS[key]}</span>`;
      el.style.opacity = '0';
      el.style.visibility = 'hidden';
      const o = new CSS2DObject(el);
      anchor.add(o);
      labelObjs.push({ key, o, el });
    }
  }
  window.__labelObjs = labelObjs;
  return { labelObjs };
}

function fade(el, t0, t1, dy = 0) {
  items.push({ el, t0, t1, dy });
  return el;
}

let lastChapter = null;
let lastFact = null;
let lastSub = null;

export function updateOverlay(t, beat) {
  for (const it of items) {
    const fin = smoothN(it.t0, it.t0 + 0.9, t);
    const fout = it.t1 == null ? 1 : 1 - smoothN(it.t1 - 0.7, it.t1, t);
    const a = fin * fout;
    it.el.style.opacity = a.toFixed(4);
    it.el.style.visibility = a > 0.002 ? 'visible' : 'hidden';
    if (it.dy) it.el.style.transform = `translateY(${((1 - fin) * it.dy).toFixed(2)}px)`;
  }

  // credits slow crawl
  const crEl = $('credits');
  if (t > 85.6 && t < 91) crEl.style.transform = `translateY(${(-(t - 86) * 30).toFixed(1)}px)`;

  // chapter cards
  const ch = CHAPTERS.find(([a, b]) => t >= a && t <= b);
  const chapterEl = $('chapter');
  const subEl = $('subhead');
  if (ch) {
    if (lastChapter !== ch) {
      chapterEl.textContent = ch[2];
      subEl.textContent = ch[3] || '';
      lastChapter = ch;
    }
    const a = Math.min(smoothN(ch[0], ch[0] + 0.55, t), 1 - smoothN(ch[1] - 0.55, ch[1], t));
    chapterEl.style.opacity = a.toFixed(3);
    subEl.style.opacity = a.toFixed(3);
    chapterEl.style.visibility = a > 0.003 ? 'visible' : 'hidden';
    subEl.style.visibility = a > 0.003 ? 'visible' : 'hidden';
  } else {
    chapterEl.style.opacity = '0';
    subEl.style.opacity = '0';
    chapterEl.style.visibility = 'hidden';
    subEl.style.visibility = 'hidden';
    lastChapter = null;
  }

  // factual lane
  const fa = FACTS.find(([a, b]) => t >= a && t <= b);
  const factEl = $('fact');
  if (fa) {
    if (lastFact !== fa) { factEl.textContent = fa[2]; lastFact = fa; }
    const a = smoothN(fa[0], fa[0] + 0.32, t) * (1 - smoothN(fa[1] - 0.32, fa[1], t));
    factEl.style.opacity = a.toFixed(3);
    factEl.style.visibility = a > 0.003 ? 'visible' : 'hidden';
  } else {
    factEl.style.opacity = '0';
    factEl.style.visibility = 'hidden';
    lastFact = null;
  }

  // narration subtitles
  const sb = SUBS.find(([a, b]) => t >= a && t <= b);
  const cap = $('caption');
  if (sb) {
    if (lastSub !== sb) { cap.innerHTML = sb[2]; lastSub = sb; }
    const fin = sb[3] ? smoothN(sb[0], sb[0] + 0.28, t) : 1;
    const fout = sb[4] ? 1 - smoothN(sb[1] - 0.28, sb[1], t) : 1;
    const a = Math.min(fin, fout);
    cap.style.opacity = a.toFixed(3);
    cap.style.visibility = a > 0.003 ? 'visible' : 'hidden';
  } else {
    cap.style.opacity = '0';
    cap.style.visibility = 'hidden';
    lastSub = null;
  }

  // reconstruction tag
  const recon = $('recon');
  const reconOn = (t > 16.2 && t < 31.9) || (t > 58.2 && t < 64.9) || (t > 65.1 && t < 73.2);
  const ra = reconOn ? 0.72 : 0;
  recon.style.opacity = ra.toFixed(3);
  recon.style.visibility = ra > 0.01 ? 'visible' : 'hidden';

  // one diegetic flash as the flame catches
  const flash = $('flash');
  const f = Math.max(0, 1 - Math.abs(t - 0.45) / 0.16) ** 2 * 0.5 + Math.max(0, 1 - Math.abs(t - 63.35) / 0.18) ** 2 * 0.16;
  flash.style.opacity = f.toFixed(3);

  // CSS2D labels
  const labelObjs = window.__labelObjs || [];
  for (const lo of labelObjs) {
    const win = LABEL_WINDOWS.find(([a, b, k]) => t >= a && t <= b && k === lo.key);
    let a = 0;
    if (win) a = Math.min(smoothN(win[0], win[0] + 0.35, t), 1 - smoothN(win[1] - 0.35, win[1], t));
    lo.el.style.opacity = a.toFixed(3);
    lo.el.style.visibility = a > 0.02 ? 'visible' : 'hidden';
    lo.o.visible = a > 0.02;
  }
}
