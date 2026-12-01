module.exports = async (page, log) => {
  await page.waitForFunction(() => window.__test && Number.isFinite(window.__sys?.()?.frame));
  const state = await page.evaluate(() => {
    const play = document.getElementById('play');
    if (play.getAttribute('aria-pressed') === 'true') play.click();
    if (play.getAttribute('aria-pressed') !== 'false') throw Error('Playback did not pause');
    if (__sys().creative) document.getElementById('creative').click();
    if (__sys().creative) throw Error('Normal mode did not engage');
    const p = __planet;
    const snap = () => ({
      calendar: __sys().system.t, bank: __sys().bank, step: p.step_,
      half: p._half ?? null, job: p._job?.length ?? 0, sliced: !!p.sliced, split: !!p.splitSteps
    });
    const initial = snap();
    if (p._half) __test.step();
    const calls = [];
    for (let i = 0; i < 96; i++) {
      const before = snap(), result = __test.step(), after = snap();
      calls.push({ before, result, after });
      if (result === false) {
        const completionResult = __test.step();
        return { initial, calls, completionResult, completion: snap() };
      }
    }
    return { initial, calls };
  });
  console.log('QA006', JSON.stringify(state));
  const half = state.calls.at(-1);
  const ok = half.result === false && half.before.calendar === half.after.calendar &&
    half.before.bank === half.after.bank && half.before.step === half.after.step &&
    state.completionResult === true && state.completion.step === half.after.step + 1 &&
    state.completion.calendar > half.after.calendar && state.completion.bank > half.after.bank;
  log(ok ? '1 passed, 0 failed' : '0 passed, 1 failed');
};
