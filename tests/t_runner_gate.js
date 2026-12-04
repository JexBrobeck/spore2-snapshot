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
{
  const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
  const Record = require('./gate-record.js');
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-record-'));
  const files = [];
  function write(name, value) {
    const file = path.join(folder, name);
    fs.writeFileSync(file, JSON.stringify(value));
    files.push(file);
  }
  try {
    const current = [{kind:'model', name:'a', numbers:{value:15, currentOnly:5}},
      {kind:'page', name:'b (desktop)', numbers:{size:1}}];
    write('9-full.json', {tier:'full', pages:true, tests:current});
    write('8.json', {tier:'quick', pages:true, tests:[{kind:'model', name:'a', numbers:{value:10, priorOnly:2}},{kind:'model', name:'old', numbers:{legacy:7}}]});
    const match = Record.compareResults(folder, 10, 'quick', 'model+page', current);
    check('Comparison matches tier and gate and reports actual key coverage',
      match.file === '8.json' && match.compared === 1 && match.commit === null &&
      match.coverage[0].missingPreviousKeys[0] === 'currentOnly' && !match.coverage[1].previousSuiteFound &&
      match.coverage[0].missingCurrentKeys[0] === 'priorOnly' && match.coverage.some(row => row.file === 'old' && !row.currentSuiteFound && row.missingCurrentKeys[0] === 'legacy') &&
      match.moved.length === 1, '1 comparable, 1 change', JSON.stringify(match));
    const noOverlap = Record.compareResults(folder, 10, 'quick', 'model+page', current.slice(1));
    check('A previous result with zero matching measurements is explicitly no-overlap',
      noOverlap.status === 'no-overlap' && noOverlap.compared === 0, 'no-overlap', JSON.stringify(noOverlap));
    const desktop = {kind:'page', name:'same label', file:'bench', variant:{W:1400,H:850,CPU:'4'}};
    write('10.json', {tier:'quick', gate:'model+page', tests:[{...desktop,numbers:{frame:1}}]});
    const varied = Record.compareResults(folder, 11, 'quick', 'model+page',
      [{...desktop,variant:{...desktop.variant,CPU:'8'},numbers:{frame:1}}]);
    check('Comparison uses variant identity even with equal suite labels',
      varied.compared === 0 && varied.coverage.length === 2 && varied.coverage[0].missingPreviousKeys[0] === 'frame' &&
      varied.coverage[1].missingCurrentKeys[0] === 'frame', 'two unmatched variants', JSON.stringify(varied));
    const wrongGate = Record.compareResults(folder, 10, 'quick', 'model', current);
    check('A previous model and page record cannot serve as a model-only comparison',
      wrongGate.status === 'no-matching-record' && wrongGate.file === null, 'no-matching-record', JSON.stringify(wrongGate));
  } finally {
    for (const file of files) fs.unlinkSync(file);
    fs.rmdirSync(folder);
  }
}
done();
