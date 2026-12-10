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
const { makeRun, finish, outPath, need, fail, metric } = require('./lib');
const manifest = require('../lib/manifest');
const provenance = require('../lib/provenance');
const verify = require('../lib/verify');

const { state, group, plant } = makeRun('A00-10');
state.defects = [];
const RUNNER = path.join(__dirname, 'run-a00.js');
/* The clean checkout that supplied the executed bytes; the execution copy has no .git. */
const SOURCE_ROOT = process.env.A00_SOURCE_ROOT || manifest.ROOT;

function run(args) {
  return spawnSync(process.execPath, [RUNNER, ...args], { cwd: manifest.ROOT, encoding: 'utf8' });
}

group('A00-10 source identity', sub => {
  sub('the received vector artifact is present and unchanged', () => {
    const p = path.join(SOURCE_ROOT, 'research', 'cognition-a00-001', 'fixtures', 'rng-test-vectors.json');
    need(fs.existsSync(p), 'COG-A00-PIN', 'vector file missing');
    need(manifest.sha256File(p) === '1aa979afcea44a10c507b72ee06966c47f91bcaa60a492050ef2d8a10edc761c', 'COG-A00-PIN', 'vector file changed');
  });
  sub('raw bytes, canonical text and pinned blob are recorded separately', () => {
    const rec = provenance.sourceIdentity(SOURCE_ROOT, 'sim.js');
    need(/^[0-9a-f]{64}$/.test(rec.rawSha256), 'COG-A00-PIN', 'raw hash');
    need(/^[0-9a-f]{64}$/.test(rec.canonicalTextSha256), 'COG-A00-PIN', 'canonical hash');
    need(/^[0-9a-f]{40}$/.test(String(rec.pinnedObjectId)), 'COG-A00-PIN', 'pinned blob id ' + rec.pinnedObjectId);
    need(/^[0-9a-f]{40}$/.test(String(rec.worktreeObjectId)), 'COG-A00-PIN', 'worktree blob id');
    if (rec.crlf) {
      need(rec.rawSha256 !== rec.canonicalTextSha256, 'COG-A00-PIN', 'a CRLF file must not report one digest for both transformations');
    }
    need(rec.crlf === /\r\n/.test(fs.readFileSync(path.join(SOURCE_ROOT, 'sim.js'), 'utf8')), 'COG-A00-PIN', 'line-ending flag');
  });
  sub('an executed wrapper has its own identity', () => {
    const w = provenance.wrapperIdentity(function sample(a, b) { return a + b; });
    need(w.bytes > 0 && /^[0-9a-f]{64}$/.test(w.textSha256), 'COG-A00-PIN', 'wrapper identity');
  });
  sub('a source capture verifies unchanged after a no-op window', () => {
    const files = ['research/cognition-a00-001/lib/evaluator.js'];
    const before = provenance.capture(SOURCE_ROOT, files);
    need(provenance.verify(SOURCE_ROOT, before).length === 0, 'COG-A00-PIN', 'a source changed without an edit');
  });
  sub('a disposable copy without .git holds the same bytes and still evaluates', () => {
    const files = ['research/cognition-a00-001/lib/evaluator.js', 'research/cognition-a00-001/lib/registry.js', 'research/cognition-a00-001/lib/layout.js'];
    const dir = provenance.disposableCopy(SOURCE_ROOT, files);
    need(!fs.existsSync(path.join(dir, '.git')), 'COG-A00-PIN', 'the execution copy has a repository');
    const before = provenance.capture(SOURCE_ROOT, files);
    const copyEval = require(path.join(dir, 'research', 'cognition-a00-001', 'lib', 'evaluator.js'));
    const realEval = require('../lib/evaluator');
    const p = new Float64Array(138);
    const v = new Float64Array(14);
    p[136] = 0.25;
    const a = copyEval.evaluate('B0-8', p, null, v, { A: 3, integrity: new Float64Array(8).fill(1) });
    const b = realEval.evaluate('B0-8', p, null, v, { A: 3, integrity: new Float64Array(8).fill(1) });
    need(Object.is(a.outputs[0], b.outputs[0]) && Object.is(a.outputs[1], b.outputs[1]), 'COG-A00-NUM', 'the copied evaluator differs');
    need(provenance.verify(SOURCE_ROOT, before).length === 0, 'COG-A00-PIN', 'the copy changed the original');
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

group('A00-10 disposable execution', sub => {
  sub('every gate ran in a disposable copy of the committed bytes without .git', () => {
    need(process.env.A00_EXECUTION_COPY === '1', 'COG-A00-PIN', 'the suite is not running in an execution copy');
    need(!fs.existsSync(path.join(manifest.ROOT, '.git')), 'COG-A00-PIN', 'the execution copy holds a repository');
    need(Array.isArray(manifest.SOURCES) && manifest.SOURCES.length >= 30, 'COG-A00-PIN', 'source inventory ' + (manifest.SOURCES && manifest.SOURCES.length));
    need(new Set(manifest.SOURCES).size === manifest.SOURCES.length, 'COG-A00-PIN', 'the source inventory repeats a path');
    const canonical = buf => manifest.sha256(Buffer.from(buf.toString('utf8').replace(/\r\n/g, '\n'), 'utf8'));
    let differ = 0;
    for (const rel of manifest.SOURCES) {
      const here = fs.readFileSync(path.join(manifest.ROOT, rel));
      const clean = fs.readFileSync(path.join(SOURCE_ROOT, rel));
      if (canonical(here) !== canonical(clean)) differ++;
    }
    need(differ === 0, 'COG-A00-PIN', differ + ' executed sources differ from the clean checkout');
    metric(state, 'executionCopySources', manifest.SOURCES.length);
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

group('A00-10 real runner regression', sub => {
  sub('a real child that exits 0 with a failing gate record is recorded and refused', () => {
    const r = run(['--regress-false-green']);
    need(r.status === 0, 'COG-A00-EXIT', 'the regression exited ' + r.status + ': ' + String(r.stderr || '').slice(0, 400));
    const out = JSON.parse(r.stdout.trim().split('\n').pop());
    need(out.basis === 'real child process', 'COG-A00-EXIT', 'the regression did not use a real child: ' + out.basis);
    need(out.childExit === 0 && out.signal === null, 'COG-A00-EXIT', 'child status ' + out.childExit + ' signal ' + out.signal);
    need(out.gateIdentity === 'A00-FALSE-GREEN', 'COG-A00-EXIT', 'gate identity ' + out.gateIdentity);
    need(out.gateStatus === 'FAIL', 'COG-A00-EXIT', 'gate status ' + out.gateStatus);
    need(Array.isArray(out.assertionInventory) && out.assertionInventory.length > 0, 'COG-A00-EXIT', 'no assertion inventory');
    need(out.accepted === false && out.rejected === true, 'COG-A00-EXIT', 'the runner accepted an exit-zero failing record');
    need(out.reasons.length > 0, 'COG-A00-EXIT', 'no reason was recorded');
    metric(state, 'runnerFaults', 1);
  });
  sub('the regression cannot start a nested suite from inside an execution copy', () => {
    const r = spawnSync(process.execPath, [RUNNER], {
      cwd: manifest.ROOT,
      env: { ...process.env, A00_EXECUTION_COPY: '1' },
      encoding: 'utf8'
    });
    need(r.status === 1, 'COG-A00-EXIT', 'a nested suite was not refused: exit ' + r.status);
    need(/nested disposable execution/.test(String(r.stderr || '')), 'COG-A00-EXIT', 'no refusal reason: ' + String(r.stderr || '').slice(0, 200));
    metric(state, 'runnerRecursionRefusals', 1);
  });
});

group('A00-10 evidence verification', sub => {
  const sha = buf => manifest.sha256(buf);
  const writeInventory = dir => {
    const files = {};
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory() || entry.name === 'PUBLISHED.sha256') continue;
      files[entry.name] = sha(fs.readFileSync(path.join(dir, entry.name)));
    }
    fs.writeFileSync(path.join(dir, 'PUBLISHED.sha256'), Object.keys(files).sort().map(n => files[n] + '  ' + n).join('\n') + '\n');
    return files;
  };
  const packet = () => {
    const src = process.env.A00_OUT;
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a00-packet-'));
    for (const name of fs.readdirSync(src)) {
      if (/^a00-\d+\.json$/.test(name) || /^\d+_.*\.log$/.test(name)) fs.copyFileSync(path.join(src, name), path.join(dir, name));
    }
    const steps = [];
    let subcases = 0;
    for (const name of fs.readdirSync(dir).sort()) {
      const m = /^a00-(\d+)\.json$/.exec(name);
      if (!m) continue;
      const gate = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
      const logs = fs.readdirSync(dir).filter(n => n.startsWith(m[1] + '_') && /\.log$/.test(n));
      const stdout = logs.find(n => n.endsWith('.stdout.log'));
      const stderr = logs.find(n => n.endsWith('.stderr.log'));
      if (!stdout || !stderr) continue;
      steps.push({
        id: stdout.replace('.stdout.log', ''),
        stdout,
        stderr,
        stdoutSha256: sha(fs.readFileSync(path.join(dir, stdout))),
        stderrSha256: sha(fs.readFileSync(path.join(dir, stderr))),
        gate: { gate: gate.gate, status: gate.status, subcases: gate.subcases, failures: gate.failures.length }
      });
      subcases += gate.subcases;
    }
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ gates: steps.length, subcases, steps }, null, 2) + '\n');
    writeInventory(dir);
    return dir;
  };
  const copyOf = src => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a00-packet-copy-'));
    for (const name of fs.readdirSync(src)) fs.copyFileSync(path.join(src, name), path.join(dir, name));
    return dir;
  };
  const refused = (dir, field, label) => {
    const report = verify.verifyDirectory(dir);
    need(report.ok === false, 'COG-A00-EXIT', label + ' was accepted');
    need(Array.isArray(report[field]) && report[field].length > 0, 'COG-A00-EXIT', label + ' was not reported in ' + field + ': ' + report.reasons.join('; '));
    metric(state, 'evidenceProbes');
  };
  sub('the read-side command verifies an intact packet', () => {
    const dir = packet();
    const before = manifest.inventory(dir, 'PUBLISHED.sha256');
    const report = verify.verifyDirectory(dir);
    need(report.ok === true, 'COG-A00-EXIT', 'an intact packet was refused: ' + report.reasons.join('; '));
    need(report.declared === report.actual, 'COG-A00-EXIT', 'inventory ' + report.declared + ' vs directory ' + report.actual);
    need(JSON.stringify(manifest.inventory(dir, 'PUBLISHED.sha256')) === JSON.stringify(before), 'COG-A00-EXIT', 'verification changed the packet');
    metric(state, 'evidencePacketsVerified', 1);
    fs.rmSync(dir, { recursive: true, force: true });
  });
  sub('changed, missing, extra and duplicate entries are refused without repairing the packet', () => {
    const good = packet();
    const before = manifest.inventory(good, 'PUBLISHED.sha256');
    const tampered = copyOf(good);
    fs.appendFileSync(path.join(tampered, 'a00-01.json'), ' ');
    refused(tampered, 'changed', 'a changed file');
    const lost = copyOf(good);
    const victim = fs.readdirSync(lost).find(n => /\.stderr\.log$/.test(n));
    fs.rmSync(path.join(lost, victim));
    refused(lost, 'missing', 'a missing file');
    const extra = copyOf(good);
    fs.writeFileSync(path.join(extra, 'extra.txt'), 'not declared\n');
    refused(extra, 'unexpected', 'an extra file');
    const duplicate = copyOf(good);
    const lines = fs.readFileSync(path.join(duplicate, 'PUBLISHED.sha256'), 'utf8').trim().split('\n');
    fs.appendFileSync(path.join(duplicate, 'PUBLISHED.sha256'), lines[0] + '\n');
    refused(duplicate, 'duplicates', 'a duplicate entry');
    const manifestTamper = copyOf(good);
    const m = JSON.parse(fs.readFileSync(path.join(manifestTamper, 'manifest.json'), 'utf8'));
    m.steps[0].stdoutSha256 = 'f'.repeat(64);
    fs.writeFileSync(path.join(manifestTamper, 'manifest.json'), JSON.stringify(m, null, 2) + '\n');
    writeInventory(manifestTamper);
    refused(manifestTamper, 'manifestProblems', 'a manifest that does not bind its logs');
    need(JSON.stringify(manifest.inventory(good, 'PUBLISHED.sha256')) === JSON.stringify(before), 'COG-A00-EXIT', 'verification repaired or changed the original packet');
    for (const dir of [good, tampered, lost, extra, duplicate, manifestTamper]) fs.rmSync(dir, { recursive: true, force: true });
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
  sub('glibc is resolved from a named source, not assumed', () => {
    const probed = manifest.resolveGlibc({ platform: 'linux', versions: {}, report: { getReport: () => ({ header: { glibcVersionRuntime: '2.39' } }) } });
    need(probed.value === '2.39' && /process\.report/.test(probed.source), 'COG-A00-RUNTIME', 'report fallback ' + JSON.stringify(probed));
    const absent = manifest.resolveGlibc({ platform: 'win32', versions: {}, report: { getReport: () => ({ header: {} }) } });
    need(absent.value === null && /absent/.test(absent.source), 'COG-A00-RUNTIME', 'absent glibc ' + JSON.stringify(absent));
    const id = manifest.runtimeIdentity();
    need(typeof id.glibcSource === 'string' && id.glibcSource.length > 0, 'COG-A00-RUNTIME', 'no glibc source was named');
    if (process.platform === 'linux') need(!!id.glibc, 'COG-A00-RUNTIME', 'a Linux run has no glibc identity: ' + id.glibcSource);
    const v = manifest.runtimeQualification({ platform: 'linux', arch: 'x64', node: 'v24.23.0', glibc: '2.39', acorn: '8.19.0' });
    need(v.qualified === true, 'COG-A00-RUNTIME', 'a complete identity was refused: ' + v.reasons.join('; '));
    metric(state, 'runtimeProbes', 2);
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
