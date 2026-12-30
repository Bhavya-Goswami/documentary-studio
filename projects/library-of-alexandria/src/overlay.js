const $ = (id) => document.getElementById(id);
const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
const smoothN = (a, b, x) => {
  const t = clampN((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

const items = [];
const arcs = [];

const FACTS = [
  [31.4, 36.9, 'EUCLID · ELEMENTS I — DEFINITIONS'],
  [45.7, 48.1, '7.2° — ONE FIFTIETH OF A CIRCLE'],
  [48.3, 49.8, '≈ 250,000 STADIA'],
  [68.5, 70.1, 'THE TALE OF A FINAL BURNING IN 642 CE IS A LATE LEGEND'],
  [70.3, 71.85, 'NO SINGLE FIRE ACCOUNTS FOR ITS DISAPPEARANCE'],
  [78.5, 81.6, 'ALEXANDRIA TODAY'],
];

// narration subtitles: [start, end, text, fadesIn, fadesOut]
const SUBS = [
  [1.30, 3.66, 'Imagine a place where scholars gathered', 1, 0],
  [3.66, 5.70, 'to study the world’s knowledge,', 0, 0],
  [5.70, 8.35, 'in an age long before modern universities.', 0, 1],

  [11.30, 13.46, 'More than two thousand years ago,', 1, 0],
  [13.46, 15.30, 'Egypt’s Ptolemaic rulers supported', 0, 0],
  [15.30, 17.72, 'an extraordinary intellectual project:', 0, 0],
  [17.72, 20.90, 'collecting written works from across the known world.', 0, 1],

  [24.30, 29.96, 'Inside this world of scholarship,<br/>texts were studied, copied and discussed.', 1, 0],
  [29.96, 33.25, 'The ambition was to bring together<br/>knowledge from many different cultures.', 0, 1],

  [39.20, 43.85, 'Alexandria became associated with extraordinary scholars.', 1, 0],
  [43.85, 46.45, 'Eratosthenes estimated the circumference of Earth,', 0, 0],
  [46.45, 49.30, 'while mathematicians and astronomers advanced knowledge', 0, 0],
  [49.30, 51.35, 'through observation and calculation.', 0, 1],

  [57.20, 60.40, 'But what happened to this famous library?', 1, 0],
  [60.40, 64.30, 'Its disappearance was not as simple<br/>as the story of one enormous fire.', 0, 1],

  [73.00, 77.02, 'We may never know exactly how much knowledge disappeared.', 1, 0],
  [77.02, 80.51, 'But Alexandria remains a powerful symbol of humanity’s ambition', 0, 0],
  [80.51, 82.85, 'to understand and preserve the world.', 0, 1],
];

function fade(el, t0, t1, dy = 0) {
  items.push({ el, t0, t1, dy });
  return el;
}

function buildMap() {
  const cities = [
    ['ATHENS', 23.73, 37.98, 10, -7, 'start'], ['SYRACUSE', 15.29, 37.07, 10, 9, 'start'],
    ['RHODES', 28.22, 36.43, 10, 13, 'start'], ['CYRENE', 21.86, 32.82, 10, 14, 'start'],
    ['ANTIOCH', 36.16, 36.20, 10, 9, 'start'], ['PERGAMON', 27.18, 39.13, 10, -7, 'start'],
    ['BYZANTIUM', 28.98, 41.01, -10, -7, 'end'], ['EPHESUS', 27.34, 37.94, 10, 15, 'start'],
    ['ROME', 12.50, 41.90, -10, 6, 'end'], ['CARTHAGE', 10.32, 36.85, 10, 15, 'start'],
    ['MEMPHIS', 31.25, 29.85, -10, 12, 'end'],
  ];
  const X = (lon) => ((lon - 7) / 31) * 800 + 50;
  const Y = (lat) => ((46 - lat) / 21) * 360 + 40;
  const ax = X(29.92), ay = Y(31.2);

  let g = '';
  for (let lon = 10; lon <= 40; lon += 6) g += `<line x1="${X(lon)}" y1="20" x2="${X(lon)}" y2="420" stroke="#e8c98f" stroke-width="0.5" opacity="0.08"/>`;
  for (let lat = 28; lat <= 44; lat += 4) g += `<line x1="30" y1="${Y(lat)}" x2="870" y2="${Y(lat)}" stroke="#e8c98f" stroke-width="0.5" opacity="0.08"/>`;

  let marks = '', paths = '';
  cities.forEach(([name, lon, lat, dx, dy, an], i) => {
    const x = X(lon), y = Y(lat);
    marks += `<circle class="cdot" cx="${x}" cy="${y}" r="2.6" fill="#e4d2ac" opacity="0.55"/>`;
    marks += `<text class="clab" x="${x + dx}" y="${y + dy}" text-anchor="${an}">${name}</text>`;
    const mx = (x + ax) / 2 + (y - ay) * 0.18;
    const my = (y + ay) / 2 - (x - ax) * 0.10;
    paths += `<path class="arc" d="M ${x} ${y} Q ${mx} ${my} ${ax} ${ay}" fill="none" stroke="#f0cf92" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>`;
  });
  marks += `<circle cx="${ax}" cy="${ay}" r="10" fill="none" stroke="#f2d79f" stroke-width="1.1" opacity="0.8"/>`;
  marks += `<circle cx="${ax}" cy="${ay}" r="4" fill="#f6e3bd"/>`;
  marks += `<text class="clab strong" x="${ax - 18}" y="${ay + 5}" text-anchor="end">ALEXANDRIA</text>`;

  $('map').innerHTML = `<div class="map-head">THE INTELLECTUAL WORLD</div>
    <svg viewBox="0 0 900 440">${g}${paths}${marks}</svg>
    <div class="map-cap">SCROLLS GATHERED FROM ACROSS THE MEDITERRANEAN · c. 300 BCE</div>`;
  const nodes = $('map').querySelectorAll('.arc');
  nodes.forEach((n, i) => {
    const L = n.getTotalLength();
    n.style.strokeDasharray = L;
    n.style.strokeDashoffset = L;
    arcs.push({ n, L, t0: 13.4 + i * 0.55 });
  });
  fade($('map'), 12.6, 21.3);
}

export function initOverlay() {
  buildMap();

  $('chapter').textContent = 'ALEXANDRIA';
  fade($('chapter'), 12.2, 21.6);

  $('subhead').textContent = 'EGYPT · PTOLEMAIC PERIOD';
  fade($('subhead'), 13.0, 21.6);

  const labels = [
    [39.2, 43.8, 'MATHEMATICS', 'GEOMETRY'],
    [44.6, 49.4, 'ASTRONOMY', 'THE MEASURE OF THE EARTH'],
    [50.1, 54.6, 'SCHOLARSHIP', 'TEXTS AND INSTRUMENTS'],
  ];
  const labWrap = $('labels');
  for (const [t0, t1, k, v] of labels) {
    const d = document.createElement('div');
    d.className = 'lbl';
    d.innerHTML = `<div class="k">${k}</div><div class="v">${v}</div>`;
    labWrap.appendChild(d);
    fade(d, t0, t1, 14);
  }

  const rows = [
    [59.2, 63.0, '48 BCE', 'CAESAR’S FIRES IN THE HARBOUR'],
    [63.6, 67.4, '272 CE', 'AURELIAN’S WAR IN ALEXANDRIA'],
    [68.2, 71.8, '391 CE', 'THE SERAPEUM IS DESTROYED'],
  ];
  const tl = $('timeline');
  rows.forEach(([t0, t1, yr, ev], i) => {
    const d = document.createElement('div');
    d.className = 'trow';
    d.style.top = `${i * 92}px`;
    d.innerHTML = `<span class="yr">${yr}</span><span class="ev">${ev}</span>`;
    tl.appendChild(d);
    fade(d, t0, t1, 12);
  });
  fade(tl, 58.95, 71.9);

  $('titlecard').innerHTML =
    `<div class="t1">THE LIBRARY<br/>OF ALEXANDRIA</div><div class="rule"></div><div class="t2">A LEGACY OF ANCIENT KNOWLEDGE</div>`;
  fade($('titlecard'), 76.6, 84.2);

  $('credits').innerHTML = `
    <div class="cr-title">RESEARCH SOURCES</div>
    <div class="cr-gap"></div>
    <div class="cr-row">
      Encyclopaedia Britannica — Library of Alexandria<br/>
      World History Encyclopedia — Library of Alexandria<br/>
      MacTutor History of Mathematics — Eratosthenes; Euclid<br/>
      Perseus Digital Library — Strabo, Geography 17.1.8<br/>
      LacusCurtius — Caesar, Bellum Civile 3.111; Plutarch, Caesar 49<br/>
      Journal of Roman Studies — McKenzie, “Reconstructing the Serapeum” (2004)<br/>
      History for Atheists — O’Neill, “The Great Myths” (2017–20)
    </div>
    <div class="cr-gap"></div>
    <div class="cr-row" style="color:#8f8068; font-size:14px; letter-spacing:.18em; line-height:1.9;">
      ARCHITECTURE SHOWN IS AN INTERPRETIVE RECONSTRUCTION<br/>
      NARRATION AND SCORE PRODUCED FOR THIS FILM
    </div>`;
  fade($('credits'), 85.4, null);
}

export function updateOverlay(t) {
  for (const it of items) {
    const fin = smoothN(it.t0, it.t0 + 0.9, t);
    const fout = it.t1 == null ? 1 : 1 - smoothN(it.t1 - 0.7, it.t1, t);
    const a = fin * fout;
    it.el.style.opacity = a.toFixed(4);
    it.el.style.visibility = a > 0.002 ? 'visible' : 'hidden';
    if (it.dy) it.el.style.transform = `translateY(${((1 - fin) * it.dy).toFixed(2)}px)`;
  }
  for (const a of arcs) {
    const p = smoothN(a.t0, a.t0 + 1.35, t);
    a.n.style.strokeDashoffset = (a.L * (1 - p)).toFixed(1);
    a.n.style.opacity = (0.25 + 0.65 * p).toFixed(3);
  }
  // narration subtitles: one sentence fragment at a time, fading per cue
  const sub = $('caption');
  let sa = null;
  for (const s of SUBS) {
    if (t >= s[0] && t <= s[1]) { sa = s; break; }
  }
  if (sa) {
    if (sub.dataset.txt !== sa[2]) { sub.innerHTML = sa[2]; sub.dataset.txt = sa[2]; }
    const fin = sa[3] ? smoothN(sa[0], sa[0] + 0.3, t) : 1;
    const fout = sa[4] ? 1 - smoothN(sa[1] - 0.3, sa[1], t) : 1;
    const a = Math.min(fin, fout);
    sub.style.opacity = a.toFixed(3);
    sub.style.visibility = a > 0.003 ? 'visible' : 'hidden';
  } else {
    sub.style.opacity = '0';
    sub.style.visibility = 'hidden';
  }
  // factual captions on their own lane
  const fact = $('fact');
  let fa = null;
  for (const s of FACTS) {
    if (t >= s[0] && t <= s[1]) { fa = s; break; }
  }
  if (fa) {
    if (fact.dataset.txt !== fa[2]) { fact.textContent = fa[2]; fact.dataset.txt = fa[2]; }
    const a = smoothN(fa[0], fa[0] + 0.35, t) * (1 - smoothN(fa[1] - 0.35, fa[1], t));
    fact.style.opacity = a.toFixed(3);
    fact.style.visibility = a > 0.003 ? 'visible' : 'hidden';
  } else {
    fact.style.opacity = '0';
    fact.style.visibility = 'hidden';
  }
  // dip to black between scroll hall and modern city
  const dip = smoothN(77.3, 77.5, t) * (1 - smoothN(77.62, 77.95, t));
  $('dip').style.opacity = dip.toFixed(3);
}
