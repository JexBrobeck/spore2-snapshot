/* tests/runner-gate.js — what exit code a page test earns (VISUAL-002 M1 correction, 2026-11-30).
 *
 * tests/serve.js used to exit 0 whenever the page test merely finished: a logged FAIL kept the whole run green. That is
 * a test-integrity defect, not a rendering one, and this module is the rule that fixes it. It is pure — no browser, no
 * files, no console — so the rule itself can be tested without a GPU (tests/t_runner_gate.js).
 *
 * Contract for a page test (tests/v_*.js), in order of preference:
 *   1. return { passed, failed }  the counts the test kept — the explicit contract; new and edited tests use this.
 *   2. return <number>            how many checks failed — accepted for a test that already counts that way.
 *   3. return nothing             the last "N passed, M failed" line it logged — legacy, for the page tests written
 *                                 before this contract. Every one of them already prints those counts as its last line.
 *
 * Whatever a test reports, a page error, a thrown exception, or a run that executed no checks at all is a failure. A
 * green run therefore has to say how many checks it ran and that none of them failed.
 *
 * Exit codes used by tests/serve.js:
 *   0  every check passed.
 *   1  a check failed, the test threw, or the page itself threw.
 *   2  the runner could not start a browser — infrastructure, not a verdict on the game.
 */
'use strict';

const EXIT = { ok: 0, failed: 1, infra: 2 };
const COUNTS = /^(\d+) passed, (\d+) failed$/;

/** The last counts a test logged, or null. Only its own final summary line counts; nothing else is parsed. */
function countsFromLog(lines) {
  if (!Array.isArray(lines)) return null;
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = COUNTS.exec(String(lines[i] == null ? '' : lines[i]).trim());
    if (m) return { passed: +m[1], failed: +m[2], source: 'logged counts' };
  }
  return null;
}

/** The counts a test returned, or null. The explicit contract. */
function countsFromResult(result) {
  if (result && typeof result === 'object' && Number.isFinite(result.failed)) {
    return { passed: Number.isFinite(result.passed) ? result.passed : 0, failed: result.failed, source: 'returned counts' };
  }
  if (typeof result === 'number' && Number.isFinite(result)) return { passed: 0, failed: result, source: 'returned failure count' };
  return null;
}

/** The decision. Never returns ok:true without counts that ran at least one check and failed none. */
function verdict(input) {
  const o = input || {};
  const counts = countsFromResult(o.result) || countsFromLog(o.lines);
  const pageErrors = Array.isArray(o.pageErrors) ? o.pageErrors.filter(Boolean) : [];
  const passed = counts ? counts.passed : 0, failed = counts ? counts.failed : 0;
  const source = counts ? counts.source : 'none';
  const no = (reason) => ({ code: EXIT.failed, ok: false, reason, passed, failed, source });
  if (o.error) return no('the test threw: ' + (o.error.message || o.error));
  if (pageErrors.length) return no('the page reported ' + pageErrors.length + ' error(s): ' + pageErrors[0]);
  if (!counts) return no('the test reported no counts, so nothing can be called passed');
  if (!(passed + failed > 0)) return no('no checks ran');
  if (failed > 0) return no(failed + ' check(s) failed');
  return { code: EXIT.ok, ok: true, reason: 'every check passed', passed, failed, source };
}

module.exports = { EXIT, COUNTS, countsFromLog, countsFromResult, verdict };
