/* A00 — execution identity (A00-10).
 * Source files are hashed from bytes; the run records the commit, or a tree hash plus dirty diff
 * marked prepublication; a step is never "green" from its exit status alone.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { fail } = require('./registry');

const ROOT = path.join(__dirname, '..', '..', '..');

const SOURCES = [
  'sim.js',
  'closeup.js',
  'persons.js',
  'research/cognition-001/lib/brain-b1.js',
  'research/cognition-a00-001/lib/registry.js',
  'research/cognition-a00-001/lib/layout.js',
  'research/cognition-a00-001/lib/evaluator.js',
  'research/cognition-a00-001/lib/observation.js',
  'research/cognition-a00-001/lib/persistence.js',
  'research/cognition-a00-001/lib/locus-rng.js',
  'research/cognition-a00-001/lib/oracle.js',
  'research/cognition-a00-001/lib/battery.js',
  'research/cognition-a00-001/fixtures/rng-test-vectors.json'
];

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha256File(p) {
  if (!fs.existsSync(p)) fail('COG-A00-PIN', 'missing source: ' + p);
  return sha256(fs.readFileSync(p));
}

function rel(root, p) {
  return path.relative(root, p).split(path.sep).join('/');
}

/** One record per executed source, bound to the declared commit and to its own bytes. */
function sourceRecords(root) {
  const base = root || ROOT;
  return SOURCES.map(p => {
    const abs = path.join(base, p);
    const buf = fs.readFileSync(abs);
    return { path: p, bytes: buf.length, worktreeSha256: sha256(buf), pinnedObjectId: objectId(base, p) };
  });
}

function objectId(root, p) {
  try {
    return execFileSync('git', ['hash-object', p], { cwd: root, encoding: 'utf8' }).trim();
  } catch (e) {
    return null;
  }
}

function gitInfo(root) {
  const base = root || ROOT;
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: base, encoding: 'utf8' }).trim();
  const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: base, encoding: 'utf8' }).trim();
  const status = execFileSync('git', ['status', '--porcelain'], { cwd: base, encoding: 'utf8' });
  const dirty = status.trim().length > 0;
  return {
    commit: head,
    branch,
    dirtySha256: sha256(Buffer.from(status, 'utf8')),
    runKind: dirty ? 'prepublication' : 'commit',
    dirtyLines: status.trim() ? status.trim().split('\n').length : 0
  };
}

/** A step is accepted only if the process succeeded and every assertion in it passed. */
function checkStep(step) {
  if (!step || typeof step !== 'object') fail('COG-A00-EXIT', 'no step record');
  if (step.exitCode !== 0 || step.signal) fail('COG-A00-EXIT', 'step ' + step.id + ' exit ' + step.exitCode + ' signal ' + step.signal);
  if (Array.isArray(step.mismatches) && step.mismatches.length) fail('COG-A00-EXIT', 'step ' + step.id + ' logged ' + step.mismatches.length + ' mismatches but exited 0');
  if (Array.isArray(step.assertions) && step.assertions.some(a => a.pass !== true)) fail('COG-A00-EXIT', 'step ' + step.id + ' has a false assertion');
  return true;
}

function assertAssertions(list) {
  if (!Array.isArray(list)) fail('COG-A00-EXIT', 'no assertion ledger');
  for (const a of list) if (a.pass !== true) fail('COG-A00-EXIT', 'assertion failed: ' + a.id);
  return true;
}

/** A runtime claim must match the runtime that actually ran. */
function claimRuntime(claimed, actual) {
  const a = actual || { platform: process.platform, node: process.version };
  if (claimed === 'linux-x64' && a.platform !== 'linux') fail('COG-A00-RUNTIME', 'claimed ' + claimed + ' on ' + a.platform);
  if (claimed === 'windows-cross-check' && a.platform !== 'win32') fail('COG-A00-RUNTIME', 'claimed ' + claimed + ' on ' + a.platform);
  return true;
}

function evidenceHashes(dir) {
  const out = {};
  if (!fs.existsSync(dir)) return out;
  const walk = d => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else out[rel(dir, p)] = sha256(fs.readFileSync(p));
    }
  };
  walk(dir);
  return out;
}

module.exports = { ROOT, SOURCES, sha256, sha256File, sourceRecords, gitInfo, checkStep, assertAssertions, claimRuntime, evidenceHashes };
