// Native-R2 baseline and matched R3 measurement, one scene per run.
//   node measure.mjs --root <gameDir> --label R2 --scenes forest,grass --repeats 3 --out measurements/r2.json
// Configuration is fixed by ENV-001 Part B: native Chrome (channel 'chrome'), D3D11 ANGLE, no CPU throttling,
// 1400x850 at deviceScaleFactor 1, no requestAnimationFrame substitution. The renderer string is read back and
// recorded; a SwiftShader run is refused rather than filed as a hardware number.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const arg = (name, dflt) => {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 ? process.argv[i + 1] : dflt;
};
const ROOT = path.resolve(arg('root', '.'), '.');
const LABEL = arg('label', 'unlabelled');
const SCENES = arg('scenes', 'forest,grass').split(',').filter(Boolean);
const REPEATS = +arg('repeats', '3');
const OUT = path.resolve(arg('out', 'measurements/' + LABEL.toLowerCase() + '.json'));
/* Extra query parameters appended verbatim, so a heavier or differently bounded run is the same harness, not a fork. */
const EXTRA = arg('extra', '');
const W = 1400, H = 850;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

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

const sha = () => { try { return execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return null; } };
const median = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

const launchArgs = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-driver-bug-workarounds'];
async function launch() {
  try {
    const b = await chromium.launch({ channel: 'chrome', args: launchArgs });
    return { browser: b, via: 'channel:chrome' };
  } catch (e) {
    const b = await chromium.launch({ args: launchArgs });
    return { browser: b, via: 'packaged-chromium', fallbackReason: String(e.message).split('\n')[0] };
  }
}

// Diagnostic derivative. Production is served from its exact checkout except this one response.
const source = fs.readFileSync(path.join(ROOT,'spike2/live/main.js'),'utf8');
const swap = (text, before, after) => {
  if (text.split(before).length!==2) throw Error('Unrecognized frame instrumentation boundary: '+before);
  return text.replace(before, after);
};
const spans = ['faunaGround','faunaLeanAt','faunaWrite'].filter(name=>source.includes('function '+name+'('));
const wrappers=spans.map(name=>`function ${name}(...args) {
  const start=performance.now();
  try{return audit_${name}(...args);}finally{ auditCpu.${name}=(auditCpu.${name}||0)+performance.now()-start; }
}`).join('\n');
let diagnosticSource=spans.reduce((body,name)=>swap(body,'function '+name+'(','function audit_'+name+'('),source.replace(/\r\n/g,'\n'));
diagnosticSource=swap(diagnosticSource,'function frame() {',`let auditCpu={}; const auditRows=[];
${wrappers}
function frame() {
  auditCpu={};`);
diagnosticSource=swap(diagnosticSource,'  updateResidency(false);\n  step(dt);\n  updateFauna(dt);',`  let auditPhase=performance.now();
  updateResidency(false);
  auditCpu.residency=performance.now()-auditPhase; auditPhase=performance.now();
  step(dt);
  auditCpu.simulation=performance.now()-auditPhase; auditPhase=performance.now();
  updateFauna(dt);
  auditCpu.faunaTotal=performance.now()-auditPhase;`);
diagnosticSource=swap(diagnosticSource,'  renderer.render(scene, camera);\n  if (frames % 12',`  auditPhase=performance.now();
  renderer.render(scene, camera);
  auditCpu.renderCpu=performance.now()-auditPhase;
  if (BENCH&&!bench.finalized) auditRows.push({frameMs,...auditCpu,matrixWrites:faunaAnim.matrixWrites,
    animated:faunaAnim.animated,poseMs:faunaAnim.poseMs,writeMs:faunaAnim.writeMs,drawCalls:renderer.info.render.calls,
    geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures});
  if (frames % 12`);
diagnosticSource=swap(diagnosticSource,'    window.__liveBench = {','    window.__liveBench = { auditFrames:auditRows.slice(5),');
const { srv, port } = await serve(ROOT);
const { browser, via, fallbackReason } = await launch();
const browserVersion = browser.version();
const results = [];

for (const scene of SCENES) {
  for (let rep = 1; rep <= REPEATS; rep++) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(String(e).split('\n')[0]));
    page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) errs.push('console: ' + m.text()); });
    await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    const q = '?bench&site=' + scene + '&fauna=1' + EXTRA;
    const row = { label: LABEL, scene, repeat: rep, query: q, commit: sha() };
    const t0 = Date.now();
    try {
      await page.route('**/spike2/live/main.js', route => route.fulfill({contentType:'text/javascript',body:diagnosticSource}));
      await page.goto(`http://127.0.0.1:${port}/spike2/live/index.html${q}`, { waitUntil: 'load', timeout: 120000 });
      row.renderer = await page.evaluate(() => {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        if (!gl) return 'no webgl';
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      });
      await page.waitForFunction(() => window.__liveBench && window.__liveBench.steps >= 150, null, { timeout: 240000 });
      row.bench = await page.evaluate(() => window.__liveBench);
      row.fauna = await page.evaluate(() => (window.__live && window.__live.fauna) ? window.__live.fauna() : null);
      row.faunaCache = await page.evaluate(() => (window.__live && window.__live.faunaCache) ? window.__live.faunaCache() : null);
      row.surface = await page.evaluate(() => (window.__live && window.__live.surface) ? window.__live.surface() : null);
      row.ok = true;
    } catch (e) {
      row.ok = false;
      row.error = String(e.message).split('\n')[0];
    }
    row.elapsedMs = Date.now() - t0;
    row.pageErrors = errs.slice(0, 6);
    await ctx.close();
    results.push(row);
    console.log(`${row.ok ? 'ok  ' : 'FAIL'} ${LABEL} ${scene} #${rep}  median=${row.bench ? row.bench.medianFrameMs.toFixed(2) : '-'}ms p95=${row.bench ? row.bench.p95FrameMs.toFixed(2) : '-'}ms  ${(row.elapsedMs / 1000).toFixed(1)}s${row.error ? '  ' + row.error : ''}`);
  }
}

await browser.close();
srv.close();

const renderers = [...new Set(results.map(r => r.renderer).filter(Boolean))];
const software = renderers.some(r => /swiftshader|software|llvmpipe/i.test(r));
const byScene = {};
for (const scene of SCENES) {
  const rows = results.filter(r => r.scene === scene && r.ok);
  byScene[scene] = {
    repeats: rows.length,
    medianFrameMs: median(rows.map(r => r.bench.medianFrameMs)),
    p95FrameMs: median(rows.map(r => r.bench.p95FrameMs)),
    worstFrameMs: Math.max(...rows.map(r => r.bench.worstFrameMs).filter(Number.isFinite), 0) || null,
    bootMs: median(rows.map(r => r.bench.bootMs)),
    trisMax: median(rows.map(r => r.bench.trisMax)),
    callsMax: median(rows.map(r => r.bench.callsMax)),
    tilesMax: median(rows.map(r => r.bench.tilesMax)),
    faunaTriangles: rows.length ? median(rows.map(r => (r.fauna && r.fauna.animated) || 0)) : null,
    written: rows.length ? median(rows.map(r => r.fauna && r.fauna.written)) : null,
  };
}

const doc = {
  label: LABEL, commit: sha(), root: ROOT,
  when: new Date().toISOString(),
  host: { node: process.version, platform: process.platform, arch: process.arch },
  browser: { version: browserVersion, launched: via, fallbackReason: fallbackReason || null, args: launchArgs },
  config: { viewport: [W, H], deviceScaleFactor: 1, cpuThrottle: 0, rafSubstitution: false, query: '?bench&fauna=1' + EXTRA, extra: EXTRA || null },
  renderers, hardware: !software,
  note: software
    ? 'REFUSED AS A HARDWARE NUMBER: the renderer is software (SwiftShader/llvmpipe). Reported for the record only.'
    : 'Native hardware renderer verified per run.',
  byScene, runs: results,
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(doc, null, 1));
console.log(`\n${LABEL}: ${results.filter(r => r.ok).length}/${results.length} runs ok -> ${OUT}`);
console.log('renderers: ' + renderers.join(' | '));
console.log('hardware: ' + doc.hardware + (software ? '  (DO NOT FILE AS HARDWARE)' : ''));
