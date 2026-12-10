/* A00 — verify an existing published result directory.
 *
 *   node research/cognition-a00-001/tests/verify-evidence.js <published-dir>
 *
 * Read-only: the command never repairs, rewrites or regenerates the packet. Exit 0 means the
 * declared inventory, the directory and the persisted manifest agree; exit 1 names every difference.
 */
'use strict';
const path = require('path');
const { verifyDirectory } = require('../lib/verify');

const dir = process.argv[2];
if (!dir) {
  console.error('usage: node tests/verify-evidence.js <published-dir>');
  process.exitCode = 2;
} else {
  const report = verifyDirectory(path.resolve(dir));
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}
