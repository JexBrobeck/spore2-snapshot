// DIAGNOSTIC ONLY (not an acceptance check; earns no assertion credit): lists structural differences between the opened tree and the live snapshot.
module.exports = async (page, log) => {
  await new Promise(r => setTimeout(r, 6000));
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); });
  const r = await page.evaluate(async () => {
    const o = await Saves.open(await (await fetch('tests/fixtures/realms.s2w.txt')).text()); Saves.apply(o, 'probe'); const g = Saves.snapshot();
    const T = x => JSON.parse(JSON.stringify(Saves.toTree(x)));
    const a = T(o.g), b = T(g), diffs = [];
    const walk = (x, y, p) => { if (diffs.length > 25) return; if (typeof x !== 'object' || x === null || typeof y !== 'object' || y === null) { if (JSON.stringify(x) !== JSON.stringify(y)) diffs.push(p + ': ' + String(JSON.stringify(x)).slice(0, 60) + ' | ' + String(JSON.stringify(y)).slice(0, 60)); return; }
      for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], p + '.' + k); };
    walk(a, b, ''); return diffs;
  });
  r.forEach(d => log(d)); return { passed: 0, failed: 0 }; /* diagnostic: no credit */
};
