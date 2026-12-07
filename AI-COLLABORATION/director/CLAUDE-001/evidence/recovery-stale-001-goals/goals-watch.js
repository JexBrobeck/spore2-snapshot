module.exports = async (page, log) => {
  await page.waitForFunction(() => window.__test && window.__sys && window.__legend && window.Saves && window.Goals);
  const r = await page.evaluate(async () => {
    const byId = id => document.getElementById(id), S = () => window.__sys().system, wait = ms => new Promise(r => setTimeout(r, ms));
    const pause = () => { if (byId('play').getAttribute('aria-pressed') === 'true') byId('play').click(); };
    const views = v => byId('views').querySelector(`[data-v="${v}"]`).click();
    const sysBtn = a => { window.__legend(); const b = byId('legend').querySelector(`[data-sys="${a}"]`); if (b) b.click(); };
    if (byId('welcome') && !byId('welcome').hidden) byId('welcomeok').click();
    pause(); if (window.__sys().creative) byId('creative').click(); window.__grant(20000);
    const home = window.__sys().cur;
    views('system'); for (let k = 0; k < 9 && S().bodies[window.__sys().sel].claimed; k++) sysBtn('next'); const other = window.__sys().sel; sysBtn('claim');
    views('system'); for (let k = 0; k < 9 && window.__sys().sel !== home; k++) sysBtn('next'); sysBtn('go'); pause();
    for (let k = 0; k < 300; k++) if (window.__test.step() === false) break;
    const H = () => Saves.hash({ g: Goals.state() }), sp = () => window.__speed();
    const out = []; views('system'); for (let k = 0; k < 9 && window.__sys().sel !== other; k++) sysBtn('next'); sysBtn('go'); pause();
    const t0 = performance.now(); let last = H(); out.push([0, last.slice(0, 8), sp()]);
    for (let i = 0; i < 24; i++) { await wait(250); const h = H(); if (h !== last) { out.push([Math.round(performance.now() - t0), h.slice(0, 8), sp(), JSON.stringify(Goals.state()).slice(0, 200)]); last = h; } }
    return { home, other, changes: out };
  });
  log(JSON.stringify(r)); return { passed: 1, failed: 0 };
};
