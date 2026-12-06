'use strict';
/* ST-19 fixture maker. Run on the PRE-FIX build (main c2e1625, no SYSTEM-STEP-ATOMICITY changes):
     cd <pre-fix checkout> && OUT=/abs/path/tests/evidence/system-step-atomicity-001/ssa-old-pending.s2w.txt W=1400 H=850 node tests/serve.js /abs/path/make-old-pending.js
   Two claimed worlds, creative off; step until an attempt leaves a half pending; then move the selection to the OTHER world (the hazard
   the old scheduler mishandled) and export the world as text. The suite (tests/v_ssa_st.js ST-19) loads it in the fixed build. */
module.exports = async (page, log) => {
  await page.waitForFunction(() => window.__test && window.__sys && window.__legend && window.Saves);
  const r = await page.evaluate(async () => {
    const byId = id => document.getElementById(id), S = () => window.__sys().system;
    const pause = () => { if (byId('play').getAttribute('aria-pressed') === 'true') byId('play').click(); };
    const views = v => byId('views').querySelector(`[data-v="${v}"]`).click();
    const sysBtn = a => { window.__legend(); const b = byId('legend').querySelector(`[data-sys="${a}"]`); if (b) b.click(); return !!b; };
    if (byId('welcome') && !byId('welcome').hidden) byId('welcomeok').click();
    pause(); if (window.__sys().creative) byId('creative').click(); window.__grant(20000);
    const home = window.__sys().cur;
    views('system'); for (let k = 0; k < S().bodies.length && S().bodies[window.__sys().sel].claimed; k++) sysBtn('next');
    const second = window.__sys().sel; sysBtn('claim');
    views('system'); for (let k = 0; k < S().bodies.length && window.__sys().sel !== home; k++) sysBtn('next'); sysBtn('go'); pause();
    let pending = false; for (let k = 0; k < 300 && !pending; k++) pending = window.__test.step() === false;
    const owed = S().bodies.map((b, i) => (b.claimed && b.planet && b.planet._half ? i : -1)).filter(i => i >= 0);
    views('system'); for (let k = 0; k < S().bodies.length && window.__sys().sel !== second; k++) sysBtn('next'); sysBtn('go'); pause();
    await Saves.exportWorld();
    return { home, second, pending, owed, cur: window.__sys().cur, t: S().t, text: (window.__lastExport || {}).text || '' };
  });
  log(JSON.stringify(Object.assign({}, r, { text: r.text.length + ' chars' })));
  const ok = r.pending && r.owed.length === 1 && r.cur !== r.owed[0] && r.text.length > 100;
  if (ok && process.env.OUT) require('fs').writeFileSync(process.env.OUT, r.text);
  return { passed: ok ? 1 : 0, failed: ok ? 0 : 1 };
};
