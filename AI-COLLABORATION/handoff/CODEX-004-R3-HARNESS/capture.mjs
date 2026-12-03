// Visual qualification capture. Two sets, deliberately separated:
//   A: isolated fixture — one frozen animal, camera aimed by the page's own inspectFauna(), provenance recorded.
//   B: real landscape — ordinary first-person frames, no inspection camera, no frozen subject.
// Every image is written with a sidecar JSON that says which set it belongs to and how it was framed, so a fixture
// capture cannot be mistaken for gameplay.
//   node capture.mjs --root <gameDir> --out <dir> --set A|B
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(arg('root', '.'));
const OUT = path.resolve(arg('out', 'visual'));
const SET = arg('set', 'A');
const W = 1400, H = 850;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg' };

function serve(root) {
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const f = path.join(root, p);
    if (!f.startsWith(root)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => {
      if (e) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      r.end(d);
    });
  });
  return new Promise(res => srv.listen(0, '127.0.0.1', () => res({ srv, port: srv.address().port })));
}

const launchArgs = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
const { browser } = await (async () => {
  try { return { browser: await chromium.launch({ channel: 'chrome', args: launchArgs }) }; }
  catch { return { browser: await chromium.launch({ args: launchArgs }) }; }
})();

const { srv, port } = await serve(ROOT);
fs.mkdirSync(OUT, { recursive: true });

const shots = [];
async function open(query) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e).split('\n')[0]));
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await page.goto(`http://127.0.0.1:${port}/spike2/live/index.html${query}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => !!window.__live, null, { timeout: 120000 });
  return { ctx, page, errs };
}

async function shoot(page, name, meta, errs) {
  const file = path.join(OUT, name + '.png');
  await page.screenshot({ path: file });
  const row = Object.assign({ image: file, set: SET, at: new Date().toISOString(), pageErrors: errs.slice(0, 5) }, meta);
  fs.writeFileSync(file.replace(/\.png$/, '.json'), JSON.stringify(row, null, 1));
  shots.push(row);
  console.log(`${name}.png  ${row.found === false ? 'NOT FOUND ' + row.reason : 'ok'}`);
}

if (SET === 'A') {
  const plans = [['quadruped', 3.4, 1.1], ['fish', 3.0, 1.0], ['worm', 2.4, 0.9], ['flyer', 3.2, 1.6]];
  for (const [plan, gap, lift] of plans) {
    const { ctx, page, errs } = await open('?fauna=1&faunaPlan=' + plan + '&site=forest');
    let res = { found: false, reason: 'not attempted' };
    for (let i = 0; i < 40 && !res.found; i++) {
      await page.waitForTimeout(500);
      res = await page.evaluate(([p, g, l]) => window.__live.inspect(p, g, l, { hideWater: p === 'fish' }), [plan, gap, lift]);
    }
    await page.waitForTimeout(700);
    const contact = await page.evaluate(id => {
      const r = window.__live.faunaContact ? window.__live.faunaContact() : [];
      return (r || []).filter(x => !id || x.id === id).slice(0, 3);
    }, res.id || null);
    const subject = await page.evaluate(() => {
      const f = window.__live.fauna();
      return { written: f.written, animation: f.animation, tiles: (f.tiles || []).length };
    });
    await shoot(page, 'A-' + plan, { setLabel: 'A: isolated fixture (frozen subject, inspection camera)', plan, inspect: res, contact, subject }, errs);
    await ctx.close();
  }
} else {
  const scenes = [['forest-fauna', '?fauna=1&site=forest', true], ['grass-fauna', '?fauna=1&site=grass', true],
    ['forest-control', '?site=forest', false], ['mixed-fauna', '?fauna=1&site=mixed', true]];
  for (const [name, q, fauna] of scenes) {
    const { ctx, page, errs } = await open(q);
    await page.waitForTimeout(6000);
    /* Ordinary walking frames: advance() releases any inspection view and returns to the play camera. */
    await page.evaluate(() => { window.__live.advance(40); });
    await page.waitForTimeout(2500);
    await page.evaluate(() => { window.__live.advance(35); });
    await page.waitForTimeout(2500);
    const state = await page.evaluate(() => {
      const f = window.__live.fauna ? window.__live.fauna() : null;
      const s = window.__live.surface ? window.__live.surface() : null;
      return { fauna: f ? { enabled: f.enabled, written: f.written, animation: f.animation, tiles: (f.tiles || []).length } : null,
        surface: s, pose: window.__live.poseSignature ? window.__live.poseSignature() : null };
    });
    await shoot(page, 'B-' + name, { setLabel: 'B: real landscape (ordinary first-person frame)', query: q, faunaFlag: fauna, state }, errs);
    await ctx.close();
  }
}

await browser.close();
srv.close();
fs.writeFileSync(path.join(OUT, 'shots-' + SET + '.json'), JSON.stringify({ set: SET, root: ROOT, when: new Date().toISOString(), shots }, null, 1));
console.log(`\n${shots.length} image(s) -> ${OUT}`);
