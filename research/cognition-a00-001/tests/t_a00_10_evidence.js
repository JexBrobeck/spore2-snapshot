/* A00-10 — execution and evidence.
 * Source binding, step accounting that cannot be fooled by an exit status, a unique output path,
 * runtime claims and unchanged historical evidence.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { makeRun, finish, outPath, need, fail } = require('./lib');
const manifest = require('../lib/manifest');

const { state, group, plant } = makeRun('A00-10');

group('A00-10 source binding', sub => {
  sub('every executed source is hashed from bytes and pinned', () => {
    const recs = manifest.sourceRecords();
    need(recs.length === manifest.SOURCES.length, 'COG-A00-PIN', 'source count');
    for (const r of recs) {
      need(/^[0-9a-f]{64}$/.test(r.worktreeSha256), 'COG-A00-PIN', r.path + ' hash');
      need(r.bytes > 0, 'COG-A00-PIN', r.path + ' bytes');
      need(r.pinnedObjectId === null || /^[0-9a-f]{40}$/.test(r.pinnedObjectId), 'COG-A00-PIN', r.path + ' object id');
    }
  });
  sub('a present file hash equals its own bytes', () => {
    const p = path.join(manifest.ROOT, 'sim.js');
    need(manifest.sha256File(p) === manifest.sha256(fs.readFileSync(p)), 'COG-A00-PIN', 'sim.js hash mismatch');
  });
  sub('the run kind is commit or prepublication, never a false commit claim', () => {
    const g = manifest.gitInfo();
    need(g.runKind === 'commit' || g.runKind === 'prepublication', 'COG-A00-PIN', g.runKind);
    need(/^[0-9a-f]{40}$/.test(g.commit), 'COG-A00-PIN', 'commit id');
    if (g.runKind === 'prepublication') need(g.dirtyLines >= 0, 'COG-A00-PIN', 'dirty diff not recorded');
  });
  sub('the received vector artifact is present and unchanged', () => {
    const p = path.join(manifest.ROOT, 'research', 'cognition-a00-001', 'fixtures', 'rng-test-vectors.json');
    need(fs.existsSync(p), 'COG-A00-PIN', 'vector file missing');
    need(manifest.sha256File(p) === '1aa979afcea44a10c507b72ee06966c47f91bcaa60a492050ef2d8a10edc761c', 'COG-A00-PIN', 'vector file changed');
  });
});

group('A00-10 step accounting', sub => {
  sub('a step with a nonzero exit is rejected', () => {
    try { manifest.checkStep({ id: 'x', exitCode: 7, signal: null }); } catch (e) { need(e.code === 'COG-A00-EXIT', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-EXIT', 'a failed step was accepted');
  });
  sub('a green exit with logged mismatches is rejected', () => {
    try { manifest.checkStep({ id: 'x', exitCode: 0, signal: null, mismatches: [{ case: 1 }] }); } catch (e) { need(e.code === 'COG-A00-EXIT', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-EXIT', 'a false-green step was accepted');
  });
  sub('a false assertion fails the ledger even when the process exits 0', () => {
    try { manifest.assertAssertions([{ id: 'a', pass: true }, { id: 'b', pass: false }]); } catch (e) { need(e.code === 'COG-A00-EXIT', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-EXIT', 'a false assertion was accepted');
  });
});

group('A00-10 unique output', sub => {
  sub('two runs get distinct temporary directories', () => {
    const a = fs.mkdtempSync(path.join(os.tmpdir(), 'a00-'));
    const b = fs.mkdtempSync(path.join(os.tmpdir(), 'a00-'));
    need(a !== b, 'COG-A00-EXIT', 'output directories are equal');
    fs.rmSync(a, { recursive: true, force: true });
    fs.rmSync(b, { recursive: true, force: true });
  });
});

group('A00-10 runtime claim', sub => {
  sub('the Windows cross-check is not called the qualified runtime', () => {
    manifest.claimRuntime('windows-cross-check');
    try { manifest.claimRuntime('linux-x64'); } catch (e) { need(e.code === 'COG-A00-RUNTIME', 'COG-A00-CODE', String(e.code)); return; }
    if (process.platform !== 'linux') fail('COG-A00-RUNTIME', 'a Linux claim was accepted on ' + process.platform);
  });
});

plant('A00-10 plants', 'false-green runner', 'COG-A00-EXIT', () => {
  manifest.checkStep({ id: 'false-green', exitCode: 0, signal: null, mismatches: [1, 2, 3] });
});

plant('A00-10 plants', 'lost artifact', 'COG-A00-PIN', () => {
  manifest.sha256File(path.join(manifest.ROOT, 'research', 'cognition-a00-001', 'no-such-file.js'));
});

plant('A00-10 plants', 'unqualified substitution', 'COG-A00-RUNTIME', () => {
  manifest.claimRuntime('linux-x64', { platform: 'win32', node: process.version });
});

finish(state, outPath('a00-10.json'));
