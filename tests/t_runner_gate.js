// The browser runner's verdict, tested without a browser (VISUAL-002 M1 correction).
// tests/serve.js decides the process exit code from tests/runner-gate.js; that rule used to let a logged FAIL exit 0.
// These checks pin the rule: a failure of any kind must be nonzero, and a green run must actually have run checks.
const T = require('./lib.js'), { check, done } = T;
const G = require('./runner-gate.js');

{ const r = G.verdict({ result: { passed: 18, failed: 0 }, lines: [] });
  check('Returned counts, none failed: exit 0', r.code === 0 && r.ok && r.passed === 18 && r.failed === 0, 'exit 0, 18 passed', JSON.stringify(r)); }
{ const r = G.verdict({ result: { passed: 16, failed: 2 }, lines: [] });
  check('Returned counts with failures: exit 1', r.code === 1 && r.failed === 2, 'exit 1', JSON.stringify(r)); }
{ const r = G.verdict({ lines: ['PASS a', 'PASS b', 'FAIL c — expected x, measured y', '2 passed, 1 failed'] });
  check('A logged failure is a failure even though the test finished cleanly (the old defect)', r.code === 1 && r.failed === 1, 'exit 1', JSON.stringify(r)); }
{ const r = G.verdict({ lines: ['PASS a', 'PASS b', '2 passed, 0 failed'] });
  check('A logged run with no failures: exit 0', r.code === 0 && r.passed === 2, 'exit 0', JSON.stringify(r)); }
{ const r = G.verdict({ result: { passed: 3, failed: 0 }, lines: ['3 passed, 0 failed'], pageErrors: ['TypeError: boom'] });
  check('A page error fails whatever the counts say', r.code === 1 && /page reported/.test(r.reason), 'exit 1', JSON.stringify(r)); }
{ const r = G.verdict({ error: new Error('page closed'), lines: ['5 passed, 0 failed'] });
  check('A thrown test fails', r.code === 1 && /threw/.test(r.reason), 'exit 1', JSON.stringify(r)); }
{ const r = G.verdict({ lines: ['PASS a'] });
  check('No counts at all fails: nothing can be called passed', r.code === 1, 'exit 1', JSON.stringify(r)); }
{ const r = G.verdict({ result: { passed: 0, failed: 0 } });
  check('A run of zero checks fails', r.code === 1 && /no checks ran/.test(r.reason), 'exit 1', JSON.stringify(r)); }
{ const r = G.verdict({ result: 3, lines: [] });
  check('A bare failure count is read as failures', r.code === 1 && r.failed === 3, 'exit 1', JSON.stringify(r)); }
{ const r = G.verdict({});
  check('An empty verdict fails rather than passing by default', r.code === 1, 'exit 1', JSON.stringify(r)); }
{ const r = G.verdict({ result: { passed: 4, failed: 0 }, lines: ['stale 1 passed, 9 failed'] });
  check('Returned counts win over a stale logged line', r.code === 0 && r.passed === 4, 'exit 0', JSON.stringify(r)); }
{ check('Infrastructure failures are distinguishable from assertion failures', G.EXIT.ok === 0 && G.EXIT.failed === 1 && G.EXIT.infra === 2, '0, 1, 2', JSON.stringify(G.EXIT)); }
done();
