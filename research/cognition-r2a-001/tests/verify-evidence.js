/* R2a — verify an existing published result directory.
 *
 *   node research/cognition-r2a-001/tests/verify-evidence.js <published-dir>
 *
 * Read-only: the command never repairs, rewrites or regenerates the packet.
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
