// T41 W1 (owner walkthrough W1: stutter as the speed nears x64): the clock starts a step only when the time that step is
// expected to take still fits the frame's work budget. Before this, the budget was checked only after a whole step, so a
// frame could pay one step too many: 13-16 ms of simulation on a 60 Hz screen, which misses the next frame and shows as
// stutter. Node model test, no browser: clock.js is loaded as a module and its only clock, performance.now, is a fake.
const path = require('path');
const CLOCK = path.join(__dirname, '..', 'clock.js');
let fake = 0;
Object.defineProperty(performance, 'now', { value: () => fake, configurable: true });
let pass = 0, fail = 0;
const check = (n, ok, exp, got) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
function fresh() { delete require.cache[require.resolve(CLOCK)]; return require(CLOCK); }
/* Frames arrive every 16.7 ms of fake time. step() costs `cost` ms a call (a number, or cost(callIndex)); with half = 2 a
   whole step is two calls: the first returns false (stepAll's cheap year half), the second completes it. */
function run({ speed, frames, cost, half = 1, frameMs = 16.7 }) {
  const C = fresh(); C.setSpeed(speed); C.last = 0;
  const rec = [];
  for (let i = 0; i < frames; i++) {
    fake = (i + 1) * frameMs;
    let work = 0, calls = 0, wholeBefore = C.steps, part = 0;
    const n = C.frame(() => {
      const c = typeof cost === 'function' ? cost(calls) : cost;
      fake += c; work += c; calls++; part++;
      if (part >= half) { part = 0; return true; }
      return false;
    });
    rec.push({ n, calls, work: +work.toFixed(3), steps: C.steps - wholeBefore });
  }
  return { C, rec };
}
const max = (a, f) => a.reduce((m, v) => Math.max(m, f(v)), 0);
const sum = (a, f) => a.reduce((s, v) => s + f(v), 0);

/* 1. a world whose whole step costs 6 ms, at x16: one step fits the frame budget, two do not */
{
  const { C, rec } = run({ speed: 16, frames: 600, cost: 6 });
  const secs = 600 * 16.7 / 1000, rate = C.steps / secs;
  check('x16, 6 ms a step: the dearest frame spends at most the 10 ms step budget', max(rec, r => r.work) <= 10, '≤ 10 ms of steps in a frame', `${max(rec, r => r.work)} ms (calls a frame: ${max(rec, r => r.calls)})`);
  check('x16, 6 ms a step: a frame does at most one whole step', max(rec, r => r.steps) <= 1, '≤ 1 whole step a frame', max(rec, r => r.steps));
  check('x16, 6 ms a step: the rate stays within 90% of x16 or the clock says it is behind', rate >= 0.9 * 64 || C.reached().behind, '≥ 57.6 steps a s, or behind', `${rate.toFixed(1)} steps a s, behind ${C.reached().behind}`);
}
/* 2. a fast world (4 ms a step) at x64: the old loop paid 4 steps (16 ms) in one frame; the budget is 10 ms */
{
  const { C, rec } = run({ speed: 64, frames: 400, cost: 4 });
  check('x64, 4 ms a step: the dearest frame spends at most the 10 ms step budget', max(rec, r => r.work) <= 10, '≤ 10 ms of steps in a frame', `${max(rec, r => r.work)} ms (calls a frame: ${max(rec, r => r.calls)})`);
  check('x64, 4 ms a step: it still pays every step that fits', max(rec, r => r.steps) >= 2, '≥ 2 whole steps a frame', `worst ${max(rec, r => r.steps)}, mean ${(sum(rec, r => r.steps) / rec.length).toFixed(2)}`);
}
/* 3. stepAll's split step: a cheap first half (0.5 ms) and a completing half (6 ms). One whole step is 6.5 ms */
{
  const { C, rec } = run({ speed: 16, frames: 300, cost: i => (i % 2 ? 6 : 0.5), half: 2 });
  check('split step (0.5 + 6 ms) at x16: the dearest frame spends at most the 10 ms step budget', max(rec, r => r.work) <= 10, '≤ 10 ms of steps in a frame', `${max(rec, r => r.work)} ms (calls a frame: ${max(rec, r => r.calls)})`);
  check('split step at x16: at most one whole step a frame', max(rec, r => r.steps) <= 1, '≤ 1 whole step a frame', max(rec, r => r.steps));
  check('split step at x16: both halves of every counted step ran', sum(rec, r => r.calls) === 2 * C.steps, 'two calls a step', `${sum(rec, r => r.calls)} calls for ${C.steps} steps in 300 frames`);
}
/* 4. a dear step (40 ms, as a town world can be on a phone): never two in one frame */
{
  const { rec } = run({ speed: 64, frames: 60, cost: 40 });
  check('a 40 ms step at x64: never two in the same frame', max(rec, r => r.steps) <= 1, '≤ 1 whole step a frame', max(rec, r => r.steps));
}
/* 5. x1 is untouched: 4 steps a second on a fast world */
{
  const { C } = run({ speed: 1, frames: 600, cost: 0.5 });
  const secs = 600 * 16.7 / 1000, rate = C.steps / secs;
  check('x1 still runs 4 steps a second', Math.abs(rate - 4) <= 0.4, '4 ± 0.4 steps a s', `${rate.toFixed(2)} steps a s`);
}
/* 6. honesty unchanged: at x64 a device that cannot keep up drops time and says so, and runs every step it pays for */
{
  const { C, rec } = run({ speed: 64, frames: 200, cost: 6 });
  check('x64, 6 ms a step: dropped time is counted and reported as behind', C.dropped > 0 && C.reached().behind, 'dropped > 0 and behind', `dropped ${C.dropped.toFixed(1)} steps, reached ×${C.reached().x.toFixed(1)}, behind ${C.reached().behind}`);
  check('x64, 6 ms a step: one step a frame at most, all paid steps counted', max(rec, r => r.steps) <= 1 && C.steps === sum(rec, r => r.steps), 'steps counted = steps run, ≤ 1 a frame', `${C.steps} steps, worst frame ${max(rec, r => r.steps)}`);
}
console.log(`${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
