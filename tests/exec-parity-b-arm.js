'use strict';
const assert = require('node:assert/strict');
const { checkRunningHold, recordAttempt, recordSelection,
  resumeTransaction, startTransaction } = require('./exec-parity-b-oracle.js');

// The arm owns the measurement clock and window outside the documents under test.
class BrowserArm {
  constructor(manifest) {
    this.manifest = manifest;
    this.events = [];
    this.inputs = [];
    this.generation = 0;
  }

  async bind(page) {
    const transactionId = this.transaction && this.transaction.attempts.at(-1)?.returned === false
      ? this.transaction.id : null;
    assert.ok(!this.page || transactionId, 'replacement document requires an unfinished transaction');
    const snapshot = await page.evaluate(({ manifest, transactionId }) => {
      const snapshot = __execParityB.configure(manifest);
      __execParityB.bindTransaction(transactionId);
      return snapshot;
    }, { manifest: this.manifest, transactionId });
    if (transactionId) resumeTransaction(this.transaction, snapshot, transactionId);
    this.page = page;
    this.cursor = 0;
    this.generation++;
  }

  readState() {
    return this.page.evaluate(() => __execParityB.snapshot());
  }

  async begin(id, expectedRoamers) {
    assert.ok(!this.transaction || this.transaction.attempts.at(-1)?.returned, 'a transaction is already outstanding');
    this.transaction = startTransaction(id, await this.readState(), expectedRoamers);
    await this.page.evaluate(id => __execParityB.bindTransaction(id), id);
  }

  async select(action, expected) {
    const before = await this.readState();
    await action(this.page);
    const after = await this.readState();
    this.inputs.push({ kind: 'selection', ...expected });
    if (this.transaction && this.transaction.attempts.at(-1)?.returned !== true) {
      recordSelection(this.transaction, before, after, expected);
    } else {
      assert.equal(after.current, expected.current);
      assert.equal(after.preview, expected.preview);
    }
  }

  async collect() {
    const events = await this.page.evaluate(() => __execParityB.readEvents());
    const fresh = events.slice(this.cursor);
    this.cursor = events.length;
    const first = this.events.length + 1;
    const stamped = fresh.map((event, index) => ({ ...event, document: this.generation, order: first + index }));
    this.events.push(...stamped);
    for (const event of stamped) {
      if (this.transaction && event.kind === 'attempt') recordAttempt(this.transaction, event);
    }
    return stamped;
  }

  async step() {
    this.inputs.push({ kind: 'manual-attempt', transaction: this.transaction.id });
    const returned = await this.page.evaluate(() => __test.step());
    const samples = await this.collect();
    const attempts = samples.filter(event => event.kind === 'attempt');
    assert.equal(attempts.length, 1, 'controlled manual attempt was interleaved with another scheduler entry');
    assert.equal(attempts[0].source, 'manual');
    assert.equal(attempts[0].returned, returned);
    const unexpected = samples.find(event => event.kind !== 'attempt' && event.kind !== 'goals-interval'
      && !(event.kind === 'goals-check' && (!event.enabled || !event.hasPlanet)));
    assert.ok(!unexpected, 'controlled manual attempt was interleaved with ' + unexpected?.kind);
    return returned;
  }

  async saveAndReload(slot) {
    assert.equal(this.transaction?.attempts.at(-1)?.returned, false, 'need an actual unfinished scheduler attempt');
    const saved = await this.page.evaluate(async slot => {
      const saved = await Saves.saveTo(slot);
      return saved && window.__lastRoundTrip?.ok;
    }, slot);
    assert.ok(saved, 'pending transaction save did not verify');
    await this.collect();
    this.inputs.push({ kind: 'save-reload', slot, transaction: this.transaction.id });
    await this.page.reload();
    await this.page.waitForFunction(() => window.__execParityB && window.Saves && window.__save);
    const restored = await this.page.evaluate(async slot => {
      const pause = () => {
        const play = document.getElementById('play');
        if (play.getAttribute('aria-pressed') === 'true') play.click();
      };
      pause();
      const applied = await Saves.loadFrom(slot);
      pause();
      return applied;
    }, slot);
    assert.ok(restored, 'saved slot did not load in the replacement document');
    await this.bind(this.page);
  }

  async runningHold(slot) {
    assert.equal(this.transaction, undefined, 'save holds use a fresh running-clock arm');
    const begin = await this.page.evaluate(() => {
      const play = document.getElementById('play');
      if (play.getAttribute('aria-pressed') !== 'true') play.click();
      return __execParityB.readEvents().length;
    });
    const waitForFrameAfter = index => this.page.waitForFunction(index => __execParityB.readEvents().slice(index)
      .some(event => event.kind === 'attempt' && event.source === 'frame' && event.returned), index);
    let events;
    try {
      await waitForFrameAfter(begin);
      const saved = await this.page.evaluate(async slot => {
        const eventStart = __execParityB.readEvents().length;
        const ok = await Saves.saveTo(slot);
        return { ok, eventStart };
      }, slot);
      assert.ok(saved.ok, 'running save did not commit');
      // A completed real frame may come before the asynchronous write has committed.
      const during = await this.page.evaluate(({ eventStart }) => __execParityB.readEvents().slice(eventStart), saved);
      const requested = during.find(row => row.kind === 'save-request' && row.slot === slot);
      const start = during.find(row => row.kind === 'save-hold-start' && row.id === requested?.id);
      const end = during.find(row => row.kind === 'save-hold-end' && row.id === requested?.id);
      assert.ok(start && end, 'save request did not expose both hold boundaries');
      assert.ok(during.some(row => row.kind === 'held-frame' && row.sequence > start.sequence && row.sequence < end.sequence),
        'no real held frame overlapped this save request');
      await waitForFrameAfter(end.sequence);
    } finally {
      await this.page.evaluate(() => {
        const play = document.getElementById('play');
        if (play.getAttribute('aria-pressed') === 'true') play.click();
      });
      events = await this.collect();
    }
    checkRunningHold(events.filter(row => row.sequence > begin));
    return events;
  }
}

module.exports = { BrowserArm };
