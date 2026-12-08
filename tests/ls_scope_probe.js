// LS-SCOPE-PROBE — DIR-D273 item 3: settle the bun question with evidence, not a guess.
//
// It prints, for whichever runtime runs it, the lines of the shared oracle's SNAP source that name the version, and then
// it compiles and runs that exact source text in a vm context with no module scope — the way a page receives it.
//
//   node tests/ls_scope_probe.js [path/to/ls-authority.js]
//   bun  tests/ls_scope_probe.js [path/to/ls-authority.js]
//
// With no argument it reads the oracle in this tree. Point it at an extracted copy to examine another pin
// (`git show <sha>:AI-COLLABORATION/preflight/layout-shell-001/ls-authority.js > /tmp/old.js`).
const vm = require('vm');
const path = require('path');
const S = require('./ls_authority_scope.js');

const target = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(__dirname, '..', 'AI-COLLABORATION', 'preflight', 'layout-shell-001', 'ls-authority.js');

(async () => {
  const A = require(target);
  const src = A.SNAP.toString();
  console.log('runtime: ' + (typeof Bun !== 'undefined' ? 'bun ' + Bun.version : 'node ' + process.versions.node));
  console.log('oracle: ' + path.relative(process.cwd(), target).replace(/\\/g, '/'));
  console.log('module VERSION: ' + A.VERSION);
  console.log('SNAP source lines that name the version:');
  src.split('\n').forEach((l, i) => { if (/version/i.test(l)) console.log('  ' + (i + 1) + ': ' + l.trim()); });
  const folds = (() => { const FOLDED = 'fold-probe-7'; const f = () => FOLDED; return !/\bFOLDED\b/.test(f.toString()); })();
  console.log('this runtime folds a module const into fn.toString(): ' + folds);
  const r = await S.exercise(vm.createContext(S.fakePage()), src, async f => {
    const o = await f({});
    return o && o.ok === true && o.version === A.VERSION;
  });
  console.log('run in a page context with no module scope: '
    + (r.ok ? 'ok (version ' + A.VERSION + ' read inside the page)' : r.name + ': ' + r.message));
})();
