/* COGNITION-001 R1c — a required step that must never run after an earlier required failure.
 * If R1C_MARKER is set, it writes the marker file; the control asserts the file is absent.
 */
'use strict';
const fs = require('fs');
console.log('marker step ran');
if (process.env.R1C_MARKER) {
  fs.writeFileSync(process.env.R1C_MARKER, 'ran\n');
  console.log('marker written to ' + process.env.R1C_MARKER);
}
