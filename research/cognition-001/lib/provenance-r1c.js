/* COGNITION-001 R1c — the provenance record, written to its own file.
 *
 * Four identities per evaluator path, kept apart on purpose:
 *   pinnedObjectId        the blob Git stores at the production pin (the reviewed source)
 *   worktreeBytesSha256   SHA-256 of the bytes on disk, hashed directly (R1c fixes the Latin-1 path)
 *   canonicalTextSha256   SHA-256 of the function text with line endings normalised to LF (the pin)
 *   executedTextSha256    SHA-256 of the exact text handed to new Function at run time
 *
 * Run: node research/cognition-001/lib/provenance-r1c.js
 * Writes research/cognition-001/results/provenance-r1c.json. Run it in a disposable copy.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const P = require('./provenance');

const recs = P.audit();
const out = {
  run: new Date().toISOString(),
  runtime: { node: process.version, platform: process.platform, arch: process.arch },
  pin: P.PINS.production,
  expected: P.EXPECTED,
  rules: {
    pinnedObjectId: 'git rev-parse <pin>:<file>, the stored blob of the reviewed source',
    worktreeBytesSha256: 'SHA-256 over the bytes on disk, no decoding step',
    canonicalTextSha256: 'SHA-256 of the function text with CRLF normalised to LF; this is the asserted pin',
    executedTextSha256: 'SHA-256 of the exact string handed to new Function',
    legacyLatin1Sha256: 'the former path, kept only so a control can detect it: bytes decoded as Latin-1, then hashed as UTF-8'
  },
  paths: recs.map(r => ({
    key: r.key,
    file: r.file,
    name: r.name,
    lineEnding: r.lineEnding,
    fileBytes: r.fileBytes,
    pinnedObjectId: r.pinnedObjectId,
    pinnedObjectError: r.pinnedObjectError,
    worktreeBlobId: r.gitBlobId,
    objectMatchesWorktree: r.objectMatchesWorktree,
    worktreeBytesSha256: r.worktreeBytesSha256,
    legacyLatin1Sha256: r.legacyLatin1Sha256,
    canonicalTextSha256: r.canonicalTextSha256,
    executedTextSha256: r.executionSha256,
    expected: r.expected,
    pinned: r.canonicalTextSha256 === r.expected
  })),
  checks: {
    allPinned: recs.every(r => r.canonicalTextSha256 === r.expected),
    allObjectsRetrieved: recs.every(r => typeof r.pinnedObjectId === 'string' && /^[0-9a-f]{40}$/.test(r.pinnedObjectId))
  }
};

for (const p of out.paths) {
  console.log(p.key + ' [' + p.file + '] ' + p.lineEnding + ' ' + p.fileBytes + ' bytes');
  console.log('  pinned object   ' + p.pinnedObjectId);
  console.log('  worktree blob   ' + p.worktreeBlobId + (p.objectMatchesWorktree ? '  (same as pinned)' : '  (differs: checkout representation)'));
  console.log('  worktree bytes  ' + p.worktreeBytesSha256);
  console.log('  canonical text  ' + p.canonicalTextSha256 + (p.pinned ? '  (pinned)' : '  UNPINNED'));
  console.log('  executed text   ' + p.executedTextSha256);
}
console.log('all pinned: ' + out.checks.allPinned + ', all objects retrieved: ' + out.checks.allObjectsRetrieved);
fs.mkdirSync(path.join(__dirname, '..', 'results'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'results', 'provenance-r1c.json'), JSON.stringify(out, null, 2) + '\n');
console.log('wrote results/provenance-r1c.json');
if (!out.checks.allPinned) process.exitCode = 1;
