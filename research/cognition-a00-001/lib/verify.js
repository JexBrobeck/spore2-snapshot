/* A00 — read-side evidence verification.
 *
 * Verification only reads. It never repairs, rewrites or regenerates a packet. A packet verifies
 * only when its declared inventory and the directory agree exactly, every declared hash matches,
 * and the persisted manifest binds each log hash and each gate identity to the files present.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { fail } = require('./registry');

const CHECKSUM = 'PUBLISHED.sha256';
const LINE = /^([0-9a-f]{64}) {2}([^\\/]+)$/;

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

/** The same text with CRLF folded to LF. Raw bytes and canonical text are separate identities. */
function canonicalSha256(buf) {
  return sha256(Buffer.from(buf.toString('utf8').replace(/\r\n/g, '\n'), 'utf8'));
}

/** A declared hash matches the bytes either exactly or, for text, after line-ending folding. */
function matches(buf, want) {
  if (sha256(buf) === want) return 'raw';
  if (canonicalSha256(buf) === want) return 'canonical';
  return null;
}

function readInventory(dir) {
  const file = path.join(dir, CHECKSUM);
  if (!fs.existsSync(file)) fail('COG-A00-PIN', 'missing ' + CHECKSUM + ' in ' + dir);
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(l => l.length > 0);
  const entries = new Map();
  const duplicates = [];
  const malformed = [];
  for (const line of lines) {
    const m = LINE.exec(line);
    if (!m) { malformed.push(line); continue; }
    if (entries.has(m[2])) duplicates.push(m[2]);
    entries.set(m[2], m[1]);
  }
  return { file, lines: lines.length, entries, duplicates, malformed };
}

/** Compare a declared inventory with the directory and with the persisted manifest. */
function verifyDirectory(dir) {
  const out = {
    dir,
    ok: false,
    declared: 0,
    actual: 0,
    changed: [],
    lineEndingsNormalised: [],
    missing: [],
    unexpected: [],
    duplicates: [],
    malformed: [],
    manifestProblems: [],
    reasons: []
  };
  const add = reason => { out.reasons.push(reason); return out; };
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    add('not a directory: ' + dir);
    return out;
  }
  let inv;
  try {
    inv = readInventory(dir);
  } catch (e) {
    add(e.message);
    return out;
  }
  out.declared = inv.entries.size;
  out.duplicates = inv.duplicates.slice();
  out.malformed = inv.malformed.slice();
  if (inv.duplicates.length) add('duplicate inventory entries: ' + inv.duplicates.join(', '));
  if (inv.malformed.length) add('malformed inventory lines: ' + inv.malformed.length);

  const actual = new Map();
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === CHECKSUM) continue;
    if (entry.isDirectory()) { out.unexpected.push(entry.name + '/'); continue; }
    actual.set(entry.name, sha256(fs.readFileSync(path.join(dir, entry.name))));
  }
  out.actual = actual.size;
  for (const [name, want] of inv.entries) {
    if (!actual.has(name)) { out.missing.push(name); continue; }
    const how = matches(fs.readFileSync(path.join(dir, name)), want);
    if (!how) out.changed.push(name);
    else if (how === 'canonical') out.lineEndingsNormalised.push(name);
  }
  for (const name of actual.keys()) if (!inv.entries.has(name)) out.unexpected.push(name);
  if (out.missing.length) add('missing files: ' + out.missing.join(', '));
  if (out.changed.length) add('changed files: ' + out.changed.join(', '));
  if (out.unexpected.length) add('unexpected files: ' + out.unexpected.join(', '));

  const manifestPath = path.join(dir, 'manifest.json');
  if (!actual.has('manifest.json')) {
    out.manifestProblems.push('manifest.json is not part of the packet');
  } else {
    let manifest = null;
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    } catch (e) {
      out.manifestProblems.push('manifest.json is unreadable: ' + e.message);
    }
    if (manifest) {
      if (!Array.isArray(manifest.steps) || manifest.steps.length === 0) {
        out.manifestProblems.push('the manifest records no steps');
      } else {
        const gateFiles = [...actual.keys()].filter(n => /^a00-\d+\.json$/.test(n)).sort();
        if (manifest.gates !== gateFiles.length) out.manifestProblems.push('manifest gates ' + String(manifest.gates) + ' vs ' + gateFiles.length + ' gate records');
        let subcases = 0;
        for (const step of manifest.steps) {
          if (!step || typeof step !== 'object') { out.manifestProblems.push('a step record is missing'); continue; }
          for (const key of ['stdout', 'stderr']) {
            const name = step[key];
            if (typeof name !== 'string') { out.manifestProblems.push(step.id + ': no ' + key + ' name'); continue; }
            if (!actual.has(name)) { out.manifestProblems.push(step.id + ': ' + name + ' is not in the packet'); continue; }
            const want = step[key + 'Sha256'];
            if (!matches(fs.readFileSync(path.join(dir, name)), want)) out.manifestProblems.push(step.id + ': ' + name + ' hash differs from the manifest');
          }
          const num = String(step.id || '').split('_')[0];
          const gateName = 'a00-' + num + '.json';
          if (!actual.has(gateName)) { out.manifestProblems.push(step.id + ': gate record ' + gateName + ' is missing'); continue; }
          let gate = null;
          try { gate = JSON.parse(fs.readFileSync(path.join(dir, gateName), 'utf8')); } catch (e) { out.manifestProblems.push(step.id + ': ' + gateName + ' is unreadable'); continue; }
          const declared = step.gate;
          if (!declared || declared.gate !== gate.gate) out.manifestProblems.push(step.id + ': gate identity differs from ' + gateName);
          if (!declared || declared.status !== gate.status) out.manifestProblems.push(step.id + ': gate status differs from ' + gateName);
          if (!declared || declared.subcases !== gate.subcases) out.manifestProblems.push(step.id + ': subcase count differs from ' + gateName);
          if (!declared || declared.failures !== (Array.isArray(gate.failures) ? gate.failures.length : -1)) out.manifestProblems.push(step.id + ': failure count differs from ' + gateName);
          subcases += Number(gate.subcases) || 0;
        }
        if (manifest.subcases !== subcases) out.manifestProblems.push('manifest subcases ' + String(manifest.subcases) + ' vs ' + subcases + ' in the gate records');
        for (const name of gateFiles) {
          const num = name.slice(4, 6);
          if (!manifest.steps.some(s => String(s.id || '').split('_')[0] === num)) out.manifestProblems.push(name + ' has no manifest step');
        }
      }
    }
  }
  if (out.manifestProblems.length) add('manifest: ' + out.manifestProblems.join('; '));
  out.ok = out.reasons.length === 0;
  return out;
}

module.exports = { CHECKSUM, readInventory, verifyDirectory, sha256 };
