// T10 (ABACUS-R81): page side of the page-versus-emulation bisection for A5 on mature. Probe only: it reads the world and presses
// the production controls; it writes nothing to the world. Prints one DIGEST line per sample: step count from load, step_, year, the
// planet's random state, people and town counts, people 51's learning and skills, and the roamer's visits and patch. Compare each line
// with AI-COLLABORATION/duet/m3-fixture-inventory/digest.js at the same step count; the first count that differs brackets the divergence.
//   MODE=run  (default) paused; window.__runSteps carries the world to 500, 1000, ... 11500 with no frames playing
//   MODE=play          Play at SPEED (default 64); a frame watch records a digest at the first whole step at or past each 500
// Runs:  FX=mature node tests/serve.js tests/v_a5_digest.js      and      FX=mature MODE=play node tests/serve.js tests/v_a5_digest.js
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  const FX = process.env.FX || 'mature', MODE = process.env.MODE || 'run', SPEED = +process.env.SPEED || 64, TOP = +process.env.TOP || 11500;
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', FX + '.s2w.txt'), 'utf8');
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  log(`A5 digest ${MODE} on ${FX}${MODE === 'play' ? ' at x' + SPEED : ''}, to ${TOP} steps`);
  await page.reload(); await page.waitForFunction(() => window.__planet && window.Saves && window.Clock && document.getElementById('play') && document.querySelector('.fr-speed [data-x]'), null, { timeout: 60000 });
  await page.evaluate(() => { if (window.__startScreen) __startScreen.close(); const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  const pause = () => page.evaluate(() => { const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); });
  await pause();
  await page.evaluate(async t => { Saves.apply(await Saves.open(t), 'A5 digest'); }, text);
  await page.waitForTimeout(1500); await pause(); await page.waitForTimeout(500);
  await page.evaluate(() => {
    const P = window.__planet;
    window.__dg = { P, step0: P.step_, out: [] };
    window.__dg.take = () => { const P = __dg.P, R = window.__roamers && __roamers.get(P), q = P.animals.find(a => a.id === 51);
      __dg.out.push({ s: P.step_ - __dg.step0, step_: P.step_, year: +P.year.toFixed(4), rs: Array.from(P.rs), n: P.animals.length, towns: (P.settlements || []).length,
        p51: q ? { learning: q.learning ? { id: q.learning.id, prog: +q.learning.prog.toFixed(6) } : null, skills: Object.keys(q.skills).sort() } : null,
        roamer: R ? { visits: R.visits, k: R.patch ? R.patch.k : null, t: R.patch ? +R.patch.t.toFixed(4) : null } : null,
        half: !!P._half }); };
    window.__dg.take();
  });
  if (MODE === 'run') {
    for (let c = 500; c <= TOP; c += 500) await page.evaluate(c => { const n = c - (__dg.P.step_ - __dg.step0); if (n > 0) window.__runSteps(n); __dg.take(); }, c);
  } else {
    await page.evaluate(x => { const b = document.querySelector(`.fr-speed [data-x="${x}"]`); if (b) b.click(); }, SPEED);
    await page.evaluate(top => { const D = window.__dg; D.next = 500;
      const f = () => { const s = D.P.step_ - D.step0; if (!D.P._half && s >= D.next) { D.take(); while (D.next <= s) D.next += 500; } if (s < top) requestAnimationFrame(f); else D.done = true; };
      requestAnimationFrame(f); }, TOP);
    await page.evaluate(() => { const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') !== 'true') pl.click(); });
    await page.waitForFunction(() => window.__dg.done, null, { timeout: 1200000, polling: 1000 });
    await pause();
  }
  const out = await page.evaluate(() => __dg.out);
  for (const d of out) log('DIGEST ' + JSON.stringify(d));
  log('COUNTS ' + out.map(d => d.s).join(','));
  log('page errors ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''));
  const ok = out.length > 1 && !errs.length; return { passed: ok ? 1 : 0, failed: ok ? 0 : 1 };
};
