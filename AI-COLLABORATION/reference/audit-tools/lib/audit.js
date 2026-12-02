/* audit-tools/lib/audit.js — shared result plumbing for the external audit utilities (PERF-002, corrections).
 *
 * Pure Node, no browser, no Playwright. The page is passed in, never required, so every tool file can be
 * syntax-checked and loaded without a browser present.
 *
 * Three things are kept apart on purpose, because conflating them is how a slow build got called a broken
 * harness and how a passing self-test got called a measurement:
 *
 *   validity    — was a measurement actually taken, with the artifacts it needs?  valid | invalid
 *   reporting   — descriptive classifications (v_bench's 50 ms gate, this tool's own bands). Never acceptance.
 *   acceptance  — the frozen M1 criteria in VISUAL-002-M1-EVIDENCE.md §5, each pass | fail | not-evaluated.
 *
 * The 50 ms v_bench gate and the 2 MiB memory band are NOT acceptance criteria and are never substituted for
 * one. M1's criteria are p99 ≤ 33 ms (desktop standing), no frame over 100 ms during the descent, geometry
 * return to baseline ±5, heap growth under 10 MB, and no monotonic accumulation.
 *
 * verdict: pass | fail | not-evaluated | invalid | harness-error | browser-error
 *
 * Exit codes are carried by tests/serve.js and tests/runner-gate.js, unchanged:
 *   0 a valid acceptance verdict was reached (pass or fail) · 1 the run produced no verdict · 2 no browser.
 * A build that misses its criterion is exit 0 with verdict "fail": performance must never look like
 * infrastructure, and infrastructure must never look like a verdict on the game.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const { execFileSync } = require('child_process');

const SCHEMA = 'audit-tool/2';
const VERSION = '2.0.0';
/**
 * The implementation identity every audit run must be attributable to: the accepted successor (BOOT-001) integrated
 * at 2b21e91. It differs from the original baseline in startup ordering only — loop.js and index.html — and changes
 * no criterion or threshold. The baseline itself stays recorded, because evidence already collected against it is
 * never relabelled as successor evidence.
 */
const FROZEN_M1 = '2b21e91bb0c05656c61cf00b2b518e388a6a0550';
/**
 * The original M1 baseline (2caed75): the implementation every earlier measurement and capture was taken against, and
 * the source of the acceptance criteria. Historical target only — it is never the identity check.
 */
const M1_BASELINE = '2caed7592d12c417c87a0affb346bd037c8e2f56';
/** Repo root: this file is <repo>/AI-COLLABORATION/reference/audit-tools/lib/audit.js */
const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const RESULTS = path.join(REPO, 'AI-COLLABORATION', 'reference', 'audit-tools', 'results');
/** Production = everything the game ships, i.e. the tree minus this audit channel. */
const PRODUCTION_PATHSPEC = "' .' ':(exclude)AI-COLLABORATION'";

/**
 * The M1 acceptance criteria, quoted from VISUAL-002-M1-EVIDENCE.md §5 at the original baseline 2caed75. This is
 * the only place acceptance numbers are defined; no tool may restate, relax or replace them. The identity target
 * moved to the accepted successor; the criteria did not move with it, which is why the source names M1_BASELINE.
 */
const M1 = {
  source: 'AI-COLLABORATION/VISUAL-002-M1-EVIDENCE.md §5 (frozen at ' + M1_BASELINE.slice(0, 8) + ')',
  desktopStandingP99Ms: 33,
  descentMaxFrameMs: 100,
  geometryReturnTolerance: 5,
  heapGrowthMiB: 10,
  /** The five criteria, for the record and for `notEvaluated` lists. */
  criteria: [
    { id: 'M1-P99-DESKTOP', requirement: 'desktop standing p99 ≤ 33 ms', threshold: 33, unit: 'ms', tool: 'perf-closeup' },
    { id: 'M1-DESCENT-MAX', requirement: 'no frame over 100 ms during the descent', threshold: 100, unit: 'ms', tool: 'transitions' },
    { id: 'M1-GEOMETRY-RETURN', requirement: 'geometry returns to baseline ±5', threshold: 5, unit: 'geometries', tool: 'memory-cycles' },
    { id: 'M1-HEAP-GROWTH', requirement: 'heap growth under 10 MB', threshold: 10, unit: 'MiB', tool: 'memory-cycles' },
    { id: 'M1-NO-MONOTONIC', requirement: 'no monotonic resource accumulation', threshold: 0, unit: 'boolean', tool: 'memory-cycles' },
  ],
};

/** Descriptive only. tests/v_bench.js's page gate; NOT an acceptance criterion. */
const V_BENCH = {
  ms: 50,
  source: 'tests/v_bench.js — "no frame over 50 ms in any view"',
  role: 'reporting classification only; M1 acceptance uses p99 ≤ 33 ms and ≤ 100 ms during the descent',
};

/** Kept for callers that still ask for the reporting gate by name. */
const FRAME_GATE_MS = V_BENCH.ms;
/** This tool's own memory reporting band. Not acceptance; labelled as such everywhere it appears. */
const REPORT_BAND_MIB = 2;

/**
 * Git, always as an argument array.
 *
 * This used to build a shell string (`execSync('git ' + args)`). On Windows that is not merely a portability
 * annoyance, it is a correctness bug: single quotes are not quoting there, and a pathspec like
 * `':(exclude)AI-COLLABORATION'` arrives with literal quotes and unbalanced parentheses. Git then exits 128 —
 * which the old code read as "the tree differs", so every run on Windows reported production drift that did not
 * exist. Arguments are now passed as an array, so no shell parses them and a pathspec means what it says.
 */
function gitRun(args, opts) {
  const list = Array.isArray(args) ? args : [String(args)];
  try {
    const stdout = execFileSync('git', list, {
      cwd: (opts && opts.cwd) || REPO,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, status: 0, stdout: String(stdout || ''), stderr: '', error: null, args: list };
  } catch (e) {
    return {
      ok: false,
      status: typeof e.status === 'number' ? e.status : null,
      stdout: e.stdout ? String(e.stdout) : '',
      stderr: e.stderr ? String(e.stderr) : '',
      error: String((e && e.message) || e),
      args: list,
    };
  }
}

/** Convenience for a command that must succeed; returns { ok, stdout, ... } rather than throwing. */
function gitText(args, opts) {
  return gitRun(args, opts);
}

/**
 * `git diff --quiet` exit codes: 0 = no difference, 1 = difference, anything else = git itself failed.
 * The third case is the one that must never be read as drift.
 */
function classifyDiffExit(status) {
  if (status === 0) return { state: 'identical', matches: true, error: null };
  if (status === 1) return { state: 'differs', matches: false, error: null };
  return {
    state: 'unknown',
    matches: null,
    error: 'git exited ' + (status === null || status === undefined ? 'without a status' : status) +
      ' instead of 0 (identical) or 1 (differs)',
  };
}

/** Compare the shipped files with the frozen candidate. Answers identical / differs / unknown, never guessing. */
function productionDiff() {
  const r = gitRun(['diff', '--quiet', FROZEN_M1, '--', '.', ':(exclude)AI-COLLABORATION']);
  const c = classifyDiffExit(r.status);
  if (c.state === 'unknown') {
    c.error = (r.stderr || r.error || c.error || '').trim().split('\n')[0] || c.error;
  }
  c.exitStatus = r.status;
  return c;
}

/**
 * Git state of the checkout running the tool. Two SHAs are recorded separately, because the tooling and the
 * implementation move independently: `toolingHead` is the last commit that touched this directory, and
 * `implementationHead` is the commit the game code is at. `productionMatchesFrozen` says whether the shipped
 * files still equal the frozen M1 candidate, which is the claim any M1 measurement rests on.
 */
let repoCache = null;
function repoState() {
  if (repoCache) return repoCache;
  const out = {
    head: null, branch: null, toolingHead: null, implementationHead: null,
    dirty: null, dirtyPaths: [], productionDirty: null, productionUntracked: [],
    frozenTarget: FROZEN_M1, frozenAncestor: null, productionMatchesFrozen: null, error: null,
  };
  const head = gitText(['rev-parse', 'HEAD']);
  out.head = head.ok ? head.stdout.trim() : null;
  out.implementationHead = out.head;
  const branch = gitText(['rev-parse', '--abbrev-ref', 'HEAD']);
  out.branch = branch.ok ? branch.stdout.trim() : null;
  const tooling = gitText(['log', '-1', '--format=%H', '--', 'AI-COLLABORATION/reference/audit-tools']);
  out.toolingHead = tooling.ok && tooling.stdout.trim() ? tooling.stdout.trim() : out.head;

  const dirty = gitText(['status', '--porcelain', '--untracked-files=no']);
  out.dirty = dirty.ok ? dirty.stdout.trim().length > 0 : null;
  if (dirty.ok && dirty.stdout.trim()) out.dirtyPaths = dirty.stdout.trim().split('\n').slice(0, 20);

  const prod = gitText(['status', '--porcelain', '--untracked-files=normal', '--', '.', ':(exclude)AI-COLLABORATION']);
  out.productionDirty = prod.ok ? prod.stdout.trim().length > 0 : null;
  if (prod.ok && prod.stdout.trim()) out.productionUntracked = prod.stdout.trim().split('\n').slice(0, 20);

  if (!head.ok) out.error = (head.stderr || head.error || 'git rev-parse HEAD failed').trim().split('\n')[0];

  /* 0 = ancestor, 1 = not an ancestor, anything else = git failed and the answer is unknown. */
  const ancestor = gitRun(['merge-base', '--is-ancestor', FROZEN_M1, 'HEAD']);
  out.frozenAncestor = ancestor.status === 0 ? true : (ancestor.status === 1 ? false : null);
  if (ancestor.status !== 0 && ancestor.status !== 1) {
    out.frozenAncestorError = (ancestor.stderr || ancestor.error || 'unknown git error').trim().split('\n')[0];
  }

  /* Tracked production files identical to the frozen candidate: the page a measurement loads is that build. */
  const diff = productionDiff();
  out.productionDiff = { state: diff.state, error: diff.error, exitStatus: diff.exitStatus };
  out.productionMatchesFrozen = diff.matches;
  /* The checkout cannot change under a single run, and every result in that run must name the same state. */
  repoCache = out;
  return out;
}

/** Only for tests that need to re-read the checkout after changing it. */
function resetRepoState() { repoCache = null; }

/**
 * Record the production-identity guard, keeping three outcomes apart: identical, genuinely different, and
 * "git could not tell us". The third is a harness problem and must never be reported as drift.
 */
function productionGuard(rec, repo) {
  const r = repo || repoState();
  if (r.productionMatchesFrozen === true) {
    return rec.guard('production-matches-frozen', true, 'the shipped files equal the frozen implementation');
  }
  if (r.productionMatchesFrozen === false) {
    return rec.guard('production-matches-frozen', false,
      'the shipped files differ from the frozen implementation (' + String(FROZEN_M1).slice(0, 8) +
      ') — a real difference, not a git failure');
  }
  return rec.guard('production-identity-check', false,
    'git could not determine whether the shipped files match the frozen implementation (' +
    ((r.productionDiff && r.productionDiff.error) || r.error || 'unknown git error') +
    ') — identity is unknown, which is not evidence of drift');
}

function environment(extra) {
  const e = {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    cpus: (os.cpus() || []).length,
    loadavg: os.loadavg(),
    viewport: [Number(process.env.W) || 400, Number(process.env.H) || 850],
    cpuThrottle: Number(process.env.AUDIT_CPU ?? process.env.CPU) || 1,
    rafCap: process.env.RAF ? Number(process.env.RAF) : null,
    query: process.env.Q === undefined ? '?nostart' : process.env.Q,
    chromeArgs: process.env.CHROME_ARGS || null,
    chromePath: process.env.CHROME_PATH || null,
  };
  if (extra) Object.assign(e, extra);
  return e;
}

/**
 * Which execution profile a run is. M1's frame criterion is a DESKTOP one; a phone viewport or CPU throttling
 * is supplementary and must never be reported as the desktop acceptance measurement.
 */
function profileOf(env, pageState) {
  const vp = (pageState && pageState.viewport) || (env && env.viewport) || [0, 0];
  const cpu = (env && env.cpuThrottle) || 1;
  const dpr = (pageState && pageState.dpr) || 1;
  const desktop = vp[0] >= 1000 && cpu <= 1 && dpr <= 2;
  return {
    name: desktop ? 'desktop' : 'phone',
    viewport: vp, dpr, cpuThrottle: cpu,
    criterionApplies: desktop,
    note: desktop
      ? 'unthrottled desktop viewport: the M1 desktop frame criterion applies'
      : 'throttled or narrow profile: supplementary only — the M1 desktop criterion is NOT evaluated on it',
  };
}

function percentile(sorted, p) {
  const n = sorted.length;
  if (!n) return 0;
  return sorted[Math.min(n - 1, Math.max(0, Math.floor(n * p)))];
}

function round(x) {
  return Number.isFinite(x) ? Math.round(x * 1000) / 1000 : null;
}

/** Frame-interval summary. `overGate` counts frames over the v_bench REPORTING gate (50 ms), not over M1. */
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

/** Descriptive classification against the v_bench gate. Never used to decide acceptance. */
function reporting(summary) {
  const s = summary || {};
  return {
    gateMs: V_BENCH.ms,
    source: V_BENCH.source,
    role: V_BENCH.role,
    frames: s.frames || 0,
    p99: s.p99 === undefined ? null : s.p99,
    max: s.max === undefined ? null : s.max,
    overGate: s.overGate === undefined ? null : s.overGate,
    classification: s.frames ? (s.overGate > 0 ? 'over-reporting-gate' : 'within-reporting-gate') : 'no-frames',
    bandMiB: REPORT_BAND_MIB,
  };
}

function makeRecorder() {
  const errors = [];
  const preconditions = [];
  const guards = [];
  return {
    errors,
    preconditions,
    guards,
    precondition(id, ok, detail) {
      preconditions.push({ id, ok: !!ok, detail: detail === undefined ? null : detail });
      if (!ok) errors.push({ phase: 'precondition', code: 'E_PRECONDITION', message: id + (detail ? ': ' + detail : ' failed') });
      return !!ok;
    },
    /** A validity guard: false means no qualifying verdict may be produced from this run. */
    guard(id, ok, detail) {
      guards.push({ id, ok: !!ok, detail: detail === undefined ? null : detail });
      if (!ok) errors.push({ phase: 'validity', code: 'E_INVALID', message: id + (detail ? ': ' + detail : ' failed') });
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

/** Validity is decided only by recorded guards: no guards, no verdict. */
function validityOf(rec) {
  const gs = (rec && rec.guards) || [];
  const bad = gs.filter(g => !g.ok);
  return {
    status: gs.length === 0 ? 'invalid' : (bad.length ? 'invalid' : 'valid'),
    checked: gs.length,
    failed: bad.length,
    reasons: bad.map(g => g.id + (g.detail ? ': ' + g.detail : ' failed')),
    guards: gs,
  };
}

/** One acceptance criterion. `measured` null/undefined ⇒ not-evaluated, never a pass. */
function criterion(id, requirement, comparator, threshold, measured, unit, extra) {
  let status = 'not-evaluated';
  const m = measured === null || measured === undefined ? null : Number(measured);
  if (m !== null && Number.isFinite(m)) {
    if (comparator === 'lte') status = m <= threshold ? 'pass' : 'fail';
    else if (comparator === 'lt') status = m < threshold ? 'pass' : 'fail';
    else if (comparator === 'gte') status = m >= threshold ? 'pass' : 'fail';
    else if (comparator === 'abs-delta-lte') status = Math.abs(m) <= threshold ? 'pass' : 'fail';
    else if (comparator === 'eq') status = m === threshold ? 'pass' : 'fail';
  }
  return Object.assign({
    id, requirement, comparator, threshold,
    measured: m,
    unit: unit || null,
    status,
    source: M1.source,
    basis: null,
    note: null,
  }, extra || {});
}

/** The acceptance block: this tool's criteria, plus what it deliberately did not evaluate. */
function acceptance(criteria, opts) {
  const o = opts || {};
  const cs = (criteria || []).filter(Boolean);
  const evaluated = cs.filter(c => c.status !== 'not-evaluated').length;
  const status = cs.some(c => c.status === 'fail')
    ? 'fail'
    : (cs.length > 0 && evaluated === cs.length ? 'pass' : 'not-evaluated');
  const notEvaluated = M1.criteria
    .filter(m => !cs.some(c => c.id === m.id))
    .map(m => ({ id: m.id, requirement: m.requirement, tool: m.tool }));
  return {
    scope: o.scope || 'criterion',
    status,
    evaluated,
    total: cs.length,
    milestone: 'withheld — M1 acceptance needs all five criteria plus the visual record; no single tool can grant it',
    criteria: cs,
    notEvaluatedByThisTool: notEvaluated,
    reason: o.reason || null,
  };
}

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
 * The verdict. Browser failures outrank harness failures outrank validity outrank acceptance, because a
 * measurement that could not be taken must never be reported as a measurement that came out badly.
 */
function classify(errors, validity, acc) {
  const es = Array.isArray(errors) ? errors : [];
  const browser = es.find(x => x.phase === 'browser');
  if (browser) return { verdict: 'browser-error', kind: 'browser', reason: browser.code + ' — ' + browser.message };
  const pre = es.find(x => x.phase === 'precondition');
  if (pre) return { verdict: 'harness-error', kind: 'precondition', reason: pre.message };
  const harness = es.find(x => x.phase === 'harness');
  if (harness) return { verdict: 'harness-error', kind: 'harness', reason: harness.code + ' — ' + harness.message };
  if (!validity || validity.status !== 'valid') {
    const why = (validity && validity.reasons && validity.reasons[0]) || 'no validity guard was recorded';
    return { verdict: 'invalid', kind: 'validity', reason: why };
  }
  const st = (acc && acc.status) || 'not-evaluated';
  if (st === 'pass') return { verdict: 'pass', kind: 'acceptance', reason: 'every criterion this tool evaluates passed' };
  if (st === 'fail') {
    const failed = (acc.criteria || []).filter(c => c.status === 'fail');
    const first = failed[0];
    return {
      verdict: 'fail', kind: 'acceptance',
      reason: failed.map(c => c.id + ': ' + c.measured + ' ' + (c.unit || '') + ' (limit ' +
        (c.comparator === 'lt' ? '<' : c.comparator === 'abs-delta-lte' ? '±' : '≤') + ' ' + c.threshold + ')').join('; ') ||
        (first && first.id) || 'an M1 criterion failed',
    };
  }
  return { verdict: 'not-evaluated', kind: 'acceptance', reason: (acc && acc.reason) || 'no criterion could be evaluated' };
}

/** A unique artifact path: tool, tag, SHA, timestamp and random suffix, so no run overwrites another. */
function uniquePath(tool, ext, tag) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  let sha8 = 'nogit';
  try { sha8 = (repoState().head || '').slice(0, 8) || 'nogit'; } catch (e) { }
  const rand = crypto.randomBytes(3).toString('hex');
  const name = [tool, tag, sha8, stamp, rand].filter(Boolean).join('-') + (ext || '.json');
  return path.join(RESULTS, name);
}

/** Write JSON, then read it back. A write that cannot be verified is a failed run, never a silent success. */
function writeJson(file, obj) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(obj, null, 2));
    const text = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') throw new Error('the written file did not parse as an object');
    return { ok: true, file, bytes: text.length };
  } catch (e) {
    return { ok: false, file, error: String((e && e.message) || e) };
  }
}

const MiB = n => round(n / 1048576);

/** Split timestamped frames [{t,d}] at absolute frame timestamps. Ranges are (from, to] in frame time. */
function splitFrames(frames, fromMs, toMs) {
  const pre = [];
  const during = [];
  const post = [];
  for (const f of frames || []) {
    if (toMs !== null && toMs !== undefined && f.t > toMs) post.push(f.d);
    else if (fromMs !== null && fromMs !== undefined && f.t > fromMs) during.push(f.d);
    else pre.push(f.d);
  }
  return { pre, during, post };
}

/**
 * Write the result JSON, print a one-line summary and return the counts for runner-gate.
 * `passOnNotEvaluated` is only for a tool that intentionally takes no measurement (preflight).
 */
function finish(ctx) {
  const { tool, rec, measurements, env, limits, startedAt } = ctx;
  const provenance = require('./provenance').current();
  const historical = repoState();
  const repo = provenance ? { ...historical, toolingHistoryHead: historical.toolingHead,
    toolingHead: provenance.toolingCheckoutSha } : historical;
  const validity = ctx.validity || validityOf(rec);
  const acc = ctx.acceptance || acceptance([], { reason: 'this tool records no M1 criterion' });
  const classification = classify(rec.errors, validity, acc);
  const result = {
    schema: SCHEMA,
    tool,
    toolVersion: VERSION,
    startedAt,
    endedAt: new Date().toISOString(),
    durationMs: Date.now() - new Date(startedAt).getTime(),
    repo,
    provenance,
    environment: env || environment(),
    preconditions: rec.preconditions,
    validity,
    measurements: measurements || {},
    reporting: ctx.reporting || null,
    acceptance: acc,
    verdict: classification.verdict,
    classification: { kind: classification.kind, reason: classification.reason },
    errors: rec.errors,
    limits: (limits || []).concat([
      'This tool measures and classifies. It sets no acceptance threshold; the criteria it evaluates are quoted from VISUAL-002-M1-EVIDENCE.md §5.',
      'A result belongs only to the repo.implementationHead it names, and only when repo.productionMatchesFrozen is true.',
      'The v_bench 50 ms gate and the 2 MiB band are reporting classifications, never acceptance.',
    ]),
  };

  let written = { ok: false, file: null, error: 'not attempted' };
  if (!ctx.noWrite) {
    written = writeJson(ctx.file || uniquePath(tool, '.json'), result);
    result.file = written.file;
    result.write = { ok: written.ok, bytes: written.bytes || null, error: written.error || null };
    if (!written.ok) {
      rec.guard('result-file-written', false, written.error);
      const again = classify(rec.errors, validityOf(rec), acc);
      result.verdict = again.verdict;
      result.classification = { kind: again.kind, reason: again.reason };
      result.validity = validityOf(rec);
    }
  } else {
    result.file = null;
    result.write = { ok: false, error: 'writing disabled' };
  }

  const line = 'AUDIT ' + JSON.stringify({
    tool, verdict: result.verdict, kind: result.classification.kind, reason: result.classification.reason,
    validity: result.validity.status, acceptance: acc.status,
    implementationHead: result.repo.implementationHead, toolingHead: result.repo.toolingHead,
    matchesFrozen: result.repo.productionMatchesFrozen, file: result.file,
  });
  if (typeof ctx.log === 'function') ctx.log(line);
  if (!ctx.log) console.log(line);

  const verdict = result.verdict;
  const completed = verdict === 'pass' || verdict === 'fail' ||
    (verdict === 'not-evaluated' && ctx.passOnNotEvaluated === true);
  return { passed: completed ? 1 : 0, failed: completed ? 0 : 1, result, file: result.file };
}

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
  SCHEMA, VERSION, FROZEN_M1, M1_BASELINE, FRAME_GATE_MS, V_BENCH, REPORT_BAND_MIB, M1,
  REPO, RESULTS, PRODUCTION_PATHSPEC,
  gitRun, gitText, classifyDiffExit, productionDiff, productionGuard, resetRepoState,
  repoState, environment, profileOf, summarize, reporting, percentile, round, MiB,
  makeRecorder, validityOf, criterion, acceptance, watchPage, classify, uniquePath, writeJson,
  splitFrames, finish, waitFor,
};
