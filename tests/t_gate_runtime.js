// GATE-RUNTIME-001 acceptance checks GR-A01…A12. Pure gate decisions use injected identities; the three
// exact-world assertions are exercised only when this process itself is the qualified reference runtime.
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const T = require('./lib.js'), { check, num, done, Runtime } = T;
const ROOT = path.resolve(__dirname, '..');
const Q = { platform: 'linux', arch: 'x64', node: '24.23.0', v8: '13.6.233.17-node.66', acorn: '8.15.0' };
const BAD = Object.assign({}, Q, { platform: 'win32' });
const child = (file, source, extraEnv) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gr-'));
  const f = path.join(dir, file); fs.writeFileSync(f, source);
  const r = spawnSync(process.execPath, [f], { cwd: ROOT, env: Object.assign({}, process.env, extraEnv || {}), encoding: 'utf8', timeout: 120e3 });
  fs.rmSync(dir, { recursive: true, force: true });
  return { status: r.status, out: (r.stdout || '') + (r.stderr || '') };
};

// GR-A02: identity alone, before the assertion, decides ENV-MISMATCH.
const badGate = Runtime.check({ identity: BAD, manifest: Object.assign({}, Runtime.REF, { required: [] }) });
check('GR-A02 unqualified identity reports ENV-MISMATCH before execution', !badGate.ok && badGate.executed === false && badGate.reasons.some(x => /platform/.test(x)), 'mismatch, executed=false', JSON.stringify(badGate.reasons));

// GR-A03: no pass credit and incomplete exit.
const rec = Runtime.record(badGate, { passed: 0, failed: 0, skipped: 1 });
check('GR-A03 ENV-MISMATCH earns no pass credit and exits 2', rec.executed.passed === 0 && rec.executed.failed === 0 && rec.skipped === 1 && Runtime.exitCode(badGate, 0) === 2, '0 passed, skipped 1, exit 2', JSON.stringify(rec));

// GR-A05/GR-F7: a missing or unpinned dependency is an environment problem, decided before analysis.
const noAcorn = Runtime.check({ identity: Object.assign({}, Q, { acorn: null }), manifest: Runtime.REF });
const wrongAcorn = Runtime.check({ identity: Object.assign({}, Q, { acorn: '8.9.0' }), manifest: Runtime.REF });
check('GR-A05/GR-F7 missing or unpinned acorn is ENV-MISMATCH, not a failed assertion', !noAcorn.ok && noAcorn.reasons.some(x => /acorn/.test(x)) && noAcorn.executed === false && !wrongAcorn.ok && wrongAcorn.reasons.some(x => /pinned/.test(x)), 'dependency reason, no execution; version pin enforced', JSON.stringify({ missing: noAcorn.reasons, unpinned: wrongAcorn.reasons }));

// GR-A06: an unrelated behavioural assertion still runs in a mixed suite with a skipped exact-world check.
const mix = child('mix.js', `
const R = require(${JSON.stringify(path.join(ROOT, 'tests/reference-runtime.js'))});
const orig = R.check; R.check = () => orig({ identity: ${JSON.stringify(BAD)}, manifest: Object.assign({}, R.REF, { required: [] }) });
const T = require(${JSON.stringify(path.join(ROOT, 'tests/lib.js'))});
T.exactWorld('gated exact world', () => T.check('exact-world', false, 'reference', 'should not run'));
T.check('behavioural assertion runs everywhere', true, 'true', 'true');
T.done();`);
check('GR-A06 behavioural assertions still run when the exact one is skipped', mix.status === 2 && /PASS behavioural assertion runs everywhere/.test(mix.out) && /SKIP gated exact world/.test(mix.out) && /1 passed, 0 failed/.test(mix.out), 'exit 2, behavioural PASS, exact SKIP', JSON.stringify({ status: mix.status, lines: mix.out.split('\n').filter(l => /^(PASS|SKIP|ENV|\\d+ passed)/.test(l)) }));

// GR-A07: zero executed checks can never be green.
const zero = child('zero.js', `const T = require(${JSON.stringify(path.join(ROOT, 'tests/lib.js'))}); T.done();`);
check('GR-A07 zero executed checks exit 1, never green', zero.status === 1 && /NO CHECKS RAN/.test(zero.out), 'exit 1', JSON.stringify({ status: zero.status, tail: zero.out.trim().split('\n').slice(-2) }));

// GR-A08: console/JSON keep identity, executed checks and skipped checks separate.
const sep = Runtime.record(Runtime.check({ identity: Q, manifest: Object.assign({}, Runtime.REF, { required: [] }) }), { passed: 4, failed: 0, skipped: 0 });
check('GR-A08 identity, executed and skipped are separate fields', sep.environment.node === '24.23.0' && sep.executed.passed === 4 && sep.skipped === 0 && sep.qualified === true, 'separate fields', JSON.stringify(sep));

// GR-A09/A10 moved to candidate qualification (GR-F6): the fixed-base containment audit is
// AI-COLLABORATION/preflight/gate-runtime-001/containment.sh, not a permanent runtime invariant. After PHONE-FIT
// and SIM-FIX-001A merge, those game files must legitimately differ from 61b09cd, so a hard-coded git pin here
// would fail for the right reasons and could lend false mutant credit.

// GR-A11/GR-F5: a genuine, identified assertion failure on a passing control earns credit; infrastructure does not.
const M = Runtime.mutantCredit, mc = {
  caught: M({ mutantStatus: 1, failLine: 'FAIL a', controlPassed: true }).credit === true,
  noControl: M({ mutantStatus: 1, failLine: 'FAIL a', controlPassed: false }).credit === false,
  noLine: M({ mutantStatus: 1, controlPassed: true }).credit === false,
  incomplete: M({ mutantStatus: 2, failLine: 'SKIP a', controlPassed: true }).credit === false,
  infra: M({ mutantStatus: 1, failLine: 'FAIL a', controlPassed: true, infra: true }).credit === false,
  exits: Runtime.caught(1) === true && Runtime.caught(2) === false && Runtime.caught(0) === false
};
check('GR-A11/GR-F5 mutant credit needs a passing control and an identified assertion, never infrastructure', Object.values(mc).every(Boolean), 'all six cases', JSON.stringify(mc));

// GR-A12: running a protected suite directly cannot bypass the gate (this host is not the reference).
const direct = child('direct.js', `require(${JSON.stringify(path.join(ROOT, 'tests/t_herds.js'))});`);
const directExpect = Runtime.check().ok ? 0 : 2;
check('GR-A12 a direct protected-suite run obeys the environment contract', direct.status === directExpect && (directExpect === 0 || /ENV-MISMATCH/.test(direct.out)), directExpect === 0 ? 'qualified: exit 0' : 'exit 2 with ENV-MISMATCH', JSON.stringify({ status: direct.status, lines: direct.out.split('\n').filter(l => /^(SKIP|ENV|\\d+ passed)/.test(l)).slice(0, 5) }));

// GR-A01/A04 require the actual qualified runtime; an injected identity is not evidence.
const actual = Runtime.check();
if (actual.ok) {
  const runs = ['t_herds', 't_knowhow', 't_towns'].map(t => child(t + '-probe.js', `require(${JSON.stringify(path.join(ROOT, 'tests', t + '.js'))});`));
  check('GR-A01 the qualified runtime executes all three exact-world assertions and they pass', runs.every(r => r.status === 0 && /exactly the reference world — expected 1738def7c7ddf5d5/.test(r.out)), '3 exact assertions PASS', JSON.stringify(runs.map(r => r.status)));
  /* GR-F2: the planted defect is a wrong expectation, so the line prints the expectation it actually compared. */
  const corrupt = child('corrupt.js', `
const T = require(${JSON.stringify(path.join(ROOT, 'tests/lib.js'))});
const PLANTED_EXPECTATION = 'not-the-reference';
T.exactWorld('deliberately corrupted expectation', () => T.check('corrupted expectation', T.Runtime.REF.reference_hash === PLANTED_EXPECTATION, PLANTED_EXPECTATION, T.Runtime.REF.reference_hash));
T.done();`);
  check('GR-A04 a corrupted expectation under the qualified runtime is FAIL exit 1, never ENV-MISMATCH', corrupt.status === 1 && /FAIL corrupted expectation — expected not-the-reference, measured 1738def7c7ddf5d5/.test(corrupt.out) && !/ENV-MISMATCH/.test(corrupt.out), 'exit 1, expected not-the-reference', JSON.stringify({ status: corrupt.status }));
} else {
  /* Report the suite as incomplete, not green: the two real-runtime checks did not execute. */
  /* GR-F8: hand over the detected identity whole. Relaxing requireAcorn here would let a missing acorn hide two
     checks that never ran, and the suite would still look green. */
  T.envGate('GR-A01/GR-A04 real qualified runtime', { identity: actual.environment });
}

// GR-F3/GR-F4: the aggregate verdict's precedence and its refusal to be green with nothing executed.
const AG = Runtime.aggregate, ag = {
  failOutranks: AG({ tests: 3, failed: 1, incomplete: 1 }).code === 1 && AG({ tests: 3, failed: 1, incomplete: 1 }).label === 'FAILED' && AG({ tests: 3, failed: 1, incomplete: 1 }).both === true,
  incompleteOnly: AG({ tests: 3, failed: 0, incomplete: 1 }).code === 2 && AG({ tests: 3, failed: 0, incomplete: 1 }).label === 'INCOMPLETE',
  emptySelection: AG({ tests: 0, failed: 0, incomplete: 0 }).code === 2 && AG({ tests: 0, failed: 0, incomplete: 0 }).empty === true,
  zeroChecks: AG({ tests: 2, failed: 0, incomplete: 0, zeroChecks: true }).code === 2,
  green: AG({ tests: 3, failed: 0, incomplete: 0 }).code === 0 && AG({ tests: 3, failed: 0, incomplete: 0 }).label === 'ALL GREEN'
};
check('GR-F3/GR-F4 failures outrank incompleteness, and an empty or zero-check run is never green', Object.values(ag).every(Boolean), 'all five cases', JSON.stringify(ag));

num('gate.identity', actual.environment);
done();
