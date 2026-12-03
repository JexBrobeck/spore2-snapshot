// WP-03c R4 visual qualification capture. Committed so the images can be reproduced.
//
//   node tools/fauna-evidence/capture.mjs --root . --out <dir> --set A|B|control
//
// Set A: isolated diagnostic fixtures. One page per fixture; the page's own `inspect()` aims the camera. Five framings:
//   close rear, close side, three-quarter, medium, distant. A deliberate occlusion control (`probeOccluder`) puts the lens
//   where the nearest occluder instance stands, which is the R3 failure; the verdict must refuse to qualify it.
// Set B: real landscape, ordinary first-person frames only. Two frames a second apart, so a still is not the only record.
// control: an invalid fixture identifier, which must be refused rather than silently run as a normal landscape.
//
// Every image gets a sidecar JSON with its set, framing, inspection verdict, per-part contact and the file's SHA-256.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(arg('root', '.'));
const OUT = path.resolve(arg('out', 'visual-r4'));
const SET = arg('set', 'A');
const W = 1280, H = 800;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm' };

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

const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const launchArgs = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ channel: 'chrome', args: launchArgs }).catch(() => chromium.launch({ args: launchArgs }));
const { srv, port } = await serve(ROOT);
fs.mkdirSync(OUT, { recursive: true });
const shots = [];

async function open(query) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e).split('\n')[0]));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await page.goto(`http://127.0.0.1:${port}/spike2/live/index.html${query}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => !!window.__live, null, { timeout: 120000 });
  /* The fauna modules load asynchronously, so `fixture()` is only meaningful after they resolve. Without this wait the
   * first read says "inactive", which is indistinguishable from a refusal. */
  if (/[?&]faunaFixture=/.test(query)) {
    await page.waitForFunction(() => typeof window.__live.fixture === 'function'
      && (window.__live.fixture().active || window.__live.fixture().refused), null, { timeout: 60000 }).catch(() => {});
  }
  return { ctx, page, errs };
}

async function shoot(page, name, meta) {
  const file = path.join(OUT, name + '.png');
  await page.screenshot({ path: file });
  const row = Object.assign({ image: path.basename(file), set: SET, sha256: sha(file), at: new Date().toISOString() }, meta);
  fs.writeFileSync(file.replace(/\.png$/, '.json'), JSON.stringify(row, null, 1));
  shots.push(row);
  console.log(`${name}.png  ${row.disposition}`);
}

if (SET === 'A') {
  const fixtures = ['quadruped', 'biped', 'hexapod', 'flyer', 'fish', 'worm'];
  const views = [
    ['close-rear', 3.0, 1.1, 0],
    ['close-side', 3.0, 1.1, Math.PI / 2],
    ['three-quarter', 3.6, 1.2, Math.PI / 4],
    ['medium', 9.0, 1.0, 0.3],
    ['distant', 22.0, 1.5, 0.2],
  ];
  for (const fixture of fixtures) {
    const { ctx, page, errs } = await open(`?fauna=1&faunaFixture=${fixture}&site=grass`);
    const fx = await page.evaluate(() => window.__live.fixture());
    if (!fx.active) {
      await shoot(page, `A-${fixture}-refused`, { setLabel: 'A: fixture refused', fixture: fx, disposition: 'refused: ' + (fx.refused && fx.refused.reason) });
      await ctx.close();
      continue;
    }
    let first = { found: false, reason: 'not attempted' };
    for (let i = 0; i < 40 && !first.found; i += 1) {
      await page.waitForTimeout(400);
      first = await page.evaluate(f => window.__live.inspect(f, 3, 1.1, { angle: 0 }), fixture);
    }
    if (!first.found) {
      await shoot(page, `A-${fixture}-absent`, { setLabel: 'A: isolated fixture', fixture: fx,
        disposition: 'no subject: ' + first.reason, inspect: first });
      await ctx.close();
      continue;
    }
    for (const [label, gap, lift, angle] of views) {
      const r = await page.evaluate(([f, g, l, a]) => window.__live.inspect(f, g, l, { angle: a }), [fixture, gap, lift, angle]);
      await page.waitForTimeout(350);
      const contact = await page.evaluate(id => (window.__live.faunaContact() || []).find(x => x.id === id) || null, r.id);
      await shoot(page, `A-${fixture}-${label}`, {
        setLabel: 'A: isolated diagnostic fixture (frozen subject, scripted inspection camera)',
        fixture: fx, framing: { label, gap, lift, angle: +angle.toFixed(3) },
        inspect: r, contact, pageErrors: errs.slice(0, 4),
        disposition: r.qualified ? 'qualified' : 'NOT qualified: ' + r.visibility,
      });
    }
    /* Negative control: camera placed at the nearest occluder instance, i.e. inside foliage. */
    const ctl = await page.evaluate(f => window.__live.inspect(f, 5, 1.1, { probeOccluder: true }), fixture);
    await page.waitForTimeout(250);
    await shoot(page, `A-${fixture}-occlusion-control`, {
      setLabel: 'A: negative control (camera inside occluder geometry)',
      fixture: fx, inspect: ctl, pageErrors: errs.slice(0, 4),
      disposition: !ctl.qualified ? 'correctly refused: ' + ctl.visibility : 'CONTROL FAILED: qualified a buried camera',
    });
    const envelope = await page.evaluate(id => window.__live.faunaEnvelope(id), first.id);
    const pressure = await page.evaluate(() => window.__live.faunaPressure(40));
    const anim = await page.evaluate(() => window.__live.faunaAnim());
    const cache = await page.evaluate(() => window.__live.faunaCache());
    fs.writeFileSync(path.join(OUT, `A-${fixture}-evidence.json`),
      JSON.stringify({ fixture: fx, envelope, pressure, anim, cache, pageErrors: errs }, null, 1));
    await ctx.close();
  }
} else if (SET === 'B') {
  const scenes = [
    ['forest-fauna', '?fauna=1&site=forest', true],
    ['grass-fauna', '?fauna=1&site=grass', true],
    ['mixed-fauna', '?fauna=1&site=mixed', true],
    ['forest-control', '?site=forest', false],
  ];
  for (const [name, q, fauna] of scenes) {
    const { ctx, page, errs } = await open(q);
    await page.waitForTimeout(5000);
    const frames = [];
    for (let k = 0; k < 2; k += 1) {
      await page.evaluate(() => { window.__live.advance(30); });
      await page.waitForTimeout(2200);
      const state = await page.evaluate(() => {
        const f = window.__live.fauna ? window.__live.fauna() : null;
        return { enabled: f ? f.enabled : false, written: f ? f.written : 0,
          animation: f ? f.animation : null, tiles: f && f.tiles ? f.tiles.length : 0,
          pose: window.__live.poseSignature ? window.__live.poseSignature() : null };
      });
      frames.push(state);
      await shoot(page, `B-${name}-f${k + 1}`, { setLabel: 'B: real landscape (ordinary first-person frame)',
        query: q, faunaFlag: fauna, state, pageErrors: errs.slice(0, 4),
        disposition: 'landscape frame; subject may be out of frame' });
    }
    fs.writeFileSync(path.join(OUT, `B-${name}-motion.json`), JSON.stringify({ query: q, frames }, null, 1));
    await ctx.close();
  }
} else {
  const { ctx, page, errs } = await open('?fauna=1&faunaFixture=unicorn&site=grass');
  const fx = await page.evaluate(() => window.__live.fixture());
  await page.waitForTimeout(1200);
  await shoot(page, 'C-invalid-fixture', { setLabel: 'C: invalid fixture identifier control', fixture: fx,
    pageErrors: errs.slice(0, 4),
    disposition: fx.active ? 'FAILED: invalid id ran as a fixture' : 'correctly refused: ' + (fx.refused && fx.refused.reason) });
  await ctx.close();
}

await browser.close();
srv.close();
fs.writeFileSync(path.join(OUT, `shots-${SET}.json`), JSON.stringify({ set: SET, root: ROOT,
  when: new Date().toISOString(), count: shots.length, shots }, null, 1));
console.log(`\n${shots.length} image(s) -> ${OUT}`);
