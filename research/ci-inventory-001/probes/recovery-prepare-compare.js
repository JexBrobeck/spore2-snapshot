/* CI-INVENTORY-001 — CI-RECOVERY-001: original preparation against a genuinely settled preparation.
 *
 * Run through the registered runner, which is not modified:
 *   W=1400 H=850 node tests/serve.js research/ci-inventory-001/probes/recovery-prepare-compare.js
 *   W=400  H=850 node tests/serve.js research/ci-inventory-001/probes/recovery-prepare-compare.js
 *
 * The probe makes no assertion and changes no product code. It records, for each preparation:
 * pause state before and after the restart, the goals record, the current-planet memory entry, the
 * world identity, the complete settings identity, the half-step state, the bank, the year and the
 * settings timeline after the restart.
 *
 * It does NOT claim that a delay proves stability. It measures whether the identity is still moving,
 * and reports the number of samples it needed, so a timer that skips a check shows up as a longer or
 * failed settle rather than as a pass.
 */
'use strict';

module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  await s(4000);

  const readout = () => page.evaluate(async () => {
    const hash = window.Saves.hash;
    const goalsOf = () => (window.Goals ? Goals.state() : null);
    const settingsOf = () => ({ goals: goalsOf(), speed: window.__speed ? window.__speed() : 1, player: (() => { try { return localStorage.getItem('spore2.player') || ''; } catch (e) { return ''; } })() });
    const p = window.__planet;
    const g = settingsOf();
    return {
      at: Math.round(performance.now()),
      world: hash(window.Saves.snapshot()),
      settings: hash({ captureSettings: g }),
      goalsMemKeys: g.goals && g.goals.mem ? Object.keys(g.goals.mem).sort() : null,
      goalsDone: g.goals ? Object.keys(g.goals.done).length : null,
      play: document.getElementById('play').getAttribute('aria-pressed'),
      half: p && typeof p.half === 'number' ? p.half : null,
      year: p ? Math.round(p.year) : null,
      bank: p ? p.bank : null,
      solar: p && p.p ? p.p.solar : null
    };
  });

  /* 1. pause state, then the restart, then a timeline of the identity every 100 ms for 3 s */
  const before = await readout();
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); if (document.getElementById('play').getAttribute('aria-pressed') === 'true') document.getElementById('play').click(); });
  await s(600);
  const paused = await readout();
  log('BEFORE ' + JSON.stringify({ before, paused }));

  await page.evaluate(() => { __restart(Object.assign({}, PlanetSim.DEFAULTS, { seed: 4242 })); });
  const timeline = [];
  for (let i = 0; i < 30; i++) { timeline.push(await readout()); await s(100); }
  const goalsSeen = timeline.map(t => (t.goalsMemKeys || []).length);
  const settingsSeen = timeline.map(t => t.settings);
  const worldSeen = timeline.map(t => t.world);
  log('TIMELINE ' + JSON.stringify({
    samples: timeline.length, everyMs: 100,
    goalsMemKeyCounts: goalsSeen,
    settingsChanges: settingsSeen.reduce((n, v, i) => n + (i && v !== settingsSeen[i - 1] ? 1 : 0), 0),
    worldChanges: worldSeen.reduce((n, v, i) => n + (i && v !== worldSeen[i - 1] ? 1 : 0), 0),
    halfValues: Array.from(new Set(timeline.map(t => t.half))),
    playValues: Array.from(new Set(timeline.map(t => t.play)))
  }));

  /* 2. the original preparation: restart and read at once (this is what the test's prepare does) */
  const original = [];
  for (let run = 0; run < 3; run++) {
    const seed = 700 + run;
    const first = await page.evaluate(async seed => {
      __restart(Object.assign({}, PlanetSim.DEFAULTS, { seed }));
      const hash = window.Saves.hash;
      const g = { goals: Goals.state(), speed: window.__speed ? window.__speed() : 1, player: '' };
      return { world: hash(window.Saves.snapshot()), settings: hash({ captureSettings: g }), memKeys: Object.keys(g.goals.mem || {}).sort(), at: Math.round(performance.now()) };
    }, seed);
    await s(600);
    const second = await readout();
    original.push({ seed, first, second, settingsMoved: first.settings !== second.settings, worldMoved: first.world !== second.world });
  }
  log('ORIGINAL ' + JSON.stringify(original));

  /* 3. the settled preparation: pause first, then require the identity to stop moving */
  const settled = [];
  for (let run = 0; run < 3; run++) {
    const seed = 800 + run;
    await page.evaluate(seed => { __restart(Object.assign({}, PlanetSim.DEFAULTS, { seed })); }, seed);
    const pause = [];
    for (let i = 0; i < 4; i++) { pause.push(await readout()); await s(400); }
    let waited = 0, attempts = 0, stabilised = false, last = await readout();
    while (attempts < 8) {
      attempts++;
      await s(2200);              /* longer than the 2 s goals timer */
      waited += 2200;
      const now = await readout();
      if (now.settings === last.settings && now.world === last.world) { stabilised = true; break; }
      last = now;
    }
    const final = await readout();
    settled.push({
      seed, pauseReadouts: pause.map(p => ({ play: p.play, half: p.half, step: p.year, bank: p.bank })),
      attempts, waitedMs: waited, stabilised,
      settingsStable: stabilised, worldStable: final.world === last.world,
      goalsMemKeys: final.goalsMemKeys, final
    });
  }
  log('SETTLED ' + JSON.stringify(settled));

  log('SUMMARY ' + JSON.stringify({
    originalRuns: original.length, originalSettingsMoved: original.filter(o => o.settingsMoved).length,
    settledRuns: settled.length, settledStable: settled.filter(o => o.stabilised).length,
    note: 'a settle is accepted only when two reads more than 2.2 s apart agree; the probe reports attempts and elapsed time, it does not assume a fixed delay is enough'
  }));
  return { passed: 0, failed: 0 };
};
