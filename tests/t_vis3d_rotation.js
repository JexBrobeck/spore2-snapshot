'use strict';
const assert = require('node:assert/strict');
const { TAU, rotationRate } = require('../vis3d-core.js');
const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-12, a + ' vs ' + b);
function ratio(rate) {
  close(rate({day:12}) / rate({day:40}), 40/12);
}
assert.throws(() => ratio(() => TAU/60), assert.AssertionError);
ratio(rotationRate);
close(rotationRate(Object.freeze({day:24})), TAU/90);
close(rotationRate({day:12}), TAU/45);
close(rotationRate({day:40}), TAU/150);
assert.equal(rotationRate({day:24, locked:1}), 0);
assert.equal(rotationRate({locked:1}), 0);
for (const p of [null, undefined, {}, {day:0}, {day:-1}, {day:NaN}, {day:Infinity}])
  close(rotationRate(p), TAU/60);
console.log('14 checks passed including rejected constant-rate control');
