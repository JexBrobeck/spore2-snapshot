module.exports = async (page, log) => {
  const mode = process.env.QA_WORKER || 'normal';
  await page.waitForFunction(() => Number.isFinite(window.__sys?.()?.frame));
  const bytes = await page.evaluate(async () => {
    const { buildPixels } = await import('/vis3d-geo.js');
    const p = __planet, P = { W: p.W, H: p.H, p: { seed: p.p.seed } };
    for (const name of ['elev', 'ice', 'flow', 'plank', 'biome']) P[name] = p[name];
    const worker = new Worker('/vis3d-geo-worker.js', { type: 'module' });
    const biomes = PlanetSim.BIOMES.map(b => b?.color ? { color: [...b.color] } : null);
    try {
      const rows = [];
      for (const width of [512, 640, 768]) {
        const height = width / 2, key = 'probe-' + width;
        const expected = buildPixels(P, biomes, width, height, { detail: true });
        const reply = (await new Promise((resolve, reject) => {
          worker.onmessage = resolve;
          worker.onerror = reject;
          worker.postMessage({ id: width, key, P, biomes, width, height });
        })).data;
        const actual = new Uint8ClampedArray(reply.pixels);
        rows.push({ width, height, bytes: actual.length,
          ok: reply.ok && reply.id === width && reply.key === key &&
            actual.length === expected.pixels.length && expected.pixels.every((b, i) => b === actual[i]) &&
            JSON.stringify(reply.summary) === JSON.stringify(expected.summary) });
      }
      return { ok: rows.every(row => row.ok), rows };
    } finally { worker.terminate(); }
  });
  if (mode === 'error') await page.route('**/vis3d-geo-worker.js', route => route.abort());
  await page.evaluate(mode => {
    if (mode === 'absent') window.Worker = undefined;
    if (playing) document.getElementById('play').click();
    setView('globe');
  }, mode);
  await page.click('#btn3d');
  const ready = await page.waitForFunction(mode => {
    const geo = __vis3d.geo();
    if (!geo || !__vis3d.active()) return false;
    return mode === 'normal' ? geo.build.mode === 'worker' :
      mode === 'error' ? !!geo.error && !geo.worker : geo.build.mode === 'sync' && !geo.worker;
  }, mode, { timeout: 12000 }).then(() => true, () => false);
  const geo = await page.evaluate(() => __vis3d.geo());
  console.log('QA_WORKER', JSON.stringify({ mode, bytes, ready, geo }));
  let pass = 0, fail = 0;
  const check = (name, ok) => { if (ok) pass++; else fail++; log((ok ? 'PASS ' : 'FAIL ') + name); };
  check('Worker bytes equal synchronous bytes', bytes.ok);
  check('Expected worker or fallback mode reached', ready);
  if (mode === 'normal' && ready) {
    const replacement = await page.evaluate(async () => {
      const { fingerprint } = await import('/vis3d-geo.js');
      const before = { fingerprint: fingerprint(__planet), geo: __vis3d.geo(), seed: __planet.p.seed };
      const saved = __save.snapshotGame();
      const terrain = saved.system.bodies[saved.cur].planet;
      terrain.elev[0] += 500;
      __save.restoreGame(saved);
      setView('globe');
      return { before, nextFingerprint: fingerprint(__planet), seed: __planet.p.seed };
    });
    await page.waitForTimeout(2200);
    const after = await page.evaluate(() => __vis3d.geo());
    console.log('QA_REPLACEMENT', JSON.stringify({ ...replacement, after }));
    check('Same-seed changed geography is rebuilt', replacement.seed === replacement.before.seed &&
      replacement.nextFingerprint !== replacement.before.fingerprint && after.build.builds > replacement.before.geo.build.builds);
  }
  log(pass + ' passed, ' + fail + ' failed');
};
