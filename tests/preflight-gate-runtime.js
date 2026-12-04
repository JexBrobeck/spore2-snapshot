'use strict';
// Candidate-only containment. The reusable suites never invoke this.
const { spawnSync } = require('child_process');
const path = require('path');
const root = path.resolve(__dirname, '..');
const base = '61b09cd';
const result = spawnSync('git', ['diff', '--name-only', base, '--', 'tests/fixtures', 'tests/cal',
  'sim.js', 'culture.js', 'saves.js', 'speech.js', 'closeup.js', 'frame.js', 'frontdoor.js', 'story.js'], {cwd: root, encoding: 'utf8'});
if (result.status !== 0) {
  console.error('INCOMPLETE GR-A09/A10 containment: ' + (result.error?.message || result.stderr || 'git failed').trim());
  process.exitCode = 2;
} else if (result.stdout.trim()) {
  console.error('FAIL GR-A09/A10 protected paths changed:\n' + result.stdout.trim());
  process.exitCode = 1;
} else console.log('PASS GR-A09/A10 protected paths match ' + base);
