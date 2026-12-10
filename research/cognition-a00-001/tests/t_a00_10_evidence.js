/* A00-10 — execution and evidence.
 * The real runner must refuse a false-green step, and that refusal is exercised by spawning it.
 * Sources carry raw-byte, canonical-text and pinned-object identities, captured before execution
 * and verified after. A disposable copy without .git executes the same bytes. A publication
 * directory must be new or empty, and its inventory excludes the checksum file itself.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { makeRun, finish, outPath, need, fail } = require('./lib');
const manifest = require('../lib/manifest');
const provenance = require('../lib/provenance');

const { state, group, plant } = makeRun('A00-10');
const RUNNER = path.join(__dirname, 'run-a00.js');

function run(args) {
  return spawnSync(process.execPath, [RUNNER, ...args], { cwd: manifest.ROOT, encoding: 'utf8' });
}

group('A00-10 source identity', sub => {
  sub('the received vector artifact is present and unchanged', () => {
    const p = path.join(manifest.ROOT, 'research', 'cognition-a00-001', 'fixtures', 'rng-test-vectors.json');
    need(fs.existsSync(p), 'COG-A00-PIN', 'vector file missing');
    need(manifest.sha256File(p) === '1aa979afcea44a10c507b72ee06966c47f91bcaa60a492050ef2d8a10edc761c', 'COG-A00-PIN', 'vector file changed');
  });
  sub('raw bytes, canonical text and pinned blob are recorded separately', () => {
    const rec = provenance.sourceIdentity(manifest.ROOT, 'sim.js');
    need(/^[0-9a-f]{64}$/.test(rec.rawSha256), 'COG-A00-PIN', 'raw hash');
    need(/^[0-9a-f]{64}$/.test(rec.canonicalTextSha256), 'COG-A00-PIN', 'canonical hash');
    need(/^[0-9a-f]{40}$/.test(String(rec.pinnedObjectId)), 'COG-A00-PIN', 'pinned blob id ' + rec.pinnedObjectId);
    need(/^[0-9a-f]{40}$/.test(String(rec.worktreeObjectId)), 'COG-A00-PIN', 'worktree blob id');
    if (rec.crlf) {
      need(rec.rawSha256 !== rec.canonicalTextSha256, 'COG-A00-PIN', 'a CRLF file must not report one digest for both transformations');
    }
    need(rec.crlf === /\r\n/.test(fs.readFileSync(path.join(manifest.ROOT, 'sim.js'), 'utf8')), 'COG-A00-PIN', 'line-ending flag');
  });
  sub('an executed wrapper has its own identity', () => {
    const w = provenance.wrapperIdentity(function sample(a, b) { return a + b; });
    need(w.bytes > 0 && /^[0-9a-f]{64}$/.test(w.textSha256), 'COG-A00-PIN', 'wrapper identity');
  });
  sub('a source capture verifies unchanged after a no-op window', () => {
    const files = ['research/cognition-a00-001/lib/evaluator.js'];
    const before = provenance.capture(manifest.ROOT, files);
    need(provenance.verify(manifest.ROOT, before).length === 0, 'COG-A00-PIN', 'a source changed without an edit');
  });
  sub('a disposable copy without .git holds the same bytes and still evaluates', () => {
    const files = ['research/cognition-a00-001/lib/evaluator.js', 'research/cognition-a00-001/lib/registry.js', 'research/cognition-a00-001/lib/layout.js'];
    const dir = provenance.disposableCopy(manifest.ROOT, files);
    need(!fs.existsSync(path.join(dir, '.git')), 'COG-A00-PIN', 'the execution copy has a repository');
    const before = provenance.capture(manifest.ROOT, files);
    const copyEval = require(path.join(dir, 'research', 'cognition-a00-001', 'lib', 'evaluator.js'));
    const realEval = require('../lib/evaluator');
    const p = new Float64Array(138);
    const v = new Float64Array(14);
    p[136] = 0.25;
    const a = copyEval.evaluate('B0-8', p, null, v, { A: 3, integrity: new Float64Array(8).fill(1) });
    const b = realEval.evaluate('B0-8', p, null, v, { A: 3, integrity: new Float64Array(8).fill(1) });
    need(Object.is(a.outputs[0], b.outputs[0]) && Object.is(a.outputs[1], b.outputs[1]), 'COG-A00-NUM', 'the copied evaluator differs');
    need(provenance.verify(manifest.ROOT, before).length === 0, 'COG-A00-PIN', 'the copy changed the original');
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

group('A00-10 runner acceptance', sub => {
  sub('the real runner refuses a step that exits 0 with a failed gate record', () => {
    const r = run(['--fault-test']);
    need(r.status === 0, 'COG-A00-EXIT', 'fault-test exited ' + r.status + ': ' + (r.stderr || ''));
    const out = JSON.parse(r.stdout.trim().split('\n').pop());
    need(out.faultAccepted === false, 'COG-A00-EXIT', 'the runner accepted a false-green step');
    need(out.reasons.length > 0 && /FAIL/.test(out.reasons[0]), 'COG-A00-EXIT', 'no reason recorded: ' + out.reasons.join('|'));
  });
  sub('a failing gate record is refused by the shared predicate', () => {
    const v = manifest.assessSteps([{ id: 'x', exitCode: 0, signal: null, gate: { gate: 'A00-X', status: 'PASS', subcases: 0, failures: [] } }]);
    need(v.accepted === false, 'COG-A00-EXIT', 'a gate with no subcases was accepted');
  });
  sub('a gate record with a failing group is refused', () => {
    const v = manifest.assessSteps([{ id: 'x', exitCode: 0, signal: null, gate: { gate: 'A00-X', status: 'PASS', subcases: 1, failures: [], groups: [{ name: 'g', status: 'FAIL', subcases: 1, failures: [] }] } }]);
    need(v.accepted === false, 'COG-A00-EXIT', 'a failed group was accepted');
  });
  sub('a green step is accepted', () => {
    const v = manifest.assessSteps([{ id: 'x', exitCode: 0, signal: null, gate: { gate: 'A00-X', status: 'PASS', subcases: 1, failures: [], groups: [{ name: 'g', status: 'PASS', subcases: 1, failures: [] }] } }]);
    need(v.accepted === true, 'COG-A00-EXIT', 'a green step was refused: ' + v.reasons.join('|'));
  });
});

group('A00-10 unique output', sub => {
  sub('a non-empty publication directory is refused by the runner', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a00-pub-'));
    fs.writeFileSync(path.join(dir, 'existing.txt'), 'keep\n');
    const r = run(['--publish-check', dir]);
    need(r.status === 1, 'COG-A00-EXIT', 'the runner would overwrite: ' + r.stdout);
    need(fs.readFileSync(path.join(dir, 'existing.txt'), 'utf8') === 'keep\n', 'COG-A00-EXIT', 'the existing file changed');
    fs.rmSync(dir, { recursive: true, force: true });
  });
  sub('an absent publication directory is accepted', () => {
    const dir = path.join(os.tmpdir(), 'a00-pub-' + Date.now() + '-' + Math.random().toString(16).slice(2));
    const r = run(['--publish-check', dir]);
    need(r.status === 0, 'COG-A00-EXIT', 'a new directory was refused: ' + r.stdout);
    need(!fs.existsSync(dir), 'COG-A00-EXIT', 'the check created the directory');
  });
  sub('the inventory excludes its own checksum file', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a00-inv-'));
    fs.writeFileSync(path.join(dir, 'a.json'), '{}\n');
    fs.writeFileSync(path.join(dir, 'PUBLISHED.sha256'), 'self\n');
    const inv = manifest.inventory(dir);
    need(Object.keys(inv).length === 1 && inv['a.json'], 'COG-A00-EXIT', 'inventory ' + Object.keys(inv).join(','));
    need(inv['PUBLISHED.sha256'] === undefined, 'COG-A00-EXIT', 'the checksum file hashed itself');
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

group('A00-10 runtime claim', sub => {
  sub('the Windows cross-check is not called the qualified runtime', () => {
    if (process.platform === 'win32') manifest.claimRuntime('windows-cross-check');
    const id = manifest.runtimeIdentity();
    need(id.platform === process.platform && id.node === process.version, 'COG-A00-RUNTIME', 'identity does not describe this process');
    if (process.platform !== 'linux') {
      let refused = false;
      try { manifest.claimRuntime('linux-x64'); } catch (e) { refused = e.code === 'COG-A00-RUNTIME'; }
      need(refused, 'COG-A00-RUNTIME', 'a Linux claim was accepted on ' + process.platform);
    }
  });
  sub('a complete Linux identity is still refused without the exact Node and Acorn', () => {
    const fake = { platform: 'linux', arch: 'x64', node: 'v22.13.0', glibc: '2.35', acorn: '8.19.0' };
    let refused = false;
    try { manifest.qualifiedIdentity(fake); } catch (e) { refused = e.code === 'COG-A00-RUNTIME' && /24\.23\.0/.test(e.message); }
    need(refused, 'COG-A00-RUNTIME', 'a wrong Node version was accepted as qualified');
  });
  sub('a complete qualified identity is accepted', () => {
    const ok = { platform: 'linux', arch: 'x64', node: 'v24.23.0', glibc: '2.39', acorn: '8.19.0' };
    need(manifest.qualifiedIdentity(ok).qualified === true, 'COG-A00-RUNTIME', 'a complete identity was refused');
  });
});

plant('A00-10 plants', 'false-green runner', 'COG-A00-EXIT', () => {
  manifest.checkStep({ id: 'false-green', exitCode: 0, signal: null, mismatches: [1, 2, 3] });
});

plant('A00-10 plants', 'lost artifact', 'COG-A00-PIN', () => {
  manifest.sha256File(path.join(manifest.ROOT, 'research', 'cognition-a00-001', 'no-such-file.js'));
});

plant('A00-10 plants', 'unqualified substitution', 'COG-A00-RUNTIME', () => {
  manifest.qualifiedIdentity({ platform: 'win32', arch: 'x64', node: process.version, glibc: null, acorn: null });
});

finish(state, outPath('a00-10.json'));
