'use strict';
const assert = require('node:assert/strict');
const { capture, firstDifference } = require('./exec-parity-record.js');

function equal(actual, expected, label) {
  const difference = firstDifference(capture(actual), capture(expected));
  assert.equal(difference, null, label);
}

function compareSchedules(left, right) {
  equal(left, right, 'explicit selection and attempt schedules differ');
}

function startTransaction(id, before, expectedRoamers) {
  assert.equal(typeof id, 'string');
  assert.ok(id.length);
  assert.ok(!before.bodies.some(body => body.half), 'cannot open a new measurement window over a pending half');
  const participants = before.bodies.filter(body => body.eligible).map(body => body.id);
  assert.equal(new Set(before.bodies.map(body => body.id)).size, before.bodies.length, 'body IDs must be unique');
  for (const body of expectedRoamers) assert.ok(participants.includes(body));
  return { id, before, prior: before, participants, expectedRoamers: [...expectedRoamers], attempts: [] };
}

function continuity(snapshot) {
  return {
    time: snapshot.time, bank: snapshot.bank, creative: snapshot.creative,
    current: snapshot.current, preview: snapshot.preview, bodies: snapshot.bodies,
  };
}

function resumeTransaction(transaction, restored, externalId) {
  assert.equal(externalId, transaction.id, 'measurement ID changed across reload');
  assert.equal(transaction.attempts.at(-1)?.returned, false, 'restore requires a real unfinished attempt');
  assert.ok(transaction.prior.bodies.some(body => body.half), 'there is no observed outstanding half');
  equal(continuity(restored), continuity(transaction.prior), 'reload changed the outstanding transaction');
}

function recordSelection(transaction, before, after, { current, preview }) {
  equal(continuity(before), continuity(transaction.prior), 'state changed before the selection action');
  equal(continuity(after), { ...continuity(before), current, preview },
    'selection changed authority beyond the expected current and preview bodies');
  transaction.prior = after;
}

function recordAttempt(transaction, attempt) {
  const { before, after, returned, roamerCalls, source } = attempt;
  assert.equal(attempt.transaction, transaction.id, 'attempt crossed an external measurement window');
  assert.ok(source === 'manual' || source === 'frame', 'attempt requires an attributed scheduler entry');
  assert.ok(typeof returned === 'boolean', 'missing scheduler result');
  assert.notEqual(transaction.attempts.at(-1)?.returned, true, 'attempt reused a completed transaction');
  equal(continuity(before), continuity(transaction.prior), 'attempt starts from a different state');
  assert.equal(after.current, before.current, 'scheduler changed current selection');
  assert.equal(after.preview, before.preview, 'scheduler changed preview selection');
  assert.equal(after.creative, before.creative, 'scheduler changed play mode');
  equal(after.bodies.map(body => body.id), before.bodies.map(body => body.id), 'body order changed during attempt');
  equal(after.bodies.filter(body => body.eligible).map(body => body.id),
    transaction.participants, 'eligible bodies changed during attempt');
  const nextTime = returned ? before.time + 1 / 48 : before.time;
  let income = 0.1;
  for (const body of after.bodies) if (body.eligible) income += 0.15 * body.energyArtifacts;
  assert.equal(after.time, nextTime, 'system time increment');
  assert.equal(after.bank, returned && !before.creative ? before.bank + income : before.bank, 'completion income');
  transaction.attempts.push(attempt);
  transaction.prior = after;
  for (const initial of transaction.before.bodies) {
    const body = after.bodies.find(row => row.id === initial.id);
    const previous = before.bodies.find(row => row.id === initial.id);
    const expected = Number(transaction.participants.includes(body.id));
    assert.ok(!body.roamer || body.roamer.bound, `${body.id}: persisted Roamer or Patch is misbound`);
    const physical = (body.step ?? 0) - (initial.step ?? 0);
    assert.ok((body.step ?? 0) >= (previous.step ?? 0), `${body.id}: physical step counter moved backwards`);
    assert.ok(physical >= 0 && physical <= expected, `${body.id}: physical advancement ${physical}/${expected}`);
    const calls = transaction.attempts.flatMap(row => row.roamerCalls).filter(call => call.body === body.id);
    assert.ok(calls.length <= expected, `${body.id}: repeated or unscheduled Roamer visit`);
    for (const call of calls) {
      assert.equal(call.argument, 6, `${body.id}: Roamer step budget`);
      assert.ok(call.bound, `${body.id}: Roamer or Patch rebound to the wrong world`);
    }
    if (returned) {
      assert.equal(physical, expected, `${body.id}: physical advancement`);
      assert.equal(calls.length, expected, `${body.id}: Roamer calls`);
      if (transaction.expectedRoamers.includes(body.id)) {
        assert.ok(calls[0].advanced, `${body.id}: no actual autonomous Patch advancement`);
      }
    }
  }
  assert.ok(roamerCalls.every(call => transaction.participants.includes(call.body)), 'unattributed Roamer visit');
  if (returned) assert.ok(after.bodies.every(body => !body.half), 'completion left an outstanding half');
}

function checkRunningHold(samples) {
  const completedFrame = sample => sample.kind === 'attempt' && sample.source === 'frame' && sample.returned;
  const held = samples.filter(sample => sample.kind === 'held-frame');
  assert.ok(held.length, 'no eligible running frame reached the save hold');
  assert.ok(samples.slice(0, samples.indexOf(held[0])).some(completedFrame)
    && samples.slice(samples.indexOf(held.at(-1)) + 1).some(completedFrame),
  'real frame-driven completions must bracket the running hold experiment');
  for (const row of held) {
    assert.ok(row.before.hold && row.after.hold, 'held-frame sample did not expose a save hold');
    equal(continuity(row.after), continuity(row.before), 'a held frame changed scheduler authority');
  }
  assert.ok(!samples.some(sample => sample.kind === 'attempt' && sample.source === 'frame' && sample.before.hold),
    'a real frame entered stepAll during a save hold');
}

module.exports = { checkRunningHold, compareSchedules, recordAttempt, recordSelection, resumeTransaction, startTransaction };
