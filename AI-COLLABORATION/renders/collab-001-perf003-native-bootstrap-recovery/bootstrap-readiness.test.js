const { EventEmitter } = require('node:events');
const assert = require('node:assert/strict');
const test = require('node:test');
const { attach, waitForBootstrap } = require('./bootstrap-readiness');
const ready = { vis3d: true, sys: true, planet: true, setView: true, climbOut: true,
  saves: true, frameInitialized: true, splashHidden: true };
function mock(evaluate) {
  const page = new EventEmitter();
  page.evaluate = evaluate;
  const events = [];
  attach(page, event => events.push(event));
  return { page, events };
}
test('delayed readiness waits for all globals and splash clearance', async () => {
  let count = 0;
  const { page, events } = mock(async () => {
    if (++count === 1) return { vis3d: true };
    if (count === 2) return { ...ready, splashHidden: false };
    return ready;
  });
  await waitForBootstrap(page, { timeoutMs: 1000, pollMs: 1 });
  assert.equal(count, 3);
  assert.equal(events.filter(event => event.event === 'bootstrap-state').length, 3);
  assert.equal(events.at(-1).event, 'ready');
});
test('uncaught startup error terminates waiting even if the probe is hung', async () => {
  const { page, events } = mock(() => new Promise(() => {}));
  queueMicrotask(() => page.emit('pageerror', Error('fatal startup fixture')));
  await assert.rejects(waitForBootstrap(page, { timeoutMs: 1000 }), /fatal startup fixture/);
  assert.ok(events.some(event => event.event === 'page-error'));
  assert.equal(events.at(-1).event, 'readiness-failed');
});
test('explicit bootstrap load failure is immediately fatal', async () => {
  const { page } = mock(async () => ({ splashError: 'Could not load game.js. Please reload.' }));
  await assert.rejects(waitForBootstrap(page, { timeoutMs: 1000 }), /Could not load game.js/);
});
test('missing readiness reaches the bounded timeout', async () => {
  const { page, events } = mock(async () => ({ vis3d: true }));
  await assert.rejects(waitForBootstrap(page, { timeoutMs: 30, pollMs: 5 }), /deadline exceeded/);
  assert.equal(events.at(-1).event, 'readiness-failed');
});
