/* COGNITION-001 R1c — planted failing subprocess for the driver control.
 * It writes to both streams and exits 7. Any accounting that reports success is wrong.
 */
'use strict';
console.log('planted subprocess: this line goes to stdout');
console.error('planted subprocess: this line goes to stderr');
process.exit(7);
