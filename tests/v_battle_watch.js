// BATTLE-WATCH-PURITY-001 (AB-18, DIR-D186): watching a battle writes nothing to the world.
// GPT-6.2's acceptance checks, in order:
//  1. open, partly watch and leave; fully watch; watch again twice (the same historical battle);
//  2. the replay really advances and really completes (through the page's own frame loop);
//  3. whole-world hash, exact energy and planetary RNG unchanged after every exposure;
//  4. fightLog, planet.battles and the defending town's events unchanged;
//  5. after leaving, 48 steps of the watched world match 48 steps of the same world never watched;
//  6. negative control: put the old battleDone() writes back and the purity check must fail.
// Plus: an unmatched replay (fight.matched false) says the recorded result stands, and the card calls the replay illustrative.
'use strict';
module.exports = async (page, log) => {
  let passed = 0, failed = 0;
  const check = (name, ok, details) => { ok ? passed++ : failed++; log((ok ? 'PASS ' : 'FAIL ') + name + (details !== undefined ? ' — ' + JSON.stringify(details) : '')); };
  await page.waitForFunction(() => window.__save && window.__sys && window.__runSteps && window.__watchFight, null, { timeout: 60000 });

  /* Load the war-torn fixture, paused, and step whole years until the fight log holds a battle whose two settlements both still stand.
     The number of steps is returned so the control world can be brought to the same moment. */
  const prepare = (steps) => page.evaluate(async (steps) => {
    const q = s => document.querySelector(s);
    q('#welcomeok')?.click();
    q('#views [data-v="surface"]').click();
    if (q('#play').getAttribute('aria-pressed') === 'true') q('#play').click();
    Saves.apply(await Saves.open(await fetch('/tests/fixtures/wartorn.s2w.txt').then(r => r.text())), 'battle watch purity');
    if (q('#play').getAttribute('aria-pressed') === 'true') q('#play').click();
    const P = () => window.__planet;
    const usable = () => (P().fightLog || []).slice().reverse().find(f => P().settlements.some(s => s.id === f.x) && P().settlements.some(s => s.id === f.y));
    let n = 0;
    if (steps == null) { while (!usable() && n < 48 * 40) { __runSteps(48); n += 48; } }
    else { __runSteps(steps); n = steps; }
    const f = usable();
    return { steps: n, id: f ? f.id : null, kinds: f ? f.kind : null };
  }, steps);

  const state = (fid) => page.evaluate((fid) => {
    const P = window.__planet, f = (P.fightLog || []).find(e => e.id === fid), Y = f && P.settlements.find(s => s.id === f.y);
    return { world: Saves.hash({ x: P.snapshot() }), rng: Saves.hash({ x: P.rs }), energy: __sys().bank,
      fightLog: JSON.stringify(P.fightLog || []), battles: JSON.stringify(P.battles || null), events: JSON.stringify(Y ? Y.events : null), year: P.year };
  }, fid);
  const same = (a, b) => a.world === b.world && a.rng === b.rng && a.energy === b.energy && a.fightLog === b.fightLog && a.battles === b.battles && a.events === b.events && a.year === b.year;
  const diff = (a, b) => Object.keys(a).filter(k => a[k] !== b[k]);

  /* one exposure: open the battle (or press Watch again), let the page's frame loop run it, then leave by the card's own button */
  /* BW-OPT (AUD-D235): playback mode per exposure, set through the player's own #fast button and its handler (setSpeed: x16 clock, and the
     battle frame loop's 6x instead of 2.5x). 'normal' is established explicitly, never inherited; after every exposure the speed in effect
     before it is restored through the same button and verified. */
  const setPlayback = mode => page.evaluate(mode => {
    const b = document.getElementById('fast'), on = () => b.getAttribute('aria-pressed') === 'true';
    if ((mode === 'fast') !== on()) b.click();
    return { mode, pressed: on(), speed: window.__speed() };
  }, mode);
  const expose = async (fid, how, mode = 'normal') => {
    const speedBefore = await page.evaluate(() => window.__speed());
    const playback = await setPlayback(mode);
    if (how === 'again') await page.waitForSelector('#legend [data-rewatch]', { state: 'attached', timeout: 10000 }); /* the finished card offers Watch again on its next refresh */
    /* PG-A02: each exposure must start a NEW replay. Remember the battle object in hand, trigger, and require a different, unfinished one at time ~0.
       Planted controls (EP only, never in a tier): BW_PLANT=stale skips the Watch again press, so a finished battle is still in hand and must not pass;
       BW_PLANT=frozen stops the battle clock, so the watchdog must end the wait within its stall interval;
       BW_PLANT=frozen-fast freezes only the fast-forward repeats, which must not earn completion either. */
    const plant = process.env.BW_PLANT || '';
    const fresh = await page.evaluate(({ fid, how, plant }) => {
      const prev = (typeof fight !== 'undefined' && fight) ? fight.B : null;
      if (how === 'again') { if (plant !== 'stale') document.querySelector('#legend [data-rewatch]').click(); } else window.__watchFight(fid);
      const B = fight && fight.B;
      if ((plant === 'frozen' && how !== 'partial') || (plant === 'frozen-fast' && how === 'again')) { /* frozen-fast: only the fast-forward repeats get a frozen clock */ window.__bwStepReal = window.__bwStepReal || Battle.step; Battle.step = () => {}; }
      return { isNew: !!B && B !== prev, unfinished: !!B && !B.over, t: B ? B.time : null };
    }, { fid, how, plant });
    fresh.ok = fresh.isNew && fresh.unfinished && fresh.t != null && fresh.t < 1;
    await page.evaluate(() => { const d = window.__bwDiag = { frames: 0, maxGap: 0, last: performance.now(), start: performance.now() }; (function f() { const n = performance.now(); d.maxGap = Math.max(d.maxGap, n - d.last); d.last = n; d.frames++; if (window.__bwDiag === d) requestAnimationFrame(f); })(); });
    const t0 = await page.evaluate(() => ({ t: fight.B.time || 0, live: fight.B.S.map(s => s.x + ',' + s.y).join(';') }));
    const wait = { end: null, ms: 0 };
    try {
    if (how === 'partial') await new Promise(r => setTimeout(r, 1500));
    else {
      /* BW-WAIT-001: wait on the battle's own clock, not a fixed wall time. A replay may legally run to Battle.T.maxTime (900 battle-seconds,
         360 s of wall time at the watch speed); measured replays ran 234–300+ battle-seconds, so the old 120 s wall wait sat at the edge.
         Keep waiting while battle time advances; stop if it stalls for 15 s (a hang) or passes maxTime without ending. The pass condition is unchanged. */
      /* PG-A01: also an absolute wall ceiling (600 s: maxTime at the watch speed is 360 s), so a clock that creeps but never ends cannot hold the runner. */
      const maxT = await page.evaluate(() => Battle.T.maxTime);
      let lastT = -1; const began = Date.now(); let movedAt = began;
      for (;;) {
        const now = await page.evaluate(() => ({ over: !!(fight && fight.B.over && fight.done), t: fight ? fight.B.time : 0 }));
        if (now.over) { wait.end = 'over'; break; }
        if (now.t > lastT) { lastT = now.t; movedAt = Date.now(); }
        if (Date.now() - movedAt > 15000) { wait.end = 'stall'; break; }
        if (now.t > maxT + 5) { wait.end = 'past-maxTime'; break; }
        if (Date.now() - began > 600000) { wait.end = 'wall-ceiling'; break; }
        await new Promise(r => setTimeout(r, 500));
      }
      wait.ms = Date.now() - began;
    }
    const seen = await page.evaluate((t0) => ({ t: fight.B.time, nS: fight.B.S.length, rewatch: !!document.querySelector('#legend [data-rewatch]'), view: __sys().view, moved: fight.B.S.map(s => s.x + ',' + s.y).join(';') !== t0.live, over: !!fight.B.over, done: !!fight.done, shown: !!fight.shown, matched: fight.matched,
      card: document.querySelector('#legend').textContent, diag: (() => { const d = window.__bwDiag || {}; const st = {}; for (const u of fight.B.S) st[u.state] = (st[u.state] || 0) + 1; return { simTime: Math.round(fight.B.time), states: st, broke: fight.B.broke, pursuitLeft: Math.round(fight.B.pursuitLeft), frames: d.frames, maxGapMs: Math.round(d.maxGap || 0), wallMs: Math.round(performance.now() - (d.start || 0)), vis: document.visibilityState, playing: (__sys() || {}).playing, view: __sys().view, fast: typeof fastOn !== 'undefined' ? fastOn : null }; })() }), t0);
    seen.fresh = fresh; seen.wait = wait; seen.playback = playback;
    return seen;
    } finally {
      /* PG-A03: stop the diagnostic frame callback on every path, success or failure */
      await page.evaluate(() => { window.__bwDiag = null; if (window.__bwStepReal) { Battle.step = window.__bwStepReal; delete window.__bwStepReal; } }).catch(() => {});
      /* BW-OPT-03: back to the speed in effect before this exposure, through the same button, and verified */
      playback.fastDuring = await page.evaluate(() => typeof fastOn !== 'undefined' ? fastOn : null).catch(() => null);
      const back = await page.evaluate(sb => { const b = document.getElementById('fast'); if ((window.__speed() > 1) !== (sb > 1)) b.click(); return window.__speed(); }, speedBefore).catch(() => null);
      playback.restored = back === speedBefore; playback.speedBefore = speedBefore; playback.speedAfter = back;
    }
  };
  const leave = () => page.evaluate(() => { document.querySelector('#legend [data-townback]').click(); });

  // ---- control world: never watched ----
  const c = await prepare(null);
  check('A war-torn world reaches a watchable battle', c.id != null, c);
  if (c.id == null) { log(`${passed} passed, ${failed} failed`); return { passed, failed }; }
  const control = await page.evaluate(() => { __runSteps(48); return Saves.hash({ x: window.__planet.snapshot() }); });

  // ---- observed world: the same moment, watched five ways ----
  const o = await prepare(c.steps);
  check('The observed world reaches the same battle at the same step', o.id === c.id, { control: c, observed: o });
  const fid = o.id, before = await state(fid);

  const partial = await expose(fid, 'partial', 'normal')
  check('Partial watch: the battle view opened and the fighters moved', partial.view === 'battle' && partial.moved, { view: partial.view, moved: partial.moved });
  await leave();
  const s1 = await state(fid);
  check('Partial watch then leaving writes nothing (hash, RNG, energy, fightLog, battles, town events)', same(before, s1), diff(before, s1));

  const full = await expose(fid, 'full', 'normal')
  check('Full watch (ordinary speed, set explicitly): a new replay ran to its end through the frame loop and finished', full.playback.mode === 'normal' && !full.playback.pressed && full.fresh.ok && full.over && full.done && full.shown, { fresh: full.fresh, wait: full.wait, over: full.over, done: full.done, shown: full.shown, diag: full.diag });
  check('The finished card calls the replay a reconstruction that writes nothing', /reconstruction/.test(full.card) && /illustrative/.test(full.card) && /writes nothing/.test(full.card), full.card.slice(-260));
  const s2 = await state(fid);
  check('Full watch writes nothing', same(before, s2), diff(before, s2));

  const agains = [];
  for (const k of [1, 2]) {
    const again = await expose(fid, 'again', 'fast'); agains.push(again) /* BW-OPT: the repeats use the player's fast-forward */
    check(`Watch again ${k} (fast-forward on): a new replay of the same battle runs to its end`, again.fresh.ok && again.over && again.done, { fresh: again.fresh, wait: again.wait, over: again.over, done: again.done, playback: again.playback, diag: again.diag });
    check(`Watch again ${k}: fast-forward really drove the replay, and the speed setting came back afterwards`, again.playback.pressed && again.playback.fastDuring === true && again.playback.restored, again.playback);
    const sk = await state(fid);
    check(`Watch again ${k} writes nothing`, same(before, sk), diff(before, sk));
  }
  await leave();

  /* an unmatched replay keeps the recorded outcome in front of the player */
  const unmatched = await page.evaluate((fid) => { window.__watchFight(fid); fight.matched = false; battleCard(); const t = document.querySelector('#legend').textContent; document.querySelector('#legend [data-townback]').click(); return t; }, fid);
  check('An unmatched replay says the recorded result stands', /recorded result stands/.test(unmatched), unmatched.slice(0, 200));

  const after = await state(fid);
  check('After all exposures: still nothing written', same(before, after), diff(before, after));
  const observed = await page.evaluate(() => { __runSteps(48); return Saves.hash({ x: window.__planet.snapshot() }); });
  check('Watched and never-watched worlds match after 48 more steps', observed === control, { control, observed });

  // ---- negative control: the old writes, put back; the same purity check must now fail ----
  await prepare(c.steps);
  const mb = await state(fid);
  await page.evaluate(() => {
    window.battleDone = function () { if (!fight || fight.done) return; fight.done = true; const r = Battle.record(fight.B), Y = window.__planet.settlements.find(s => s.id === fight.Y); const P = window.__planet, L = P.battles || (P.battles = []);
      L.push({ year: P.year, geo: P.geoYears || 0, name: fight.entry.name || `Battle of ${fight.entry.yn}`, a: r.a, b: r.b, winner: r.winner, leaderFell: r.a.leaderFell || r.b.leaderFell }); if (L.length > 60) L.splice(0, L.length - 60);
      if (Y && Y.events) { Y.events.unshift({ year: P.year, geo: P.geoYears || 0, text: `The battle of ${fight.entry.yn}` }); if (Y.events.length > 12) Y.events.length = 12; } }; /* the pre-AB-18 writes */
  });
  const mut = await expose(fid, 'full', 'normal'); /* BW-OPT-02: the historical-write control stays at ordinary speed */
  await leave();
  const ma = await state(fid);
  check('Negative control: with the old writes restored the replay still completes (ordinary speed)', mut.playback.mode === 'normal' && !mut.playback.pressed && mut.over && mut.done, { over: mut.over, done: mut.done, playback: mut.playback });
  check('Negative control: the purity check catches the old writes', !same(mb, ma) && diff(mb, ma).includes('battles'), diff(mb, ma));

  log('BW-OPT exposures: ' + JSON.stringify([['partial', partial], ['full', full], ['again1', agains[0]], ['again2', agains[1]], ['mut', mut]].map(([n, x]) => ({ n, mode: x.playback.mode, fast: x.playback.fastDuring, ms: x.wait ? x.wait.ms : null }))));
  log(`${passed} passed, ${failed} failed`);
  return { passed, failed };
};
