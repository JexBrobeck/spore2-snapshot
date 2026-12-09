/* COGNITION-001 R1a — source provenance for the three production evaluator paths.
 *
 * Four different things are recorded, because they answer four different questions:
 *   raw fingerprint      SHA-256 of the function text exactly as checked out (CRLF or LF)
 *   canonical fingerprint SHA-256 of the same text with line endings normalised to LF
 *   git blob id          SHA-1 of the whole file's bytes as the working tree holds them
 *   execution fingerprint SHA-256 of the exact string handed to `new Function`
 *
 * The canonical fingerprint is the one the tests assert, because it does not depend on how Git
 * checked the file out. Raw and execution fingerprints are recorded beside it, never instead.
 *
 * The expected values were established by independent review (Abacus F-8 for brainRun) and by this
 * worktree's own extraction for the other two. If a production file changes, the assertion fails
 * loudly; it is not repaired by recomputing the constant.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { SIM_PATH } = require('./dims');

const ROOT = path.join(__dirname, '..', '..', '..');

const EXPECTED = Object.freeze({
  brainRun: '8e6a53505e25f3551b95c916eb9bc64fbcb66b2cefbb8d87fd2d793350b2ac41', /* LF canonical, Abacus F-8 */
  brainRunRawCRLF: 'd728c1ac6df743dd995dee0dc973bf9aebf66c5d9ddcfda7a8b5951f1c4ab2e9', /* the CRLF checkout, as R1 recorded it */
  think: 'f0e94cf5647735b298692af9bbf9c221e5434721961c83a8b03d74ed1a202e72',   /* LF canonical, this audit */
  forward: '44acea0d4d8812dc5b2998f3574b52e6f1a692632bab44eff13c6071fd842259' /* LF canonical, this audit */
});

function sha256(s) {
  return crypto.createHash('sha256').update(s, 'utf8').digest('hex');
}
function canonicalise(text) {
  return text.replace(/\r\n/g, '\n');
}
function gitBlobId(bytes) {
  return crypto.createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
}

/** Take a function out of a file by brace matching, exactly as the source holds it. */
function sliceFunction(file, name) {
  const full = path.join(ROOT, file);
  const buf = fs.readFileSync(full);
  const text = buf.toString('utf8');
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('COG-PROV: ' + file + ' has no function ' + name);
  let i = text.indexOf('{', start), depth = 0;
  for (; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') { depth--; if (depth === 0) { i++; break; } }
  }
  const raw = text.slice(start, i);
  return {
    file,
    name,
    raw,
    canonical: canonicalise(raw),
    rawSha256: sha256(raw),
    canonicalSha256: sha256(canonicalise(raw)),
    lineEnding: raw.includes('\r\n') ? 'CRLF' : 'LF',
    worktreeBytesSha256: sha256(buf.toString('latin1')), /* the bytes as this checkout holds them, NOT the Git object */
    executionSha256: sha256(raw),                        /* the exact text handed to new Function */
    gitBlobId: gitBlobId(buf),                           /* blob id of the working-tree bytes (see report: not the stored object when the checkout differs) */
    fileBytes: buf.length
  };
}

const PATHS = Object.freeze([
  { key: 'brainRun', file: 'sim.js', name: 'brainRun' },
  { key: 'think', file: 'closeup.js', name: 'think' },
  { key: 'forward', file: 'persons.js', name: 'forward' }
]);

/** Extract all three and return records with the expected value and a verdict. */
function audit() {
  return PATHS.map(p => {
    const rec = sliceFunction(p.file, p.name);
    const expected = EXPECTED[p.key];
    const ok = expected === null ? null : rec.canonicalSha256 === expected;
    return Object.assign(rec, { key: p.key, expected, ok });
  });
}

/** Assert the canonical fingerprints. A null expectation is reported as "not yet pinned", never as a pass. */
function assertExpected(records) {
  const failures = [];
  for (const r of records) {
    if (r.expected === null) { failures.push(r.key + ': no expected fingerprint pinned'); continue; }
    if (r.canonicalSha256 !== r.expected) failures.push(r.key + ': canonical ' + r.canonicalSha256 + ' != expected ' + r.expected);
  }
  if (failures.length) throw new Error('COG-PROV: ' + failures.join('; '));
  return true;
}

/** Provenance rejection: a tampered text must not pass as its original. */
function acceptsTampered(originalText, expected) {
  const tampered = originalText.replace('Math.tanh', 'Math.tanh ');
  return sha256(canonicalise(tampered)) === expected;
}

/** Numerical discrimination: two different sources must not share a fingerprint. */
function fingerprintsDiffer(aText, bText) {
  return sha256(canonicalise(aText)) !== sha256(canonicalise(bText));
}

module.exports = { EXPECTED, audit, assertExpected, sliceFunction, canonicalise, sha256, gitBlobId, acceptsTampered, fingerprintsDiffer, PATHS, ROOT };
