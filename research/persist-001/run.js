'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { browserHarness } = require('./browser');
const { instrument } = require('./probes');
const fixture = require('./fixture.json');
const Runtime = require('../../tests/reference-runtime');

const root = path.resolve(__dirname, '../..');
const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 64 * 1024 * 1024 });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const blob = file => git('show', fixture.engine + ':' + file);
const original = blob('closeup.js');
assert.equal(hash(blob(fixture.world)), fixture.worldSha256, 'Fixture blob changed');
const transformed = Buffer.from(instrument(original.toString('utf8')));
const names = ['fixture.json', 'browser.js', 'probes.js', 'run.js', 'MEASUREMENT-PROTOCOL.md'];
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.txt': 'text/plain' };

function serve() {
  const cache = new Map();
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const match = url.pathname.match(/^\/(original|instrumented)\/(.*)$/);
    if (!match || !/^[\w./-]*$/.test(match[2]) || match[2].split('/').includes('..')) {
      res.writeHead(404).end();
      return;
    }
    const file = match[2] || 'index.html';
    try {
      if (!cache.has(file)) cache.set(file, blob(file));
      const bytes = file === 'closeup.js' && match[1] === 'instrumented' ? transformed : cache.get(file);
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-store' }).end(bytes);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function identity(config, head) {
  const gate = Runtime.check();
  assert(['linux', 'desktop'].includes(config.arm), 'Choose linux or desktop');
  if (config.arm === 'linux') {
    assert.equal(gate.ok, true, JSON.stringify(Runtime.record(gate)));
    assert.equal(config.headless, true);
  } else {
    assert.equal(process.platform, 'win32');
    assert.equal(config.headless, false);
    assert.equal(config.refreshHz, fixture.desktopRefreshHz);
    assert.equal(gate.ok, false, 'Desktop evidence must be labelled runtime-unqualified');
  }
  for (const field of ['acceleration', 'display', 'power', 'gpu', 'browserVersion', 'browserPath']) {
    assert.equal(typeof config[field], 'string', 'Record ' + field);
    assert(config[field].trim(), 'Record ' + field);
  }
  assert(Array.isArray(config.browserArgs), 'Freeze exact browser argument list');
  const { version } = require('playwright/package.json');
  assert.equal(version, '1.65.2');
  return {
    head, engine: fixture.engine, runtime: Runtime.record(gate), armLabel: gate.ok ? 'qualified' : 'runtime-unqualified',
    host: { kernel: os.release(), glibc: process.report.getReport().header.glibcVersionRuntime ?? null,
      cpus: os.cpus().map(cpu => cpu.model), vcpus: os.availableParallelism(), ramBytes: os.totalmem() },
    config, playwright: version, browserHash: hash(fs.readFileSync(config.browserPath)),
    source: Object.fromEntries(names.map(name => [name, hash(blobAt(head, name))])),
    original: hash(original), transformed: hash(transformed), world: hash(blob(fixture.world)),
    viewport: fixture.viewport, deviceScaleFactor: fixture.deviceScaleFactor
  };
}

function blobAt(head, name) {
  const committed = git('show', head + ':research/persist-001/' + name);
  const worktree = fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(worktree, committed.toString('utf8'), 'Dirty harness file: ' + name);
  return committed;
}

function repertoire() {
  const cells = [];
  for (const count of fixture.population) for (const mode of fixture.paths) for (const speed of fixture.speeds)
    for (const seed of fixture.seeds) cells.push({ ...fixture, count, path: mode, speed, seed });
  // Fixed permutation of the 48 seed/cell combinations.
  return cells.map((_, i) => cells[(i * 17 + 19) % cells.length]);
}

function compare(a, b) {
  const hashes = report => ({
    frames: hash(JSON.stringify(report.frames)),
    checkpoints: report.checkpoints
  });
  assert.deepEqual(hashes(a), hashes(b), 'Purity mismatch');
}

function replaySchedule(afterLoad = false, control = false) {
  return Array.from({ length: afterLoad ? 24 : control ? 40 : 96 }, (_, i) => [
    1000 + i * (control ? 400 : 17) + (i >= 48 ? 320 : 0),
    i === 0 || i === (control ? 39 : 95) ? 0 : control ? 13 : i % 11 === 0 ? 13 : 2
  ]);
}

async function withBrowser(chromium, config, url, variant, replay, task) {
  const browser = await chromium.launch({ executablePath: config.browserPath, headless: config.headless,
    args: config.browserArgs });
  try {
    assert.equal(browser.version(), config.browserVersion);
    const context = await browser.newContext({ viewport: fixture.viewport, deviceScaleFactor: fixture.deviceScaleFactor });
    await context.route('**/*', route => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
    async function open() {
      const started = performance.now();
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(browserHarness, { replay });
      await page.goto(url + '/' + variant + '/index.html?nostart');
      await page.waitForFunction(() => window.__save && window.__persist && window.Saves && window.Clock,
        null, { polling: 50 });
      return { page, startupMs: performance.now() - started };
    }
    const errors = [];
    const { page, startupMs } = await open();
    const result = await task(page, startupMs, open);
    assert.deepEqual(errors, [], 'Browser errors');
    return result;
  } finally {
    await browser.close();
  }
}

function budgetControl(report, speed) {
  assert(report.frames.some(frame => frame.attempts.some(([result, owners]) => result === false && owners.length)),
    'Split transaction coverage missing');
  assert(report.frames.some(frame => frame.after.steps > frame.before.steps), 'No completed transaction');
  assert(report.frames.some(frame => frame.attempts.at(-1)?.[2] === 13 && frame.after.owed >= 1),
    'No budget break with work remaining');
  if (speed === 16) assert(report.frames.some(frame => frame.after.dropped > frame.before.dropped), 'No debt-cap drop');
}

async function purity(page, spec, open, control) {
  const preparation = await page.evaluate(spec => __persist.prepare(spec), spec);
  const main = await page.evaluate(schedule => __persist.runReplay(schedule, true), replaySchedule(false, control));
  const beforeSave = main.frames.at(-1).after;
  assert.equal(beforeSave.pending.length, 0, 'Replay ended during a half-step');
  const saved = await page.evaluate(() => __persist.save());
  const restored = await open();
  const loaded = await restored.page.evaluate(() => __persist.load());
  assert.equal(loaded.close, false);
  if (spec.path === 'roamer') assert(loaded.roamer > 0 && loaded.identityBound, 'Focal Roamer not restored');
  const continuation = spec.path === 'roamer' ?
    await restored.page.evaluate(schedule => __persist.runReplay(schedule, true), replaySchedule(true)) : null;
  return { preparation, main, saved, loaded, continuation };
}

async function performanceTrial(page, spec, startupMs, open, desktop) {
  const preparation = await page.evaluate(spec => __persist.prepare(spec), spec);
  await page.evaluate(() => __persist.startSample());
  await page.waitForFunction(() => __persist.sampleDone(), null, { polling: 50, timeout: 45000 });
  const trace = await page.evaluate(() => __persist.result());
  const intervals = trace.rows.filter((_, i) => i % 15 === 1).sort((a, b) => a - b);
  assert(intervals.length > 0, 'No frames sampled');
  const percentile = p => intervals[Math.ceil(intervals.length * p) - 1];
  const first = trace.rows.slice(0, 15), last = trace.rows.slice(-15);
  const wallSeconds = (last[0] - first[0]) / 1000;
  const completed = last[2] - first[2];
  const patchSeconds = last[10] - first[10];
  const patchSteps = (trace.phases.length / 11);
  let retained = 0, totalPatchMs = 0, sensingMs = 0, neighbourMs = 0, cognitionMs = 0, evaluations = 0;
  for (let i = 0; i < trace.phases.length; i += 11) {
    if (trace.phases[i + 2] >= spec.count && trace.phases[i + 3] === 1) retained++;
    sensingMs += trace.phases[i + 4];
    neighbourMs += trace.phases[i + 5];
    cognitionMs += trace.phases[i + 6];
    evaluations += trace.phases[i + 8];
    totalPatchMs += trace.phases[i + 10];
  }
  const support = !trace.hidden && patchSteps > 0 && retained / patchSteps >= .90
    && trace.rows.every((value, i) => i % 15 !== 11 || value === 1);
  let clampedMs = 0, closeAskSeconds = 0;
  for (let i = 15; i < trace.rows.length; i += 15) {
    clampedMs += trace.rows[i + 7];
    closeAskSeconds += Math.min(.1, trace.rows[i + 1] / 1000) * (spec.speed === 16 ? 4 : 1.5);
  }
  const debtChange = last[3] - first[3], droppedSeconds = last[4] - first[4];
  const requested = spec.path === 'close' ? closeAskSeconds : (wallSeconds - clampedMs / 1000) * 4 * spec.speed;
  const delivered = spec.path === 'close' ? patchSeconds : completed;
  const throughput = requested > 0 && Math.abs(requested - delivered) <= .05 * requested + (spec.path === 'roamer' ? 1 : 0)
    && (spec.path === 'close' || (debtChange <= 1 && droppedSeconds === 0));
  const summary = { support, throughput, totalPatchMs, sensingMs, neighbourMs, cognitionMs, evaluations, requested, delivered, clampedMs, patchSteps, wallSeconds, completed, patchSeconds, retained,
    debtChange: last[3] - first[3], droppedSeconds: last[4] - first[4],
    frames: intervals.length, p50: percentile(.50), p95: percentile(.95), p99: percentile(.99),
    slowShare: intervals.filter(interval => interval > fixture.thresholds.slowFrameMs).length / intervals.length };
  let saved, restored;
  if (desktop) {
    saved = await page.evaluate(() => __persist.save());
    const next = await open();
    restored = { startupMs: next.startupMs, ...await next.page.evaluate(() => __persist.load()) };
  }
  return { preparation, startupMs, trace, summary, saved, restored };
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value) + '\n', { flag: 'wx' });
}

async function main() {
  const [action, configPath, pinPath, evidencePath] = process.argv.slice(2);
  assert(['freeze', 'execute-after-review'].includes(action), 'Use freeze or execute-after-review');
  const head = git('rev-parse', 'HEAD').toString().trim();
  assert.equal(git('status', '--porcelain', '--untracked-files=no').toString(), '', 'Tracked worktree must be clean');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const manifest = identity(config, head);
  if (action === 'freeze') {
    writeJson(pinPath, manifest);
    return;
  }
  assert.deepEqual(manifest, JSON.parse(fs.readFileSync(pinPath, 'utf8')), 'Host or harness differs from reviewed pin');
  fs.mkdirSync(evidencePath);
  const write = (name, value) => writeJson(path.join(evidencePath, name + '.json'), value);
  write('identity', manifest);
  fs.writeFileSync(path.join(evidencePath, 'closeup-original.js'), original);
  fs.writeFileSync(path.join(evidencePath, 'closeup-instrumented.js'), transformed);
  const { chromium } = require('playwright');
  const server = await serve(), url = 'http://127.0.0.1:' + server.address().port;
  const order = repertoire();
  write('order', order);
  try {
    for (const [index, spec] of order.entries()) {
      const control = spec.path === 'roamer' && spec.speed === 16 && spec.count === 16 && spec.seed === fixture.seeds[0];
      const runs = {};
      for (const variant of ['original', 'instrumented']) {
        runs[variant] = await withBrowser(chromium, config, url, variant, true,
          (page, startup, open) => purity(page, spec, open, control));
        write('purity-' + index + '-' + variant, runs[variant]);
      }
      const { original: a, instrumented: b } = runs;
      assert.equal(a.preparation.fixture, b.preparation.fixture);
      compare(a.main, b.main);
      assert.deepEqual(a.main.coverage, [0, 0]);
      assert(b.main.coverage.every(n => n > 0), 'Probe coverage missing');
      assert.equal(a.loaded.state, b.loaded.state);
      assert.deepEqual(a.saved.state, b.saved.state);
      if (a.continuation) compare(a.continuation, b.continuation);
      if (control) {
        budgetControl(a.main, spec.speed);
        const changed = { ...b.main, checkpoints: b.main.checkpoints.map(([n, state], i) => [n, i ? state : state + '!']) };
        assert.throws(() => compare(a.main, changed), /Purity mismatch/);
      }
    }
    const desktop = config.arm === 'desktop';
    const summaries = [];
    for (let repeat = 0; repeat < fixture.repeats; repeat++) {
      for (const [index, spec] of order.entries()) {
        const pair = (index + repeat) % 2 ? ['instrumented', 'original'] : ['original', 'instrumented'];
        const pairedSummaries = {};
        for (const variant of desktop ? ['original'] : pair) {
          const trial = await withBrowser(chromium, config, url, variant, false,
            (page, startup, open) => performanceTrial(page, spec, startup, open, desktop));
          write('performance-' + index + '-' + repeat + '-' + variant, trial);
          pairedSummaries[variant] = trial.summary;
          if (desktop) summaries.push({ path: spec.path, speed: spec.speed, count: spec.count, seed: spec.seed, ...trial.summary });
        }
        if (!desktop) {
          const { original: base, instrumented: timed } = pairedSummaries;
          const overhead = timed.totalPatchMs / timed.patchSteps / (base.totalPatchMs / base.patchSteps) - 1;
          const attributionValid = base.support && timed.support && Number.isFinite(overhead) && overhead <= .10
            && timed.evaluations > 0 && timed.sensingMs > 0 && timed.neighbourMs > 0 && timed.cognitionMs > 0;
          write('attribution-' + index + '-' + repeat, { overhead, attributionValid, base, timed });
        }
      }
    }
    if (desktop) {
      const verdicts = [];
      const limits = fixture.thresholds;
      for (const mode of fixture.paths) for (const speed of fixture.speeds) {
        const group = summaries.filter(sample => sample.path === mode && sample.speed === speed && sample.count === 16);
        assert.equal(group.length, 9);
        const p95s = group.map(sample => sample.p95).sort((a, b) => a - b);
        const medianP95 = p95s[4], worstP95 = p95s[8];
        const fails = sample => sample.p95 > limits.worstP95Ms || sample.slowShare > limits.slowFrameShare || !sample.throughput;
        const repeatMiss = new Set(group.filter(fails).map(sample => sample.seed)).size >= 2 ||
          medianP95 > limits.medianP95Ms && new Set(group.filter(sample => sample.p95 > limits.medianP95Ms).map(sample => sample.seed)).size >= 2;
        verdicts.push({ path: mode, speed, medianP95, worstP95, verdict:
          group.some(sample => !sample.support) ? 'inconclusive' :
            repeatMiss ? '16 misses the budget' :
              medianP95 <= limits.medianP95Ms && !group.some(fails) ? 'fits this cell' : 'inconclusive' });
      }
      write('desktop-verdicts', { verdicts, summaries });
    }
  } finally {
    server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
