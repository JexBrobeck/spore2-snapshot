/* COGNITION-001 R1a — write the provenance record. Run: node research/cognition-001/lib/provenance-log.js */
'use strict';
const fs = require('fs');
const path = require('path');
const P = require('./provenance');

const recs = P.audit();
const out = {
  run: new Date().toISOString(),
  runtime: { node: process.version, platform: process.platform, arch: process.arch },
  expected: P.EXPECTED,
  paths: recs.map(r => ({
    key: r.key, file: r.file, name: r.name,
    lineEnding: r.lineEnding,
    rawSha256: r.rawSha256,
    canonicalSha256: r.canonicalSha256,
    gitBlobId: r.gitBlobId,
    fileBytes: r.fileBytes,
    characters: r.raw.length,
    expected: r.expected,
    pinned: r.canonicalSha256 === r.expected
  })),
  note: 'The canonical fingerprint (LF) is asserted. The raw fingerprint (CRLF here) and the git blob identify the checked-out bytes. The execution fingerprint is the raw slice handed to new Function, which equals rawSha256.'
};
for (const p of out.paths) {
  console.log(p.key + ' [' + p.file + ']');
  console.log('  line endings   ' + p.lineEnding);
  console.log('  raw sha256     ' + p.rawSha256);
  console.log('  canonical      ' + p.canonicalSha256 + (p.pinned ? '  (pinned)' : '  UNPINNED'));
  console.log('  git blob       ' + p.gitBlobId + '  (' + p.fileBytes + ' bytes)');
  console.log('  execution sha  ' + p.rawSha256);
}
console.log('runtime ' + process.version + ' ' + process.platform + ' ' + process.arch);
fs.writeFileSync(path.join(__dirname, '..', 'results', 'provenance.log'), JSON.stringify(out, null, 2) + '\n');
console.log('wrote results/provenance.log');
