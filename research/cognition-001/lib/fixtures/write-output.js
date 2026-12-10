/* COGNITION-001 R1c — a stand-in for a research script that writes one result file directly.
 * The target is given in R1C_TARGET so the control can point it inside a disposable copy.
 */
'use strict';
const fs = require('fs');
if (!process.env.R1C_TARGET) {
  console.error('write-output: R1C_TARGET is not set');
  process.exit(3);
}
fs.writeFileSync(process.env.R1C_TARGET, '{"generated":true}\n');
console.log('wrote ' + process.env.R1C_TARGET);
