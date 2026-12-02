// Untracked diagnostic: compare two run.js logs test by test.
//   node tests/cal/compare_suite.js <before-log> <after-log> [more-after-logs...]
// Prints each test's passed/failed on both sides and any check line that appears on one side only.
const fs = require('fs');
const [beforePath, ...afterPaths] = process.argv.slice(2);
const read = p => fs.readFileSync(p, 'utf8');
const tests = text => {
  const m = new Map();
  for (const line of text.split('\n')) {
    const t = line.match(/^(ok|FAIL)\s+(model|page)\s+(\S+(?: \(desktop\)| \(CPU \u00f7\d\))?)\s+(\d+) passed\s+(\d+) failed/);
    if (t) m.set(t[3], { ok: t[1] === 'ok', passed: +t[4], failed: +t[5] });
  }
  return m;
};
const fails = text => text.split('\n').filter(l => /^\s+FAIL /.test(l)).map(l => l.trim()).sort();
const before = tests(read(beforePath));
const after = new Map();
for (const p of afterPaths) for (const [k, v] of tests(read(p))) if (!after.has(k)) after.set(k, v);
const names = [...new Set([...before.keys(), ...after.keys()])];
let moved = 0, shown = 0;
console.log('test'.padEnd(16) + 'before'.padEnd(14) + 'after');
for (const n of names) {
  const b = before.get(n), a = after.get(n);
  const bs = b ? `${b.passed}/${b.failed}` : '-', as = a ? `${a.passed}/${a.failed}` : '-';
  const same = b && a && b.passed === a.passed && b.failed === a.failed;
  if (!same) { moved++; shown++; }
  console.log(n.padEnd(16) + bs.padEnd(14) + as + (same ? '' : '   <-- differs'));
}
const bf = fails(read(beforePath)), af = fails(afterPaths.map(read).join('\n'));
const onlyA = af.filter(x => !bf.includes(x)), onlyB = bf.filter(x => !af.includes(x));
console.log(`\n${names.length} tests compared, ${moved} differ`);
console.log(`failing check lines: before ${bf.length}, after ${af.length}`);
console.log(`\nnew failures (after only, ${onlyA.length}):`);
for (const x of onlyA) console.log('  + ' + x);
console.log(`\ncleared (before only, ${onlyB.length}):`);
for (const x of onlyB) console.log('  - ' + x);
