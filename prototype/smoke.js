/* UI-001-P1 — a stub harness, so the study page is executed rather than assumed.
 *
 *   NODE_PATH=... node prototype/smoke.js
 *
 * It is not a rendering check: there is no browser here, so no pixels reach a screen. It runs lens.js against a stub
 * document and a stub 2D context, and asserts that the script completes, that all four views issue a draw, and that
 * the two raster panels contain many distinct colours rather than one flat fill. It exits non-zero on failure.
 */
'use strict';
const path = require('path');
const OP = { s: 0, l: 0, c: 0, imgs: new Map() };
function ctxFor(key) {
  const c = {
    canvas: null, fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left',
    imageSmoothingEnabled: false, imageSmoothingQuality: 'low',
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: img => { OP.imgs.set(key, img); OP.s++; },
    drawImage: () => { },
    clearRect: () => { }, fillRect: () => { }, beginPath: () => { }, closePath: () => { },
    moveTo: () => { }, lineTo: () => { }, arc: () => { }, fill: () => { }, stroke: () => { },
    save: () => { }, restore: () => { }, translate: () => { }, rotate: () => { }, fillText: () => { }
  };
  return c;
}
let n = 0;
function el(id) {
  const e = {
    id, clientWidth: 600, width: 600, height: 300, innerHTML: '', textContent: '', dataset: {},
    style: {}, classList: { add: () => { }, remove: () => { }, toggle: () => { }, contains: () => false },
    addEventListener: () => { }, setPointerCapture: () => { }, closest: () => null,
    _ctx: null, getContext(kind) { if (!this._ctx) { this._ctx = ctxFor(this.id || ('c' + (++n))); this._ctx.canvas = this; } return this._ctx; }
  };
  return e;
}
const els = new Map();
global.document = {
  getElementById: id => { if (!els.has(id)) els.set(id, el(id)); return els.get(id); },
  createElement: t => el('made' + (++n)),
  querySelectorAll: () => [],
  addEventListener: () => { },
  body: { innerHTML: '' }
};
global.window = {
  devicePixelRatio: 2,
  addEventListener: () => { },
  matchMedia: () => ({ matches: true }), /* reduced motion: no spin loop */
  requestAnimationFrame: () => 0
};
global.requestAnimationFrame = () => 0;
global.performance = { now: () => Date.now() };

let pass = 0, fail = 0;
const check = (name, ok, extra) => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' — ' + extra : '')); };

try {
  require(path.join(__dirname, 'lens-data.js'));
  check('data file defines window.LENS', !!global.window.LENS && !!(global.window.LENS.rows || []).length, (global.window.LENS.rows || []).length + ' lineages');
  require(path.join(__dirname, 'lens.js'));

  const L = global.window.LENS;
  check('title filled from the save', /year \d+/.test(els.get('title').textContent), els.get('title').textContent);
  check('lineage list filled', (els.get('list').innerHTML.match(/<button/g) || []).length >= L.rows.length, (els.get('list').innerHTML.match(/<button/g) || []).length + ' buttons');
  check('card shows ancestry', /Ancestry/.test(els.get('card').innerHTML));
  check('audit table has every row', (els.get('audit').innerHTML.match(/<tr>/g) || []).length >= 9, (els.get('audit').innerHTML.match(/<tr>/g) || []).length + ' rows');
  check('named deaths never exceed counted deaths', L.audit.named <= L.audit.deaths.animal + L.audit.deaths.plant + L.audit.deaths.fungus, L.audit.named + ' named of ' + (L.audit.deaths.animal + L.audit.deaths.plant + L.audit.deaths.fungus));
  check('all four views drew', OP.s >= 4, OP.s + ' putImageData calls');

  const distinct = img => { const s = new Set(), d = img.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return s.size; };
  const keys = [...OP.imgs.keys()];
  check('range panel is not a flat fill', keys.length > 0 && keys.some(k => distinct(OP.imgs.get(k)) > 20), keys.map(k => k + ':' + distinct(OP.imgs.get(k))).join(' '));

  const m = L.meta;
  check('world size is the simulation grid', m.W === 144 && m.H === 72, m.W + '×' + m.H);
  const coverLen = Buffer.from(L.rows[0].cover, 'base64').length;
  check('each lineage cover is one value per cell', coverLen === m.W * m.H, coverLen + ' per lineage');
  check('history never exceeds 40 years', L.hist.length <= 40, L.hist.length + ' records');
  check('extinct names exist only where recorded', L.extinct.every(e => typeof e.name === 'string' && e.name.length > 0), L.extinct.length + ' entries');
  const unnamed = L.rows.filter(r => r.parent && !L.rows.some(q => q.id === r.parent) && !r.parentName);
  check('every missing parent is at least named', unnamed.length === 0, unnamed.length ? unnamed.map(r => r.name).join(', ') : '0 unnamed');

  /* every selection redraws all four views; time the pixel loops (stub canvas: no GPU, no compositing) */
  if (typeof global.window.__lensSelect === 'function') {
    const N = 20, t0 = performance.now();
    for (let i = 0; i < N; i++) global.window.__lensSelect(L.rows[i % L.rows.length].id);
    const per = (performance.now() - t0) / N;
    console.log('INFO redraw of four views: ' + per.toFixed(2) + ' ms mean over ' + N + ' selections (pixel loops only, stub canvas)');
  }
} catch (e) {
  check('script runs to completion', false, (e && e.stack || e).toString().split('\n').slice(0, 3).join(' | '));
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
