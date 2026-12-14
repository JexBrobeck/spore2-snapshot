'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { gzipSync, gunzipSync } = require('node:zlib');
const { browserHarness } = require('./browser');
const { instrument } = require('./probes');
const fixture = require('./fixture.json');
const Runtime = require('../../tests/reference-runtime');

const root = path.resolve(__dirname, '../..');
const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 64 * 1024 * 1024 });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const blob = file => git('show', fixture.engine + ':' + file);
assert.equal(fixture.engine, '21abb50b13cd59fc2c147c20161c0e650763c529');
assert.equal(fixture.hiddenWidth, 6);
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
    assert(Number.isFinite(config.refreshHz) && config.refreshHz > 0);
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
    governingProtocol: 'research/persist-001/MEASUREMENT-PROTOCOL.md',
    desktopArmDifference: 'Only original writes the starting manual slot before warmup. Report startingSlotMs including pause, write and readback.',
    schedule: schedule(repertoire()), nativeHiddenWidth: fixture.hiddenWidth, evaluatorMaximum: 8,
    head, engine: fixture.engine, runtime: Runtime.record(gate), armLabel: gate.ok ? 'qualified' : 'runtime-unqualified',
    host: { kernel: os.release(), glibc: process.report.getReport().header.glibcVersionRuntime ?? null,
      cpus: os.cpus().map(cpu => cpu.model), vcpus: os.availableParallelism(), ramBytes: os.totalmem() },
    config, playwright: version, browserHash: hash(fs.readFileSync(config.browserPath)),
    source: Object.fromEntries(names.map(name => [name, hash(blobAt(head, name))])),
    original: hash(original), transformed: hash(transformed), world: hash(blob(fixture.world)),
    viewport: fixture.viewport, deviceScaleFactor: fixture.deviceScaleFactor,
    viewportNote: 'Playwright emulates this viewport at DPR 1. The display field records the host display mode.'
  };
}

function blobAt(head, name) {
  const committed = git('show', head + ':research/persist-001/' + name);
  const worktree = fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(worktree, committed.toString('utf8'), 'Dirty harness file: ' + name);
  return committed;
}

function schedule(cells) {
  return cells.flatMap(({count,path,speed,seed}, index) =>
    Array.from({length: fixture.repeats}, (_, i) => {
      const key = [count,path,speed,seed,i+1].join('/');
      return { index, repeat: i+1, key, digest: hash(key) };
    })).sort((a,b) => a.digest < b.digest ? -1 : Number(a.digest > b.digest));
}
function repertoire() {
  const cells = [];
  for (const count of fixture.population) for (const mode of fixture.paths) for (const speed of fixture.speeds[mode])
    for (const seed of fixture.seeds) cells.push({ ...fixture, count, path: mode, speed, seed });
  // Fixed permutation of the 48 seed/cell combinations.
  return cells.map((_, i) => cells[(i * 17 + 19) % cells.length]);
}

function verifiedCheckpoint(root, receipt) {
  assert(receipt && /^[a-z0-9-]+\.canonical\.json\.gz$/.test(receipt.file), 'Invalid relative checkpoint path');
  assert(/^[a-f0-9]{64}$/.test(receipt.sha256), 'Malformed declared checkpoint digest');
  const bytes = gunzipSync(fs.readFileSync(path.join(root, receipt.file)));
  assert.equal(hash(bytes), receipt.sha256, 'Declared checkpoint digest differs from retained bytes');
  return bytes;
}

function compareCheckpoint(root, a, b, label) {
  const left = verifiedCheckpoint(root, a);
  const right = verifiedCheckpoint(root, b);
  assert(a.sha256 === b.sha256 && left.equals(right), label + ': canonical checkpoint mismatch');
}

function compare(root, a, b) {
  const trajectory = report => report.frames.map(frame => ({
    ...frame, steps: frame.steps.map(({ probe, ...step }) => step)
  }));
  assert.equal(hash(JSON.stringify(trajectory(a))), hash(JSON.stringify(trajectory(b))), 'Purity frame schedule mismatch');
  assert.equal(a.firstCompletion, b.firstCompletion);
  assert.equal(a.checkpoints.length, b.checkpoints.length);
  for (const [index, [frame, snapshot]] of a.checkpoints.entries()) {
    assert.equal(frame, b.checkpoints[index][0]);
    compareCheckpoint(root, snapshot, b.checkpoints[index][1], 'Purity frame ' + frame);
  }
}

function reconcile(report, mode, instrumented) {
  assert(report.engineTick.captures > 0 && report.engineTick.calls === report.frames.length,
    'Production engine tick capture and replay calls do not reconcile');
  let steps = 0, evaluations = 0;
  let firstCompletion = null;
  for (const [index, frame] of report.frames.entries()) {
    const completed = frame.after.steps - frame.before.steps;
    if (completed && firstCompletion === null) {
      assert.equal(completed, 1, 'First checkpoint must follow exactly one completed transaction');
      firstCompletion = index + 1;
    }
    if (mode === 'close') {
      assert.equal(completed, 0);
      assert.equal(frame.visits.length, 0);
      assert.equal(frame.steps.length, 4, 'Close-up needs four patch steps per playing tick');
    } else {
      assert.equal(frame.attempts.filter(([done]) => done).length, completed);
      assert.equal(frame.visits.length, completed, 'Roamer visits and completed transactions differ');
      assert(frame.visits.every(([n, ok]) => n === 6 && ok === true), 'Incomplete Roamer visit');
      assert.equal(frame.steps.length, completed * 6, 'Roamer needs six patch steps per completed transaction');
    }
    for (const step of frame.steps) {
      assert.equal(step.index, ++steps, 'Patch accounting skipped or repeated a step');
      if (!instrumented) {
        assert.equal(step.probe, null, 'Original bytes unexpectedly expose a probe counter');
      } else {
        assert.equal(step.probe.steps, 1, 'Probe missed or double-counted a patch step');
        assert.equal(step.probe.evaluations, step.probe.eligible, 'Evaluator count differs from live-loop entries');
        // Agents born or removed during the step can change workload relative to entry headcount.
        evaluations += step.probe.evaluations;
      }
    }
  }
  assert(steps > 0);
  assert.equal(report.patchSteps, steps);
  assert(mode === 'roamer' ? report.completedTransactions > 0 : report.completedTransactions === 0,
    'Unexpected completed-transaction evidence for ' + mode);
  if (mode === 'roamer') {
    assert(firstCompletion !== null && report.checkpoints.some(([n]) => n === firstCompletion),
      'First completed transaction checkpoint missing');
  }
  if (instrumented) {
    assert(evaluations > 0);
    assert.deepEqual(report.coverage, { steps, evaluations });
  } else assert.equal(report.coverage, null);
}

function replaySchedule(afterLoad = false, control = false) {
  return Array.from({ length: afterLoad ? 24 : control ? 40 : 96 }, (_, i) => [
    1000 + i * (control ? 400 : 17) + (i >= 48 ? 320 : 0),
    i === 0 || i === (control ? 39 : 95) ? 0 : control ? 13 : i % 11 === 0 ? 13 : 2
  ]);
}

let previousHz;
function checkRate(hz, previous) {
  assert(hz >= 58.8 && hz <= 60.6 && (previous == null || Math.abs(hz-previous)<=.5), 'Refresh gate failed');
}
async function withBrowser(chromium, config, url, variant, replay, name, write, archive, task) {
  const passive = variant === 'passive', frameOnly = variant === 'frame-only';
  const instrumented = variant === 'instrumented';
  const pages = [], errors = [], partial = {};
  let browser;
  try {
    browser = await chromium.launch({ executablePath: config.browserPath, headless: config.headless,
      args: config.browserArgs });
    assert.equal(browser.version(), config.browserVersion);
    const context = await browser.newContext({ viewport: fixture.viewport, deviceScaleFactor: fixture.deviceScaleFactor });
    await context.route('**/*', route => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
    async function open() {
      const started = performance.now();
      const page = await context.newPage();
      const pageId = pages.push(page);
      page.on('pageerror', error => errors.push({ pageId, message: error.message, stack: error.stack }));
      await page.exposeBinding('__persistEvidence', (_, label, canonical) =>
        archive(name + '-page' + pageId + '-' + label, canonical));
      await page.addInitScript(browserHarness, { replay, passive, frameOnly, instrumented });
      const served = instrumented ? 'instrumented' : 'original';
      await page.goto(url + '/' + served + '/index.html?nostart');
      await page.waitForFunction(() => typeof window.__sys === 'function' && window.__save && window.__persist && window.Saves && window.Clock,
        null, { polling: 50 });
      assert.deepEqual(await page.evaluate(() => [innerWidth,innerHeight,devicePixelRatio,document.hidden]),
        [fixture.viewport.width,fixture.viewport.height,fixture.deviceScaleFactor,false]);
      return { page, startupMs: performance.now() - started };
    }
    const { page, startupMs } = await open();
    if (!replay && config.arm === 'desktop') {
      partial.rate = { osHz: config.refreshHz, previousHz: previousHz ?? null };
      try {
        partial.rate.measuredHz = await page.evaluate(()=>__persist.idleHz());
        checkRate(partial.rate.measuredHz,previousHz);
        previousHz = partial.rate.measuredHz;
      } catch(error) { error.stopHost=true; throw error; }
      finally { write('host-rate-'+name,partial.rate); }
    }
    const result = await task(page, startupMs, open, partial);
    assert.deepEqual(errors, [], 'Browser errors');
    return result;
  } catch (error) {
    const traces = [];
    for (const page of pages) {
      let timeout;
      try {
        traces.push(await Promise.race([
          page.evaluate(() => window.__persist?.result() ?? null),
          new Promise((_, reject) => { timeout = setTimeout(() => reject(Error('Partial trace request timed out')), 5000); })
        ]));
      } catch (traceError) {
        traces.push({ unavailable: traceError.message });
      } finally {
        clearTimeout(timeout);
      }
    }
    write(name + '-invalid', { variant, reason: error.message, stack: error.stack, errors, partial, traces });
    throw error;
  } finally {
    await browser?.close();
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

async function purity(page, spec, open, control, partial, evidencePath) {
  partial.preparation = await page.evaluate(spec => __persist.prepare(spec), spec);
  partial.main = await page.evaluate(({ schedule, plant }) => __persist.runReplay(schedule, 'main', plant),
    { schedule: replaySchedule(false, control), plant: control });
  assert.equal(partial.main.frames.at(-1).after.pending.length, 0, 'Replay ended during a half-step');
  partial.saved = await page.evaluate(() => __persist.save());
  const restored = await open();
  partial.loaded = await restored.page.evaluate(() => __persist.load());
  assert.equal(partial.loaded.close, false);
  assert.deepEqual(partial.preparation.identity, partial.saved.identity, 'Fixture body changed before saving');
  assert.deepEqual(partial.saved.identity, partial.loaded.identity, 'Manual restore selected the wrong body');
  assert.equal(Boolean(partial.saved.retained), Boolean(partial.loaded.retained), 'Roamer presence changed on reload');
  if (partial.saved.retained) {
    assert(partial.loaded.identityBound, 'Retained Roamer was not rebound to the restored world');
    compareCheckpoint(evidencePath, partial.saved.retained, partial.loaded.retained, 'Reload retained Roamer');
  }
  if (spec.path === 'roamer') {
    assert(partial.loaded.roamer > 0 && partial.loaded.identityBound, 'Focal Roamer not restored');
    partial.binding = await restored.page.evaluate(() => __persist.acceptRestore());
    partial.continuation = await restored.page.evaluate(schedule =>
      __persist.runReplay(schedule, 'after-reload'), replaySchedule(true));
  }
  return partial;
}

function frameSummary(intervals) {
  assert(intervals.length > 0, 'No frames sampled');
  intervals.sort((a, b) => a - b);
  const percentile = p => intervals[Math.ceil(intervals.length * p) - 1];
  return { frames: intervals.length, p50: percentile(.50), p95: percentile(.95), p99: percentile(.99),
    slowShare: intervals.filter(interval => interval > fixture.thresholds.slowFrameMs).length / intervals.length };
}

function passiveWorkload(trace, spec) {
  const { before, after, steps, eligible, otherSteps, rows } = trace.passiveWork;
  const sampled = trace.passiveIntervals.length;
  const reasons = [];
  if (trace.hidden || !before?.visible || !after?.visible) reasons.push('Passive page was hidden');
  if (!before?.focal || !after?.focal || before.invalidFrame) reasons.push('Passive focal patch changed');
  if (!Number.isSafeInteger(steps) || !Number.isSafeInteger(eligible) || steps <= 0 ||
    eligible > steps || eligible / steps < .90) reasons.push('Passive focal population below target per patch step');
  if (otherSteps !== 0) reasons.push('Passive work included a nonfocal patch');
  const wallSeconds = (after?.timestamp - before?.timestamp) / 1000;
  const patchSeconds = after?.patchTime - before?.patchTime;
  const transactions = after?.transactions - before?.transactions;
  if (!(wallSeconds > 0 && patchSeconds > 0)) reasons.push('Passive run delivered no simulated patch time');
  if (spec.path === 'roamer' && !(transactions > 0)) reasons.push('Passive Roamer delivered no transactions');
  if (spec.path === 'close' && transactions !== 0) reasons.push('Passive close-up advanced the system clock');
  assert.equal(rows.length, sampled * 12, 'Passive workload samples differ from frame samples');
  let requested = 0, previousClock = before?.clockLast, previousTransactions = before?.transactions;
  let counted = 0, countedEligible = 0, countedOther = 0;
  for (let i = 0; i < sampled; i++) {
    const offset = i * 12;
    const clock = rows[offset + 5], completed = rows[offset + 4] - previousTransactions;
    const stepDelta = rows[offset + 9] - counted, eligibleDelta = rows[offset + 10] - countedEligible;
    const otherDelta = rows[offset + 11] - countedOther;
    const expected = spec.path === 'close' ? (patchSeconds > 0 ? 4 : 0) : completed * 6;
    if (stepDelta !== expected || eligibleDelta < 0 || otherDelta < 0 || eligibleDelta + otherDelta > stepDelta)
      reasons.push('Passive step counts do not reconcile with frame work');
    counted = rows[offset + 9];
    countedEligible = rows[offset + 10];
    countedOther = rows[offset + 11];
    previousTransactions = rows[offset + 4];
    requested += spec.path === 'close'
      ? Math.min(.1, trace.passiveIntervals[i] / 1000) * (spec.speed === 16 ? 4 : 1.5)
      : Math.min(.25, Math.max(0, (clock - previousClock) / 1000)) * 4 * spec.speed;
    previousClock = clock;
  }
  if (counted !== steps || countedEligible !== eligible || countedOther !== otherSteps)
    reasons.push('Passive step totals differ from frame evidence');
  const delivered = spec.path === 'close' ? patchSeconds : transactions;
  const debtChange = after?.debt - before?.debt, droppedSeconds = after?.dropped - before?.dropped;
  const throughput = requested > 0 && Math.abs(requested - delivered) <= .05 * requested + (spec.path === 'roamer' ? 1 : 0)
    && (spec.path === 'close' || (debtChange <= 1 && droppedSeconds === 0));
  return { support: reasons.length === 0, invalidReasons: reasons, evaluations: null, steps, eligible, otherSteps, sampled,
    wallSeconds, patchSeconds, transactions, requested, delivered, throughput, debtChange, droppedSeconds,
    deliveredOverClampedTarget: delivered / requested, patchSecondsPerWallSecond: patchSeconds / wallSeconds,
    transactionsPerWallSecond: transactions / wallSeconds };
}

function phaseAccounting({ sensing, neighbour, cognition, inclusive, wrapped, evaluations, eligible, steps }) {
  assert([sensing, neighbour, cognition, inclusive, wrapped].every(value => Number.isFinite(value) && value >= 0),
    'Phase duration is negative or nonfinite');
  assert(Number.isSafeInteger(evaluations) && evaluations >= 0 && evaluations === eligible && steps === 1,
    'Missing or incomplete evaluator/patch coverage');
  const exclusive = sensing + neighbour + cognition;
  assert(Number.isFinite(exclusive), 'Exclusive phase sum is not finite');
  // These intervals are nested on the same clock, so only floating-point summation error is allowed.
  const tolerance = 16 * Number.EPSILON * Math.max(1, wrapped, inclusive, exclusive) * (evaluations + 1);
  assert(exclusive <= inclusive + tolerance && inclusive <= wrapped + tolerance,
    'Exclusive phase sum or inclusive patch time exceeds its enclosing interval');
  return { residual: inclusive - exclusive, tolerance };
}

function frameWork(path, before, after) {
  assert(before.same && after.same && Number.isFinite(before.time) && Number.isFinite(after.time)
    && after.time > before.time, 'Frame-only patch inactive or replaced');
  assert(Number.isSafeInteger(before.steps) && Number.isSafeInteger(after.steps) &&
    (path === 'close' ? before.steps === after.steps : path === 'roamer' && after.steps > before.steps),
    'Frame-only system clock inconsistent with path');
}

async function performanceTrial(page, spec, startupMs, open, desktop, variant, partial, inactive = false) {
  const passive = variant === 'passive', instrumented = variant === 'instrumented';
  partial.preparation = await page.evaluate(spec => __persist.prepare(spec), spec);
  partial.startupMs = startupMs;
  if (instrumented) partial.timerResolution = await page.evaluate(() => __persist.timerResolution());
  if (desktop) {
    assert.equal(variant, 'original');
    partial.startingSlot = await page.evaluate(async () => {
      const begin = performance.now();
      const slot = await __persist.save();
      return { ...slot, elapsedMs: performance.now() - begin };
    });
    assert(Number.isFinite(partial.startingSlot.elapsedMs) && partial.startingSlot.elapsedMs >= 0);
  }
  if (variant==='frame-only') partial.before=await page.evaluate(()=>__persist.boundary());
  await page.evaluate(inactive => __persist.startSample(inactive), inactive);
  await page.waitForFunction(() => __persist.sampleDone(), null, { polling: 50, timeout: 45000 });
  const trace = partial.trace = await page.evaluate(() => __persist.result());
  if (variant === 'frame-only') {
    partial.after=await page.evaluate(()=>__persist.boundary());
    frameWork(spec.path, partial.before, partial.after);
    partial.summary = { ...frameSummary([...trace.passiveIntervals]), visible: !trace.hidden, evaluations: null };
    return partial;
  }
  if (passive) {
    partial.summary = { ...frameSummary([...trace.passiveIntervals]), ...passiveWorkload(trace, spec) };
    return partial;
  }
  const frameStats = frameSummary(trace.rows.filter((_, i) => i % 15 === 1));
  const first = trace.rows.slice(0, 15), last = trace.rows.slice(-15);
  const wallSeconds = (last[0] - first[0]) / 1000;
  const completed = last[2] - first[2];
  const patchSeconds = last[10] - first[10];
  const patchSteps = (trace.phases.length / 12);
  let retained = 0, totalPatchMs = 0, sensingMs = 0, neighbourMs = 0, cognitionMs = 0, evaluations = 0, residualMs = 0, inclusiveProbeMs = 0;
  for (let i = 0; i < trace.phases.length; i += 12) {
    if (trace.phases[i + 2] >= spec.count && trace.phases[i + 3] === 1) retained++;
    sensingMs += trace.phases[i + 4];
    neighbourMs += trace.phases[i + 5];
    cognitionMs += trace.phases[i + 6];
    evaluations += trace.phases[i + 8];
    totalPatchMs += trace.phases[i + 11];
    if (instrumented) {
      const [sensing, neighbour, cognition, inclusive, evaluations, steps, eligible, wrapped] = trace.phases.slice(i + 4, i + 12);
      residualMs += phaseAccounting({ sensing, neighbour, cognition, inclusive, wrapped, evaluations, eligible, steps }).residual;
      inclusiveProbeMs += inclusive;
    }
  }
  const invalidReasons = [];
  if (trace.hidden) invalidReasons.push('Page became hidden');
  if (patchSteps === 0) invalidReasons.push('No patch steps in sampling window');
  else if (retained / patchSteps < .90) invalidReasons.push('Below target population on more than 10% of steps');
  if (!trace.rows.every((value, i) => i % 15 !== 11 || value === 1)) invalidReasons.push('Focal patch changed');
  const support = invalidReasons.length === 0;
  let clampedMs = 0, closeAskSeconds = 0;
  for (let i = 15; i < trace.rows.length; i += 15) {
    const stepDelta = trace.rows[i + 9] - trace.rows[i - 15 + 9];
    assert.equal(trace.rows[i + 13] - trace.rows[i - 15 + 13], stepDelta,
      'Detailed sampling patch rows and frame counter differ');
    const expected = spec.path === 'close' ? 4 : 6 * (trace.rows[i + 2] - trace.rows[i - 15 + 2]);
    assert.equal(stepDelta, expected, 'Detailed sampling missed or duplicated patch work');
    clampedMs += trace.rows[i + 7];
    closeAskSeconds += Math.min(.1, trace.rows[i + 1] / 1000) * (spec.speed === 16 ? 4 : 1.5);
  }
  const debtChange = last[3] - first[3], droppedSeconds = last[4] - first[4];
  const requested = spec.path === 'close' ? closeAskSeconds : (wallSeconds - clampedMs / 1000) * 4 * spec.speed;
  const delivered = spec.path === 'close' ? patchSeconds : completed;
  const throughput = requested > 0 && Math.abs(requested - delivered) <= .05 * requested + (spec.path === 'roamer' ? 1 : 0)
    && (spec.path === 'close' || (debtChange <= 1 && droppedSeconds === 0));
  partial.summary = { speed:spec.speed, path:spec.path, support, invalidReasons, throughput, ...frameStats, totalPatchMs, sensingMs, neighbourMs, cognitionMs,
    evaluations: instrumented ? evaluations : null, residualMs: instrumented ? residualMs : null,
    inclusiveProbeMs: instrumented ? inclusiveProbeMs : null,
    deliveredPerWallSecond: delivered / wallSeconds, deliveredOverClampedTarget: delivered / requested,
    transactionsPerWallSecond: completed / wallSeconds, patchSecondsPerWallSecond: patchSeconds / wallSeconds,
    requested, delivered, clampedMs, patchSteps, wallSeconds, completed, patchSeconds, retained,
    debtChange, droppedSeconds };
  if (desktop) {
    partial.saved = await page.evaluate(() => __persist.save());
    partial.summary.startingSlotMs = partial.startingSlot.elapsedMs;
    partial.summary.startBytes=partial.startingSlot.bytes;
    partial.summary.endBytes=partial.saved.bytes;
    partial.summary.deltaBytes=partial.saved.bytes-partial.startingSlot.bytes;
    const next = await open();
    partial.restored = { startupMs: next.startupMs, ...await next.page.evaluate(() => __persist.load()) };
    assert.deepEqual(partial.saved.identity, partial.restored.identity);
    assert.equal(partial.restored.close, false);
    if (spec.path === 'roamer') assert(partial.restored.identityBound && partial.restored.roamer > 0);
  }
  return partial;
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value) + '\n', { flag: 'wx' });
}

function verifyControls() {
  const validPhase = { sensing: 1, neighbour: 2, cognition: 3, inclusive: 7, wrapped: 8,
    evaluations: 10, eligible: 10, steps: 1 };
  assert.equal(phaseAccounting(validPhase).residual, 1);
  assert.throws(() => phaseAccounting({ ...validPhase, cognition: 8 }), /exceeds its enclosing interval/);
  assert.throws(() => phaseAccounting({ ...validPhase, evaluations: null }), /Missing or incomplete evaluator/);
  assert.throws(() => phaseAccounting({ ...validPhase, neighbour: -1 }), /negative or nonfinite/);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'persist-checkpoint-'));
  const receipt = { file: 'control.canonical.json.gz', sha256: hash('{"bank":300}') };
  const file = path.join(root, receipt.file);
  try {
    fs.writeFileSync(file, gzipSync('{"bank":300}'));
    compareCheckpoint(root, receipt, receipt, 'Positive archive control');
    assert.throws(() => verifiedCheckpoint(root, { ...receipt, sha256: hash('altered declaration') }),
      /differs from retained bytes/);
    fs.writeFileSync(file, gzipSync('{"bank":301}'));
    assert.throws(() => verifiedCheckpoint(root, receipt), /differs from retained bytes/);
  } finally {
    fs.rmSync(file, { force: true });
    fs.rmdirSync(root);
  }
  const before = { visible: true, focal: true, live: 16, timestamp: 1000, patchTime: 0,
    transactions: 0, debt: 0, dropped: 0 };
  const after = { ...before, timestamp: 1050, patchTime: .075 };
  const passive = { hidden: false, passiveIntervals: [50], passiveWork: {
    before, after, steps: 4, eligible: 4, otherSteps: 0, rows: [1050, 16, 1, .075, 0, 0, 0, 0, 1, 4, 4, 0] } };
  const close = { path: 'close', count: 16, speed: 1 };
  assert(passiveWorkload(passive, close).support && passiveWorkload(passive, close).throughput);
  const inactive = passiveWorkload({ ...passive, passiveWork: { ...passive.passiveWork,
    after: { ...after, patchTime: 0 }, steps: 0, eligible: 0, rows: [1050, 16, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0] } }, close);
  assert(!inactive.support && inactive.invalidReasons.includes('Passive run delivered no simulated patch time'));

  // Nine eligible idle frames, then twelve underpopulated steps in the only working frame.
  const intervals = Array(10).fill(50);
  const rows = intervals.flatMap((_, i) => {
    const timestamp = 1050 + i * 50;
    return i < 9 ? [timestamp, 16, 1, 0, 0, timestamp, 0, 0, 1, 0, 0, 0]
      : [timestamp, 15, 1, .6, 2, timestamp, 0, 0, 1, 12, 0, 0];
  });
  const concentrated = passiveWorkload({ hidden: false, passiveIntervals: intervals, passiveWork: {
    before: { ...before, clockLast: 1000 }, after: { ...after, timestamp: 1500, patchTime: .6, transactions: 2 },
    steps: 12, eligible: 0, otherSteps: 0, rows } }, { path: 'roamer', count: 16, speed: 1 });
  assert.equal(rows.filter((_, i) => i % 12 === 1 && rows[i] >= 16).length / intervals.length, .90);
  assert(concentrated.throughput && !concentrated.support &&
    concentrated.invalidReasons.includes('Passive focal population below target per patch step'));
  console.log('PASS phase and archive controls; passive gate rejects inactive work and clustered underpopulation despite 90% eligible frames');
}

function checkPurityPair(evidencePath, spec, control, runs) {
  const { original: a, instrumented: b } = runs;
  compareCheckpoint(evidencePath, a.preparation.fixture, b.preparation.fixture, 'Initial fixture');
  compare(evidencePath, a.main, b.main);
  reconcile(a.main, spec.path, false);
  reconcile(b.main, spec.path, true);
  compareCheckpoint(evidencePath, a.loaded.state, b.loaded.state, 'Reload off/on');
  assert.deepEqual(a.saved.state, b.saved.state);
  assert.equal(Boolean(a.saved.retained), Boolean(b.saved.retained), 'Off/on pre-save Roamer presence differs');
  if (a.saved.retained) {
    compareCheckpoint(evidencePath, a.saved.retained, b.saved.retained, 'Pre-save Roamer off/on');
    compareCheckpoint(evidencePath, a.loaded.retained, b.loaded.retained, 'Restored Roamer off/on');
  }
  if (a.continuation) {
    compare(evidencePath, a.continuation, b.continuation);
    reconcile(a.continuation, spec.path, false);
    reconcile(b.continuation, spec.path, true);
  }
  if (control) {
    budgetControl(a.main, spec.speed);
    compareCheckpoint(evidencePath, a.main.planted, b.main.planted, 'Bank plant off/on');
    assert.notEqual(a.main.checkpoints[0][1].sha256, a.main.planted.sha256, 'Bank plant hash unchanged');
    assert.throws(() => compareCheckpoint(evidencePath, a.main.checkpoints[0][1], a.main.planted, 'Bank plant'),
      /canonical checkpoint mismatch/);
  }
  return a.preparation.fixture;
}

function checkInactive(inactive, controlSpec) {
  assert(!inactive.trace.hidden && inactive.trace.passiveWork.before.visible &&
    inactive.trace.passiveWork.before.focal && inactive.trace.passiveWork.before.live === controlSpec.count &&
    inactive.summary.invalidReasons.includes('Passive run delivered no simulated patch time') && !inactive.summary.support,
  'Visible inactive passive control was not rejected for zero delivered work');
}

async function developerSmoke({ chromium, config, url, order, write, archive, evidencePath, manifest }) {
  const attempts = [];
  async function attempt(name, spec, variant, operation) {
    const record = { classification: 'developer-smoke', head: manifest.head, name, spec, variant };
    write(name + '-attempt', record);
    try {
      const result = await operation();
      write(name, { ...record, status: 'pass', result });
      attempts.push({ ...record, status: 'pass' });
      return result;
    } catch (error) {
      const failure = { ...record, status: 'fail', reason: error.message, stack: error.stack };
      write(name + '-failure', failure);
      attempts.push(failure);
      return null;
    }
  }

  const smokeStress = order.find(s => s.path === 'roamer' && s.speed === 4);
  for (const [index, spec] of [...order, {...smokeStress,speed:16}].entries()) {
    const prefix = 'smoke-' + index;
    const control = spec.path === 'roamer' && spec.speed === 16;
    const runs = {};
    for (const variant of ['original', 'instrumented']) {
      const name = prefix + '-purity-' + variant;
      runs[variant] = await attempt(name, spec, variant, () =>
        withBrowser(chromium, config, url, variant, true, name, write, archive,
          (page, startup, open, partial) => purity(page, spec, open, control, partial, evidencePath)));
    }
    const reference = await attempt(prefix + '-purity-pair', spec, 'pair', () => {
      assert(runs.original && runs.instrumented, 'Both replay arms must pass before their pair can be verified');
      return checkPurityPair(evidencePath, spec, control, runs);
    });

    if (control) continue; // extra x16 correctness-only pair
    for (const variant of ['frame-only', 'passive', 'original', 'instrumented']) {
      const name = prefix + '-running-' + variant;
      await attempt(name, spec, variant, () =>
        withBrowser(chromium, config, url, variant, false, name, write, archive, async (page, startup, open, partial) => {
          const result = await performanceTrial(page, spec, startup, open, false, variant, partial);
          if (reference) compareCheckpoint(evidencePath, reference, result.preparation.fixture, 'Smoke initial fixture');
          const progress = partial.progress = await page.evaluate(() => __persist.progress());
          assert(progress.patchTime > 0 && (spec.path === 'close' || progress.transactions > 0),
            'Smoke running path produced no engine work');
          if (variant === 'passive') assert(result.summary.steps > 0, 'Passive observer recorded no patch steps');
          if (variant === 'instrumented') assert(result.summary.evaluations > 0, 'Detailed probe recorded no evaluator work');
          if (variant === 'frame-only') assert(result.summary.visible, 'Frame-only page was hidden');
          return result;
        }));
    }
  }

  const controlSpec = order.find(spec => spec.path === 'close' && spec.speed === 1);
  const name = 'smoke-passive-visible-inactive-control';
  await attempt(name, controlSpec, 'passive', () =>
    withBrowser(chromium, config, url, 'passive', false, name, write, archive, async (page, startup, open, partial) => {
      const result = await performanceTrial(page, controlSpec, startup, open, false, 'passive', partial, true);
      checkInactive(result, controlSpec);
      return result;
    }));

  const rendererName = 'smoke-real-renderer-native-dispatch';
  await attempt(rendererName, controlSpec, 'original', () =>
    withBrowser(chromium, config, url, 'original', true, rendererName, write, archive, async (page, startup, open, partial) => {
      const result = partial.renderer = await page.evaluate(() => __persist.rendererDispatch());
      assert(result.enabled && result.active, 'Real WebGL renderer unavailable on the smoke host');
      assert(result.engineCaptures > 0 && result.nativeRequests > 0 && result.nativeCalls > 0,
        'Native renderer callback execution was not observed');
      return result;
    }));

  const failed = attempts.filter(record => record.status === 'fail').length;
  write('smoke-summary', { classification: 'developer-smoke', head: manifest.head,
    status: failed ? 'fail' : 'pass', failed, attempts });
  assert.equal(failed, 0, 'Developer smoke failed; see retained attempts');
}

async function main() {
  const [action, configPath, pinPath, runOutput] = process.argv.slice(2);
  if (action === 'check-r452') {
    const root = configPath;
    const receipts = fs.readFileSync(path.join(root,'SHA256SUMS'),'utf8').trim().split(/\r?\n/);
    for(const line of receipts) {
      const [digest,file]=line.split(/\s+/);
      assert.equal(hash(fs.readFileSync(path.join(root,file))),digest,file);
    }
    const failed=fs.readdirSync(root).filter(f=>f.endsWith('-frame-only-invalid.json'));
    assert.equal(failed.length,72);
    for(const file of failed){
      const {partial:{before,after}}=JSON.parse(fs.readFileSync(path.join(root,file)));
      assert(!(before.same && after.same && after.time>before.time && after.steps>before.steps));
      frameWork('close',before,after);
      assert.throws(()=>frameWork('roamer',before,after));
      assert.throws(()=>frameWork('close',before,before));
      assert.throws(()=>frameWork('close',before,{...after,same:false}));
      assert.throws(()=>frameWork('close',before,{...after,steps:before.steps+1}));
      frameWork('roamer',before,{...after,steps:before.steps+1});
    }
    const rows=JSON.parse(fs.readFileSync(path.join(root,'desktop-verdicts.json'))).summaries;
    const group=(p,s)=>rows.filter(x=>x.path===p&&x.speed===s);
    assert.equal(rows.length,144);
    for(const speed of [1,16]){
      assert.equal(group('close',speed).length,36);
      assert(group('close',speed).every(x=>x.completed===0&&x.patchSeconds>0&&x.retained===x.patchSteps));
    }
    assert.equal(group('roamer',1).filter(x=>x.support&&x.completed===12).length,36);
    assert.equal(group('roamer',16).filter(x=>!x.support&&x.retained<.9*x.patchSteps&&x.passive.eligible<.9*x.passive.steps).length,36);
    return console.log('PASS',receipts.length,'digests, 72 old rejections, path controls and 144 row classifications');
  }
  if (action === 'verify-controls') {
    checkRate(58.8,59.3);checkRate(60.6,60.1);
    for(const [n,p] of [[58.79],[60.61],[60,59.49]])assert.throws(()=>checkRate(n,p));
    const plan = schedule(repertoire());
    assert.equal(new Set(plan.map(x=>x.key)).size,144);
    assert(plan.every((x,i)=>!i || x.digest>plan[i-1].digest));
    return verifyControls();
  }
  assert(['freeze', 'execute-after-review', 'developer-smoke'].includes(action),
    'Use verify-controls, freeze, developer-smoke or execute-after-review');
  const smoke = action === 'developer-smoke';
  const evidencePath = smoke ? pinPath : runOutput;
  const head = git('rev-parse', 'HEAD').toString().trim();
  assert.equal(git('status', '--porcelain', '--untracked-files=no').toString(), '', 'Tracked worktree must be clean');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const manifest = identity(config, head);
  if (action === 'freeze') {
    writeJson(pinPath, manifest);
    return;
  }
  if (smoke) assert.equal(config.arm, 'linux', 'Director developer smoke uses the Linux host');
  else assert.deepEqual(manifest, JSON.parse(fs.readFileSync(pinPath, 'utf8')), 'Host or harness differs from reviewed pin');
  fs.mkdirSync(evidencePath);
  const write = (name, value) => writeJson(path.join(evidencePath, name + '.json'),
    smoke ? { classification: 'developer-smoke', head, data: value } : value);
  const archive = (name, canonical) => {
    assert(/^[a-z0-9-]+$/.test(name), 'Unsafe checkpoint evidence label');
    const file = name + '.canonical.json.gz';
    const bytes = Buffer.from(canonical);
    fs.writeFileSync(path.join(evidencePath, file), gzipSync(bytes), { flag: 'wx' });
    return { file, sha256: hash(bytes) };
  };
  const hostRates = {};
  const record = (name,value)=>{
    write(name,value);
    if(name.startsWith('host-rate-')){
      hostRates[name]=value;
      fs.writeFileSync(path.join(evidencePath,'host-manifest.json'),JSON.stringify({...manifest,hostRates}));
    }
  };
  write('identity', manifest);
  verifyControls();
  fs.writeFileSync(path.join(evidencePath, 'closeup-original.js'), original);
  fs.writeFileSync(path.join(evidencePath, 'closeup-instrumented.js'), transformed);
  const { chromium } = require('playwright');
  const server = await serve(), url = 'http://127.0.0.1:' + server.address().port;
  const cells = repertoire();
  const order = smoke ? cells.filter(spec => spec.count === 16 && spec.seed === fixture.seeds[0]) : cells;
  write('order', order);
  const initialFixtures = [];
  try {
    if (smoke) return await developerSmoke({ chromium, config, url, order, write, archive, evidencePath, manifest });
    // Preserve the old high-debt and planted mutation control, outside timed cells.
    const stress = order.find(s=>s.path==='roamer' && s.count===16 && s.seed===fixture.seeds[0]);
    const purityOrder = [...order, {...stress,speed:16}];
    write('purity-order',purityOrder);
    for (const [index, spec] of purityOrder.entries()) {
      const control = spec.path === 'roamer' && spec.speed === 16 && spec.count === 16 && spec.seed === fixture.seeds[0];
      const runs = {};
      try {
        for (const variant of ['original', 'instrumented']) {
          const name = 'purity-' + index + '-' + variant;
          runs[variant] = await withBrowser(chromium, config, url, variant, true, name, write, archive,
            (page, startup, open, partial) => purity(page, spec, open, control, partial, evidencePath));
          write(name, runs[variant]);
        }
        initialFixtures[index] = checkPurityPair(evidencePath, spec, control, runs);
      } catch (error) {
        write('purity-' + index + '-gate-invalid', { spec, reason: error.message, stack: error.stack });
        throw error;
      }
    }
    const desktop = config.arm === 'desktop';
    const summaries = [];
    const controlSpec = order.find(spec => spec.path === 'close' && spec.speed === 1 && spec.count === 16);
    const controlName = 'passive-visible-inactive-control';
    const inactive = await withBrowser(chromium, config, url, 'passive', false, controlName, record, archive,
      (page, startup, open, partial) => performanceTrial(page, controlSpec, startup, open, false, 'passive', partial, true));
    write(controlName, inactive);
    checkInactive(inactive, controlSpec);
    {
      for (const [ordinal, {index, repeat}] of schedule(order).entries()) {
        const spec = order[index];
        const pair = desktop ? ['frame-only', 'passive', 'original'] : ['frame-only', 'passive', 'original', 'instrumented'];
        const start = ordinal % pair.length;
        const paired = {}, failed = [];
        for (const variant of [...pair.slice(start), ...pair.slice(0, start)]) {
          const name = 'performance-' + index + '-' + repeat + '-' + variant;
          try {
            paired[variant] = await withBrowser(chromium, config, url, variant, false, name, record, archive,
              (page, startup, open, partial) => performanceTrial(page, spec, startup, open,
                desktop && variant === 'original', variant, partial));
            write(name, paired[variant]);
          } catch (error) {
            if(error.stopHost) throw error;
            failed.push({ variant, reason: error.message });
          }
        }
        const variants = Object.keys(paired);
        if (variants.length) {
          const reference = initialFixtures[index];
          for (const variant of variants) {
            try {
              compareCheckpoint(evidencePath, reference, paired[variant].preparation.fixture, 'Real-clock initial fixture');
            } catch (error) {
              failed.push({ variant, reason: error.message, stack: error.stack });
            }
          }
        }
        if (failed.length) write('performance-' + index + '-' + repeat + '-pair-invalid', { spec, failed });
        const base = paired.original?.summary, passive = paired.passive?.summary, timed = paired.instrumented?.summary;
        const frameOnly = paired['frame-only']?.summary;
        const passiveObserverOverhead = passive?.p95 / frameOnly?.p95 - 1;
        const overheadMeasured = frameOnly?.visible && Number.isFinite(passiveObserverOverhead);
        if (desktop) {
          summaries.push({ rates:Object.fromEntries(variants.map(v=>[v,paired[v].rate])), ...base, path: spec.path, speed: spec.speed, count: spec.count, seed: spec.seed, repeat,
            p95: passive?.p95 ?? null, slowShare: passive?.slowShare ?? null,
            passive, frameOnly, passiveObserverOverhead, throughput: Boolean(base?.throughput && passive?.throughput),
            support: !failed.length && Boolean(base?.support && passive?.support && overheadMeasured), failed });
        } else {
          const overhead = timed?.totalPatchMs / timed?.patchSteps / (base?.totalPatchMs / base?.patchSteps) - 1;
          const frameOverhead = timed?.p95 / frameOnly?.p95 - 1;
          const detailedFrameOverhead = base?.p95 / frameOnly?.p95 - 1;
          const resolution = paired.instrumented?.timerResolution?.minimumPositiveMs;
          const resolved = resolution > 0 && timed?.evaluations > 0 &&
            [timed.sensingMs, timed.neighbourMs, timed.cognitionMs].every(total => total / timed.evaluations >= resolution);
          const attributionValid = Boolean(!failed.length && overheadMeasured && base?.support && timed?.support && passive?.support &&
            Number.isFinite(overhead) && overhead <= .10 && Number.isFinite(frameOverhead) && frameOverhead <= .10 && resolved);
          write('attribution-' + index + '-' + repeat, { overhead, frameOverhead, detailedFrameOverhead, passiveObserverOverhead, frameOnly,
            resolution, resolved, attributionValid, failed, base, timed, passive });
        }
      }
    }
    if (desktop) {
      const verdicts = [];
      const rateComparisons = [];
      for (const fast of summaries.filter(sample => sample.speed === fixture.speeds[sample.path][1])) {
        const normal = summaries.find(sample => sample.speed === 1 && sample.path === fast.path &&
          sample.count === fast.count && sample.seed === fast.seed && sample.repeat === fast.repeat);
        const comparable = Boolean(fast.support && normal?.support);
        const faster = comparable && fast.patchSecondsPerWallSecond > normal.patchSecondsPerWallSecond &&
          (fast.path === 'close' || fast.transactionsPerWallSecond > normal.transactionsPerWallSecond) &&
          fast.passive.patchSecondsPerWallSecond > normal.passive.patchSecondsPerWallSecond &&
          (fast.path === 'close' || fast.passive.transactionsPerWallSecond > normal.passive.transactionsPerWallSecond);
        rateComparisons.push({ path: fast.path, fastSpeed: fast.speed, count: fast.count, seed: fast.seed, repeat: fast.repeat,
          comparable, faster, normal: normal?.deliveredPerWallSecond ?? null, fast: fast.deliveredPerWallSecond ?? null });
        for (const sample of [fast, normal]) if (sample) sample.matchedSpeed = comparable ? faster : null;
      }
      const limits = fixture.thresholds;
      for (const mode of fixture.paths) for (const speed of fixture.speeds[mode]) {
        const group = summaries.filter(sample => sample.path === mode && sample.speed === speed && sample.count === 16);
        assert.equal(group.length, 9);
        const p95s = group.map(sample => sample.p95 ?? Infinity).sort((a, b) => a - b);
        const medianP95 = p95s[4], worstP95 = p95s[8];
        const fails = sample => sample.p95 > limits.worstP95Ms || sample.slowShare > limits.slowFrameShare || !sample.throughput || sample.matchedSpeed === false;
        const repeatMiss = new Set(group.filter(fails).map(sample => sample.seed)).size >= 2 ||
          medianP95 > limits.medianP95Ms && new Set(group.filter(sample => sample.p95 > limits.medianP95Ms).map(sample => sample.seed)).size >= 2;
        verdicts.push({ path: mode, speed, medianP95, worstP95, verdict:
          group.some(sample => !sample.support || sample.matchedSpeed === null) ? 'inconclusive' :
            repeatMiss ? '16 misses the budget' :
              medianP95 <= limits.medianP95Ms && !group.some(fails) ? 'fits this cell' : 'inconclusive' });
      }
      write('desktop-verdicts', { verdicts, summaries, rateComparisons });
    }
  } finally {
    server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
