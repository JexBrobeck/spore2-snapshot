'use strict';
const { EXIT } = require('./reference-runtime.js');

function childResult(child, out, counts, pageError) {
  if (child.error || child.signal) return EXIT.incomplete;
  if (child.status === EXIT.fail && (counts?.failed > 0 || pageError)) return EXIT.fail;
  if (child.status === EXIT.pass && counts?.passed > 0 && counts.failed === 0 && !pageError && !/^ENV-MISMATCH |^SKIP /m.test(out)) return EXIT.pass;
  return EXIT.incomplete;
}

function aggregate(rows) {
  const failed = rows.some(row => row.status === EXIT.fail);
  const checks = rows.some(row => row.kind !== 'plant' && (row.passed > 0 || row.failed > 0));
  const incomplete = !checks || rows.some(row => row.status === EXIT.incomplete || row.skipped > 0 || row.envMismatch);
  return {
    failed, incomplete,
    label: failed ? (incomplete ? 'FAILED / INCOMPLETE' : 'FAILED') : incomplete ? 'INCOMPLETE' : 'ALL GREEN',
    status: failed ? EXIT.fail : incomplete ? EXIT.incomplete : EXIT.pass
  };
}

function mutationCaught(control, mutant, assertion) {
  if (control.status !== EXIT.pass || control.skipped || control.envMismatch
    || mutant.status !== EXIT.fail || mutant.skipped || mutant.envMismatch) return false;
  const names = (lines, verdict) => lines.filter(line => line.startsWith(verdict + ' '))
    .map(line => line.slice(verdict.length + 1).split(' — expected ')[0]);
  const passed = new Set(names(control.lines, 'PASS'));
  const failed = names(mutant.lines, 'FAIL');
  return failed.length === mutant.failed && failed.some(name => assertion.test(name) && passed.has(name));
}

module.exports = { childResult, aggregate, mutationCaught };
