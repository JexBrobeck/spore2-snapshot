// DIR-D256: classify the S-01.chrome red on a goal banner.
//   W=430 H=932 bun tests/serve.js tests/evidence/layout-shell-002/banner-probe.js
//
// S-01.chrome counted `div.fr-banner.goal` ("Goal reached: A realm") as permanent chrome. The banner system in
// frame.js is one queue: at most one `.fr-banner` is in the DOM, each dismisses after 3.4 s (5.2 s with a Why?),
// and a goal banner is not special-cased. This probe measures that directly instead of inferring it from the
// failure payload: how many banners are ever up at once, and does a goal banner leave on its own.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  await s(3500);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(600);

  /* count banners continuously from inside the page while a goal banner is raised */
  const probe = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const live = () => [...document.querySelectorAll('.fr-banner')].filter(e => e.getClientRects().length);
    let maxAtOnce = 0;
    const seen = [];
    const watch = setInterval(() => { const n = live().length; maxAtOnce = Math.max(maxAtOnce, n);
      const t = live()[0]; const txt = t ? t.textContent.slice(0, 40) : null; if (txt && seen[seen.length - 1] !== txt) seen.push(txt); }, 100);
    window.__banner('Goal reached: probe', 'goal');
    const t0 = performance.now();
    let appeared = false, goneAt = null;
    while (performance.now() - t0 < 9000) { const n = live().length; if (n) appeared = true; if (appeared && !n && goneAt === null) goneAt = Math.round(performance.now() - t0); await w(100); }
    clearInterval(watch);
    return { appeared, goneAt, maxAtOnce, seen: seen.slice(0, 6), classNow: live().map(e => e.className) };
  });

  check('A goal banner is raised by the product banner queue', probe.appeared === true, JSON.stringify(probe));
  check('A goal banner removes itself without a tap', typeof probe.goneAt === 'number', JSON.stringify({ goneAt: probe.goneAt }));
  check('At most one banner is in the DOM at any moment', probe.maxAtOnce <= 1, JSON.stringify({ maxAtOnce: probe.maxAtOnce, seen: probe.seen }));

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
