'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'spore-gate-record-'));
const testRoot = path.join(root, 'tests');
const results = path.join(testRoot, 'results');
const created = [];
let passed = 0;
function pass(label) { passed++; console.log('PASS ' + label); }
function put(file, text) {
  const absolute = path.join(root, file);
  if (!created.includes(absolute)) created.push(absolute);
  fs.writeFileSync(absolute, text);
}
const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
function run(expected, ...args) {
  const env = { ...process.env, W: '400', H: '850' };
  for (const key of ['Q','CPU','RAF','GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE']) delete env[key];
  const child = spawnSync(process.execPath, [path.join(testRoot, 'run.js'), ...args], { cwd: root, env, encoding: 'utf8' });
  assert.equal(child.status, expected, child.error?.message || child.stdout + child.stderr);
  return child.stdout;
}
function read(file) {
  const absolute = path.join(results, file);
  if (!created.includes(absolute)) created.push(absolute);
  return JSON.parse(fs.readFileSync(absolute, 'utf8'));
}
try {
  fs.mkdirSync(testRoot);
  put('.gitignore', '/tests/results/\n');
  for (const file of ['run.js','aggregate-gate.js','gate-record.js','changed-select.js','reference-runtime.js','REFERENCE-RUNTIME.json']) {
    put('tests/' + file, fs.readFileSync(path.join(__dirname, file)));
  }
  put('tests/t_runner_gate.js', "console.log('1 passed, 0 failed'); console.log('NUMBERS {\"shared\":2,\"new\":3}');");
  put('tests/serve.js', "console.log('1 passed, 0 failed'); console.log('NUMBERS {\"shared\":2}');");
  put('tests/v_bench.js', '// selected browser script for the runner double');
  git('init', '-q');
  git('add', '.');
  git('-c', 'user.name=Gate Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgSign=false', 'commit', '-qm', 'Pin gate control');
  const head = git('rev-parse', 'HEAD');
  assert.equal(git('status','--porcelain'), '');

  run(0, '--only','t_runner_gate','--build','1');
  const clean = read('1.json');
  assert.equal(clean.commit, head);
  assert.equal(clean.dirty, false);
  assert.deepEqual(clean.requestedSuites, clean.executedSuites);
  pass('GRR-F04 clean checkout records exact commit, gate and suite identity');

  const original = fs.readFileSync(path.join(results, '1.json'));
  const collision = run(2,'--only','t_runner_gate','--build','1');
  assert.match(collision, /result already exists/);
  assert.deepEqual(fs.readFileSync(path.join(results,'1.json')), original);
  pass('GRR-F01 duplicate record request preserves every prior artifact byte');

  put('tests/t_runner_gate.js', "console.log('1 passed, 0 failed'); console.log('NUMBERS {\"shared\":4,\"different\":5}');");
  run(0,'--only','t_runner_gate','--build','2');
  const changed = read('2.json');
  assert.equal(changed.commit, head);
  assert.equal(changed.dirty, true);
  const coverage = changed.comparison.coverage.find(row => row.file === 't_runner_gate');
  assert.deepEqual(coverage.comparedKeys, ['shared']);
  assert.deepEqual(coverage.missingCurrentKeys, ['new']);
  assert.deepEqual(coverage.missingPreviousKeys, ['different']);
  pass('GRR-F02 tracked dirty record reports missing keys in both directions');

  git('restore','--','tests/t_runner_gate.js');
  put('local.txt', 'untracked');
  run(2,'--only','t_runner_gate,t_saves_model','--build','3');
  const incomplete = read('3.json');
  assert.equal(incomplete.commit, head);
  assert.equal(incomplete.dirty, true);
  assert.equal(incomplete.green, false);
  assert.deepEqual(incomplete.requestedSuites.map(row => row.file), ['t_runner_gate','t_saves_model']);
  assert.deepEqual(incomplete.executedSuites.map(row => row.file), ['t_runner_gate']);
  assert.equal(incomplete.tests.find(row => row.file === 't_saves_model').status, 2);
  pass('GRR-F04 untracked dirtiness and absent requested test remain visible in an incomplete record');

  run(0,'--stress','--pages','--only','v_bench','--build','4');
  const variants = read('4-stress.json');
  assert.equal(variants.gate, 'model+page');
  assert.deepEqual(variants.requestedSuites, variants.executedSuites);
  assert.deepEqual(variants.executedSuites.map(row => [row.variant.W,row.variant.CPU]), [[400,'4'],[1400,'4']]);
  assert(variants.executedSuites[1].name.includes('desktop') && variants.executedSuites[1].name.includes('CPU'));
  pass('GRR-F03 desktop viewport and throttle survive together through the real result writer');
} finally {
  for (const file of created) if (fs.existsSync(file)) fs.unlinkSync(file);
  // The only directory removed recursively is the verified disposable directory we just created.
  const temp = fs.realpathSync(os.tmpdir());
  const actual = fs.realpathSync(root);
  if (path.dirname(actual) === temp && path.basename(actual).startsWith('spore-gate-record-')) fs.rmSync(actual, { recursive: true, force: true });
}
console.log(passed + ' passed, 0 failed');
