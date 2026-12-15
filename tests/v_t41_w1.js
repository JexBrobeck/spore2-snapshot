// T41 W1: stutter as the speed control nears x64 (owner walkthrough W1, Build 2).
// Chromium at 1400x850, Q empty (first launch), a fresh default world: play, step up through the game's own speed control
// to x16 and then to x64, and record the frame intervals (requestAnimationFrame stamps) at each speed.
// The clock's old loop checked its 12 ms budget only AFTER a whole step, so a frame could pay one step too many: 13-16 ms of
// simulation, past the 16.7 ms of a 60 Hz screen, and the frame arrived a whole interval late. This probe fails on that loop.
// Run: node tests/serve.js tests/v_t41_w1.js   (desktop: W=1400 H=850)
// NOTE: 12 s at each speed rather than 60 s, to keep the suite short; the same check held for 60 s runs measured by hand.
// NOTE: Playwright WebKit on this win32 host ran the page in software at ~150 ms a frame, so the WebKit iPhone profile was
// not measured here; abacus holds that reproduction (CLAUDE-R490).
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  await s(6500);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && document.getElementById('welcome') && !document.getElementById('welcome').hidden) w.click(); });
  try { await page.waitForFunction(() => { const o = document.querySelector('.fr-start'); return o && !o.hidden && /NEW GAME/.test(o.innerText); }, null, { timeout: 30000 }); } catch (e) {}
  await page.evaluate(() => { const b = document.querySelector('.fr-start [data-act="start"]'); if (b) b.click(); });
  await s(4000);
  const setSpeed = x => page.evaluate(x => { const b = document.querySelector(`.fr-time .fr-speed [data-x="${x}"]`) || document.querySelector(`.fr-speed [data-x="${x}"]`); if (b) b.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') !== 'true') pl.click(); return b ? b.dataset.x : null; }, x);
  /* frames: gaps between requestAnimationFrame stamps for `ms`; also the clock's own account */
  const frames = ms => page.evaluate(ms => new Promise(res => {
    const ts = []; let last = 0, t0 = 0; const startSteps = Clock.steps;
    const f = t => {
      if (!t0) { t0 = t; last = t; }
      else { ts.push(t - last); last = t; }
      if (t - t0 < ms) requestAnimationFrame(f);
      else {
        const a = ts.slice().sort((x, y) => x - y), q = p => a[Math.min(a.length - 1, Math.floor(a.length * p))], sum = a.reduce((s, v) => s + v, 0);
        const r = Clock.reached();
        res({ n: ts.length, mean: +(sum / ts.length).toFixed(1), median: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), max: +a[a.length - 1].toFixed(1),
          late: ts.filter(v => v > 25).length, share: +(ts.filter(v => v > 25).length / ts.length).toFixed(3),
          stepsPerSec: +((Clock.steps - startSteps) / (ms / 1000)).toFixed(1), reached: +r.x.toFixed(1), behind: r.behind, rate: (document.querySelector('.fr-rate') || {}).textContent || '' });
      }
    };
    requestAnimationFrame(f);
  }), ms);
  const setup = await page.evaluate(() => ({ view: __sys().view, playing: document.getElementById('play').getAttribute('aria-pressed'), w: innerWidth, h: innerHeight }));
  check('setup: desktop width, the fresh world is playing on the map', setup.view === 'surface' && setup.playing === 'true' && setup.w >= 1400, 'surface, playing, ≥ 1400 px', JSON.stringify(setup));

  const x16set = await setSpeed(16); await s(2500); const r16 = await frames(12000);
  log('x16 ' + JSON.stringify(r16));
  check('the speed control takes x16', x16set === '16' && await page.evaluate(() => document.querySelector('.fr-speed [aria-pressed="true"]').dataset.x === '16'), '×16 pressed', x16set);
  check('x16: frames arrive on time (at most 5% later than 25 ms)', r16.share <= 0.05, '≤ 0.05 late', `${r16.late} of ${r16.n} (${r16.share}) late; median ${r16.median}, p95 ${r16.p95}, worst ${r16.max} ms`);
  check('x16: the clock keeps its rate or says it is behind', r16.reached >= 14.4 || r16.behind, '≥ ×14.4 reached or behind', `×${r16.reached} reached in ${r16.stepsPerSec} steps a s, behind ${r16.behind}`);

  const x64set = await setSpeed(64); await s(2500); const r64 = await frames(12000);
  log('x64 ' + JSON.stringify(r64));
  check('the speed control takes x64', x64set === '64' && await page.evaluate(() => document.querySelector('.fr-speed [aria-pressed="true"]').dataset.x === '64'), '×64 pressed', x64set);
  check('x64: frames arrive on time (at most 5% later than 25 ms)', r64.share <= 0.05, '≤ 0.05 late', `${r64.late} of ${r64.n} (${r64.share}) late; median ${r64.median}, p95 ${r64.p95}, worst ${r64.max} ms`);
  check('x64: no frame stalls past 100 ms', r64.max <= 100, '≤ 100 ms worst', `${r64.max} ms`);
  check('x64: the device is behind and the page says so', r64.behind === true && /behind/.test(r64.rate), 'behind true and "behind" shown', `×${r64.reached} reached, "${r64.rate.slice(0, 90)}"`);
  log(pass + ' passed, ' + fail + ' failed');
};
