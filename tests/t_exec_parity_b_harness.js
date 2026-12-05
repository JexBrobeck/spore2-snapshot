'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { BrowserArm } = require('./exec-parity-b-arm.js');
const { instrumentGoals, instrumentLoop, instrumentSaves } = require('./exec-parity-b-browser.js');
const { checkRunningHold, compareSchedules, recordAttempt, recordSelection,
  resumeTransaction, startTransaction } = require('./exec-parity-b-oracle.js');

const body = (id, energyArtifacts) => ({ id, eligible: true, step: 10, half: false, pending: null, energyArtifacts });
const initial = { time: 0, bank: 0, creative: false, current: 'M', preview: 'M', bodies: [body('M', 1), body('R', 3)] };
const roamer = body => ({ body, argument: 6, advanced: true, bound: true });
const early = structuredClone(initial);
early.bodies[0].half = true;
early.bodies[0].pending = { year: 1, phase: 'annual' };
early.bodies[1].step++;
const begin = { kind: 'attempt', transaction: 'trial-001', source: 'manual', before: initial, after: early,
  returned: false, roamerCalls: [roamer('R')] };
const selected = { ...early, current: 'R', preview: 'R' };
const terminal = structuredClone(selected);
terminal.bodies[0].half = false;
terminal.bodies[0].pending = null;
terminal.bodies[0].step++;
terminal.time += 1 / 48;
terminal.bank = (0.1 + 0.15 * 1) + 0.15 * 3;
const finish = { kind: 'attempt', transaction: 'trial-001', source: 'manual', before: selected, after: terminal,
  returned: true, roamerCalls: [roamer('M')] };
const pending = () => {
  const transaction = startTransaction('trial-001', initial, ['M', 'R']);
  recordAttempt(transaction, begin);
  return transaction;
};
const continuation = () => {
  const transaction = pending();
  resumeTransaction(transaction, structuredClone(early), 'trial-001');
  recordSelection(transaction, early, selected, { current: 'R', preview: 'R' });
  return transaction;
};

recordAttempt(continuation(), finish);
assert.throws(() => resumeTransaction(pending(), early, 'different'), /measurement ID changed/);
assert.throws(() => startTransaction('different', early, []), /pending half/);
assert.throws(() => resumeTransaction(pending(), { ...early, current: 'R' }, 'trial-001'), /reload changed/);
assert.throws(() => recordSelection(pending(), early, selected, { current: 'M', preview: 'M' }), /selection changed/);
assert.throws(() => compareSchedules([{ current: 'M' }], [{ current: 'R' }]), /schedules differ/);
assert.throws(() => recordAttempt(continuation(), { ...finish, transaction: 'different' }), /external measurement/);
assert.throws(() => recordAttempt(continuation(), {
  ...finish, after: { ...terminal, bodies: [{ ...terminal.bodies[0], step: 10 }, terminal.bodies[1]] },
}), /M: physical advancement/);
assert.throws(() => recordAttempt(continuation(), { ...finish, roamerCalls: [] }), /M: Roamer calls/);
assert.throws(() => recordAttempt(continuation(), {
  ...finish, roamerCalls: [{ ...roamer('M'), bound: false }],
}), /wrong world/);
assert.throws(() => recordAttempt(continuation(), {
  ...finish, roamerCalls: [{ ...roamer('M'), advanced: false }],
}), /no actual autonomous/);
assert.throws(() => recordAttempt(continuation(), {
  ...finish, after: { ...terminal, bank: terminal.bank + Number.EPSILON },
}), /completion income/);
assert.throws(() => recordAttempt(startTransaction('trial-001', initial, []), {
  ...begin, after: { ...early, bank: terminal.bank },
}), /completion income/);

const frame = { ...finish, source: 'frame' };
const held = { ...selected, hold: true };
const hold = { kind: 'held-frame', before: held, after: held };
checkRunningHold([frame, hold, frame]);
assert.throws(() => checkRunningHold([finish, hold, finish]), /real frame-driven completions/);
assert.throws(() => checkRunningHold([frame, hold]), /must bracket/);
assert.throws(() => checkRunningHold([frame, { ...hold, after: { ...terminal, hold: true } }, frame]), /changed scheduler authority/);
assert.throws(() => checkRunningHold([frame, hold, { ...frame, before: held }]), /entered stepAll during/);

const loop = fs.readFileSync(path.join(__dirname, '..', 'loop.js'), 'utf8');
assert.doesNotThrow(() => new vm.Script(instrumentLoop(loop)));
assert.throws(() => instrumentLoop(loop.replace('function stepAll() {', 'function renamedStep() {')), /unexpected probe anchor/);
for (const [name, instrument] of [['goals.js', instrumentGoals], ['saves.js', instrumentSaves]]) {
  assert.doesNotThrow(() => new vm.Script(instrument(fs.readFileSync(path.join(__dirname, '..', name), 'utf8'))));
}
function fakeDocument(initial, attempt) {
  let state = initial, transaction;
  const events = [];
  return {
    select(next) { state = next; },
    async evaluate(fn, arg) {
      const api = {
        configure: () => state, snapshot: () => state, readEvents: () => events,
        bindTransaction: id => { transaction = id; },
      };
      const test = { step() {
        events.push({ ...attempt, transaction, sequence: events.length + 1 });
        state = attempt.after;
        return attempt.returned;
      } };
      return vm.runInNewContext('(' + fn.toString() + ')(arg)', { __execParityB: api, __test: test, arg });
    },
  };
}

async function checkDriver() {
  const first = fakeDocument(initial, begin);
  const arm = new BrowserArm([]);
  await arm.bind(first);
  await arm.begin('trial-001', ['M', 'R']);
  assert.equal(await arm.step(), false);
  await arm.select(page => page.select(selected), { current: 'R', preview: 'R' });
  await arm.bind(fakeDocument(selected, finish));
  assert.equal(await arm.step(), true);
  assert.deepEqual(arm.events.map(row => [row.document, row.order, row.sequence, row.transaction]),
    [[1, 1, 1, 'trial-001'], [2, 2, 1, 'trial-001']]);
}

checkDriver().then(() => {
  console.log('PASS Stage B transaction, selection, restore, income, frame-hold and source-anchor controls');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
