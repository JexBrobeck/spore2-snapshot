'use strict';

function parse(result) {
  const out = (result.stdout || '') + (result.stderr || '');
  const summary = [...out.matchAll(/^(\d+) passed, (\d+) failed\r?$/gm)].at(-1);
  const checks = [...out.matchAll(/^(PASS|FAIL) (.+)\r?$/gm)].map(([, verdict, label]) => ({
    verdict, name: label.trimEnd().split(' — expected ')[0]
  }));
  const passed = checks.filter(check => check.verdict === 'PASS').length;
  const failed = checks.length - passed;
  const valid = !result.error && !result.signal && summary && checks.length > 0 &&
    passed === Number(summary[1]) && failed === Number(summary[2]) &&
    result.status === (failed ? 1 : 0);
  return {valid:!!valid, checks, passed, failed, exit:result.status, signal:result.signal,
    error:result.error?.message, tail:valid ? undefined : out.trim().split('\n').slice(-5)};
}

function compare(controlResult, mutatedResult) {
  const control = parse(controlResult), mutated = parse(mutatedResult);
  if (!control.valid || !mutated.valid) return {control, mutated, detected:[], issue:'non-verdict child result'};
  if (control.checks.length !== mutated.checks.length ||
      control.checks.some(({name}, index) => name !== mutated.checks[index].name)) {
    return {control, mutated, detected:[], issue:'assertion inventory differs'};
  }
  const counts = new Map();
  for (const {name} of control.checks) counts.set(name, (counts.get(name) || 0) + 1);
  const changes = control.checks.filter(({verdict}, index) =>
    verdict === 'PASS' && mutated.checks[index].verdict === 'FAIL');
  const detected = changes.filter(({name}) => counts.get(name) === 1).map(({name}) => name);
  const ambiguous = changes.filter(({name}) => counts.get(name) > 1).map(({name}) => name);
  return {control, mutated, detected, ambiguous};
}

module.exports = {compare};
