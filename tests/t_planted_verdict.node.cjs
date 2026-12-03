'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const {compare} = require('./planted-verdict.js');

function run(checks) {
  const failed = checks.filter(line => line.startsWith('FAIL ')).length;
  return {status:failed ? 1 : 0, stdout:[...checks, `${checks.length - failed} passed, ${failed} failed`].join('\r\n')};
}

test('existing reference failure is never credited, even when its measured value changes', () => {
  const control = run(['FAIL reference hash — expected A, measured B', 'PASS climate']);
  const mutated = run(['FAIL reference hash — expected A, measured C', 'PASS climate']);
  const result = compare(control, mutated);
  assert.equal(result.issue, undefined);
  assert.deepEqual(result.detected, []);
});

test('a new failure is credited even with an inherited failure in the same suite', () => {
  const result = compare(
    run(['FAIL reference hash', 'PASS climate — expected 10, measured 10']),
    run(['FAIL reference hash', 'FAIL climate — expected 10, measured 5'])
  );
  assert.deepEqual(result.detected, ['climate']);
});

test('timeout, exit mismatch, missing records and missing summaries are infrastructure', () => {
  const clean = run(['PASS climate']);
  const failure = run(['FAIL climate']);
  for (const bad of [
    {...failure, error:new Error('timed out')},
    {...failure, status:2},
    {...failure, signal:'SIGTERM'},
    {status:1,stdout:'0 passed, 1 failed'},
    {status:1,stdout:'FAIL climate'},
    {status:0,stdout:'0 passed, 0 failed'}
  ]) {
    for (const result of [compare(clean,bad), compare(bad,failure)]) {
      assert.match(result.issue,/non-verdict/);
      assert.deepEqual(result.detected,[]);
    }
  }
});

test('missing, reordered and ambiguous duplicate check names cannot be credited', () => {
  const control = run(['PASS climate', 'PASS archive']);
  for (const altered of [run(['FAIL climate']), run(['PASS archive','FAIL climate'])]) {
    const result = compare(control,altered);
    assert.match(result.issue,/inventory/);
    assert.deepEqual(result.detected,[]);
  }
  const duplicate = compare(run(['PASS same','PASS same']),run(['FAIL same','PASS same']));
  assert.deepEqual(duplicate.ambiguous,['same']);
  assert.deepEqual(duplicate.detected,[]);
});
