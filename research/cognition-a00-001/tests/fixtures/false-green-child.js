/* A00 — a real child that exits 0 while its gate record fails.
 *
 * The runner regression spawns this file as an ordinary subprocess. It never starts the runner, so
 * the regression cannot recurse. Its only job is to look green to a process-status-only check.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const out = process.env.A00_OUT;
if (!out) {
  process.stderr.write('COG-A00-EXIT: A00_OUT is missing\n');
  process.exitCode = 2;
} else {
  const gate = {
    gate: 'A00-FALSE-GREEN',
    status: 'FAIL',
    subcases: 1,
    failures: [{ group: 'planted', label: 'planted failure', code: 'COG-A00-EXIT' }],
    groups: [{ name: 'planted', status: 'FAIL', subcases: 1, failures: [{ label: 'planted failure', code: 'COG-A00-EXIT' }] }]
  };
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'a00-false-green.json'), JSON.stringify(gate, null, 2) + '\n');
  console.log(JSON.stringify({ gate: gate.gate, status: gate.status, subcases: gate.subcases }));
}
