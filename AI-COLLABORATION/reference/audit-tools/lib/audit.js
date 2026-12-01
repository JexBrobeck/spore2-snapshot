/* audit-tools/lib/audit.js — shared result plumbing for the external audit utilities (PERF-002).
 *
 * Pure Node, no browser, no Playwright. The page is passed in, never required, so every tool file can be
 * syntax-checked and loaded without a browser present.
 *
 * Contract of a result file (schema "audit-tool/1"):
 *   { schema, tool, toolVersion, repo{sha,branch,dirty,frozenAncestor}, startedAt, endedAt, durationMs,
 *     environment, preconditions[], measurements, verdict, classification{kind,reason}, errors[], limits[] }
 *
 * verdict is one of:  ok | perf-fail | harness-error | browser-error
 *   ok            — measured, and inside the gate cited in the file
 *   perf-fail     — measured, and outside it. A RESULT, not a tool failure
 *   harness-error — a precondition failed (wrong view, no patch, missing global); no usable measurement
 *   browser-error — the page threw, crashed or refused the request; no usable measurement
 *
 * Exit codes are carried by tests/serve.js and tests/runner-gate.js, unchanged:
 *   0 measured (whatever the verdict) · 1 harness or precondition error · 2 browser could not start.
 * So a slow frame is exit 0 with verdict "perf-fail", and a broken harness is exit 1. That is the whole
 * point of the split: performance must never look like infrastructure, and infrastructure must never look
 * like a verdict on the game.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const SCHEMA = 'audit-tool/1';
const VERSION = '1.0.0';
/** The frozen M1 candidate every audit run must be attributable to. */
const FROZEN_M1 = '2caed7592d12c417c87a0affb346bd037c8e2f56';
/** tests/v_bench.js's existing page gate, reused rather than invented: "no frame over 50 ms in any view". */
const FRAME_GATE_MS = 50;
/** Repo root: this file is <repo>/AI-COLLABORATION/reference/audit-tools/lib/audit.js */
const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const RESULTS = path.join(REPO, 'AI-COLLABORATION', 'reference', 'audit-tools', 'results');

/** Git state of the checkout running the tool. Every result names the SHA it belongs to. */
function repoState() {
  const out = { sha: null, branch: null, dirty: null, dirtyPaths: [], frozenAncestor: null, frozenTarget: FROZEN_M1, error: null };
  try {
    out.sha = execSync('git rev-parse HEAD', { cwd: REPO, encoding: 'utf8' }).trim();
    out.branch = execSync('git rev-parse --abbrev-ref HEAD', { cwd: REPO, encoding: 'utf8' }).trim();
    const dirty = execSync('git status --porcelain --untracked-files=no', { cwd: REPO, encoding: 'utf8' }).trim();
    out.dirty = dirty.length > 0;
    if (dirty) out.dirtyPaths = dirty.split('\n').slice(0, 20);
  } catch (e) {
    out.error = String((e && e.message) || e).split('\n')[0];
  }
  try {
    execSync('git merge-base --is-ancestor ' + FROZEN_M1 + ' HEAD', { cwd: REPO });
    out.frozenAncestor = true;
  } catch (e) {
    out.frozenAncestor = out.sha ? false : null;
  }
  return out;
}

/** Node-side environment of the runner, so a result is attributable to more than the page. */
function environment(extra) {
  const e = {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    cpus: (require('os').cpus() || []).length,
    loadavg: require('os').loadavg(),
    viewport: [Number(process.env.W) || 400, Number(process.env.H) || 850],
    cpuThrottle: Number(process.env.CPU) || 1,
    rafCap: process.env.RAF ? Number(process.env.RAF) : null,
    query: process.env.Q === undefined ? '?nostart' : process.env.Q,
    chromeArgs: process.env.CHROME_ARGS || null,
    chromePath: process.env.CHROME_PATH || null,
  };
  if (extra) Object.assign(e, extra);
  return e;
}

/** Nearest-rank percentile, matching the definition the app's own bench() uses (Math.floor(n * p)). */
function percentile(sorted, p) {
  const n = sorted.length;
  if (!n) return 0;
  return sorted[Math.min(n - 1, Math.max(0, Math.floor(n * p)))];
}

/** Frame-interval summary. intervals are rAF deltas in milliseconds. */
function summarize(intervals, gate) {
  const xs = (intervals || []).filter(x => Number.isFinite(x) && x >= 0).slice().sort((a, b) => a - b);
  const n = xs.length;
  if (!n) return { frames: 0, gateMs: gate || FRAME_GATE_MS };
  const g = gate || FRAME_GATE_MS;
  const median = percentile(xs, 0.5);
  const sum = xs.reduce((a, b) => a + b, 0);
  return {
    frames: n,
    median: round(median),
    p95: round(percentile(xs, 0.95)),
    p99: round(percentile(xs, 0.99)),
    max: round(xs[n - 1]),
    mean: round(sum / n),
    overGate: xs.filter(x => x > g).length,
    over2xMedian: median > 0 ? xs.filter(x => x > median * 2).length : 0,
    gateMs: g,
  };
}

function round(x) {
  return Number.isFinite(x) ? Math.round(x * 1000) / 1000 : null;
}

/** Errors and preconditions for one run. */
function makeRecorder() {
  const errors = [];
  const preconditions = [];
  return {
    errors,
    preconditions,
    /** Record a precondition; a false one is a harness error (exit 1), never a performance verdict. */
    precondition(id, ok, detail) {
      preconditions.push({ id, ok: !!ok, detail: detail === undefined ? null : detail });
      if (!ok) errors.push({ phase: 'precondition', code: 'E_PRECONDITION', message: id + (detail ? ': ' + detail : ' failed') });
      return !!ok;
    },
    harness(code, message) {
      errors.push({ phase: 'harness', code: code || 'E_HARNESS', message: String((message && message.message) || message) });
    },
    browser(code, message) {
      errors.push({ phase: 'browser', code: code || 'E_BROWSER', message: String((message && message.message) || message) });
    },
  };
}

/**
 * Watch the page for real browser failures. The filters mirror tests/serve.js so a font fetch or a
 * favicon 404 is not reported as a rendering error.
 */
function watchPage(page, rec) {
  const seen = { pageErrors: [], consoleErrors: [] };
  const ignore = /fonts\.g|ERR_|Failed to load/i;
  const onPageError = e => {
    const msg = String((e && e.message) || e);
    seen.pageErrors.push(msg);
    rec.browser('E_PAGE_ERROR', msg);
  };
  const onConsole = m => {
    if (m.type() !== 'error' || ignore.test(m.text())) return;
    seen.consoleErrors.push(m.text());
    rec.browser('E_CONSOLE_ERROR', m.text());
  };
  if (page.on) {
    page.on('pageerror', onPageError);
    page.on('console', onConsole);
  }
  return {
    seen,
    detach() {
      if (!page.off) return;
      page.off('pageerror', onPageError);
      page.off('console', onConsole);
    },
  };
}

/**
 * The verdict. Browser failures outrank harness failures outrank performance, because a measurement that
 * could not be taken must never be reported as a measurement that came out badly.
 */
function classify(errors, perfFailure) {
  const es = Array.isArray(errors) ? errors : [];
  const browser = es.find(x => x.phase === 'browser');
  if (browser) return { verdict: 'browser-error', kind: 'browser', reason: browser.code + ' — ' + browser.message };
  const pre = es.find(x => x.phase === 'precondition');
  if (pre) return { verdict: 'harness-error', kind: 'precondition', reason: pre.message };
  if (es.length) return { verdict: 'harness-error', kind: 'harness', reason: es[0].code + ' — ' + es[0].message };
  if (perfFailure) return { verdict: 'perf-fail', kind: 'performance', reason: perfFailure };
  return { verdict: 'ok', kind: 'ok', reason: 'measured, within the cited gate' };
}

/** Write the result JSON, print a one-line summary and the path, and return the counts for runner-gate. */
function finish(ctx) {
  const { tool, rec, measurements, perfFailure, env, limits, startedAt } = ctx;
  const classification = classify(rec.errors, perfFailure);
  const completed = classification.verdict === 'ok' || classification.verdict === 'perf-fail';
  const result = {
    schema: SCHEMA,
    tool,
    toolVersion: VERSION,
    startedAt,
    endedAt: new Date().toISOString(),
    durationMs: Date.now() - new Date(startedAt).getTime(),
    repo: repoState(),
    environment: env || environment(),
    preconditions: rec.preconditions,
    measurements: measurements || {},
    verdict: classification.verdict,
    classification: { kind: classification.kind, reason: classification.reason },
    errors: rec.errors,
    limits: (limits || []).concat([
      'No acceptance threshold is set, changed or implied by this tool. Frame gates are cited from tests/v_bench.js.',
      'A result belongs only to the repo.sha it names; a dirty tree (repo.dirty) is not evidence of a committed state.',
    ]),
  };
  let file = null;
  try {
    fs.mkdirSync(RESULTS, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const sha8 = (result.repo.sha || 'nogit').slice(0, 8);
    file = path.join(RESULTS, tool + '-' + sha8 + '-' + stamp + '.json');
    fs.writeFileSync(file, JSON.stringify(result, null, 2));
  } catch (e) {
    result.errors.push({ phase: 'harness', code: 'E_WRITE', message: String((e && e.message) || e) });
  }
  const line = 'AUDIT ' + JSON.stringify({
    tool, verdict: result.verdict, kind: classification.kind, reason: classification.reason,
    sha: result.repo.sha, dirty: result.repo.dirty, file,
  });
  if (typeof ctx.log === 'function') ctx.log(line);
  if (!file) console.log(line);
  // runner-gate: a completed measurement is a pass (whatever the performance verdict); an error is a failure.
  return { passed: completed ? 1 : 0, failed: completed ? 0 : 1, result, file };
}

/** Poll until fn() is truthy or the deadline passes. Returns the last value. */
async function waitFor(fn, timeoutMs, stepMs) {
  const deadline = Date.now() + (timeoutMs || 15000);
  const step = stepMs || 200;
  let last = null;
  for (;;) {
    last = await fn();
    if (last) return last;
    if (Date.now() > deadline) return last;
    await new Promise(r => setTimeout(r, step));
  }
}

module.exports = {
  SCHEMA, VERSION, FROZEN_M1, FRAME_GATE_MS, REPO, RESULTS,
  repoState, environment, summarize, percentile, round,
  makeRecorder, watchPage, classify, finish, waitFor,
};
