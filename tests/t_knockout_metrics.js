const assert = require('node:assert/strict');
const { realmSpending } = require('./knockout-metrics');

assert.equal(realmSpending(), 0);
assert.equal(realmSpending([{}, { spent: {} }, { spent: null }]), 0);
assert.equal(realmSpending([{ spent: { army: 2.5, relief: 4 } }, { spent: { army: 3, wonder: 7 } }]), 16.5);
assert.equal(realmSpending([{ spent: { army: 2, invalid: {}, text: '4', infinite: Infinity, nan: NaN } }]), 2);
assert.equal(realmSpending([{ spent: '0[object Object]' }, { spent: [5] }]), 0);
console.log('5 passed, 0 failed');
