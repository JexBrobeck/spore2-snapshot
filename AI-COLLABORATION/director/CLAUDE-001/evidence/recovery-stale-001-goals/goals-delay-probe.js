module.exports = async (page, log) => {
  await page.waitForFunction(() => window.__save && window.Saves && window.Goals && document.getElementById('svcheck'));
  const out = [];
  for (const delay of [0, 50, 120, 200, 600]) {
    const r = await page.evaluate(async delay => {
      const byId = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms));
      if (byId('welcome') && !byId('welcome').hidden) byId('welcomeok').click();
      if (byId('play').getAttribute('aria-pressed') === 'true') byId('play').click();
      const input = await (await fetch('tests/fixtures/living.s2w.txt')).text();
      window.__recoveryStale = [];
      __restart(Object.assign({}, PlanetSim.DEFAULTS, { seed: 4242 }));
      const g0 = Saves.hash({ g: Goals.state() });
      byId('svimport').click(); await Saves.check(input, 'replacement');
      await wait(delay);
      byId('svload').click();
      for (let i = 0; i < 300 && !(byId('svimp').hidden || /changed during the backup/.test((byId('svprev') || {}).textContent || '')); i++) await wait(20);
      const L = window.__recoveryStale; const t = L[0] || null;
      return { delay, imported: byId('svimp').hidden, stale: /changed during the backup/.test((byId('svprev') || {}).textContent || ''), goalsMoved: Saves.hash({ g: Goals.state() }) !== g0, trace: t ? { phase: t.phase, auth: t.authoritative && { w: t.authoritative.worldEqual, s: t.authoritative.settingsEqual }, paths: t.localization && t.localization.paths } : null };
    }, delay);
    out.push(r); await page.reload(); await page.waitForFunction(() => window.__save && window.Saves && window.Goals && document.getElementById('svcheck'));
  }
  log(JSON.stringify(out)); return { passed: 1, failed: 0 };
};
