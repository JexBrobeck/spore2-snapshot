// P-M1 r3 row 5a (corrected probe; the r2 probe never pressed Play, so Close-up and Cells did not animate: loop.js:51-54 animate them only while playing, and loop.js:47 idles the planet's clock in those views)
// P-M1 r2 row 5a (WPQ-N02 prospective interpretation, DIR-D387): a wall-clock long watch through the page's own frame loop.
// Mature pair: control (never watched) and watched (Close-up 120 s, Cells 120 s, one Why? card), same fixture, same page, paused.
// War-torn pair: control and watched (a battle replay to its end via the frame loop), selected exactly as v_battle_watch selects it.
// Identity: whole save Saves.hash(Saves.snapshot()), world Saves.hash({x: snapshot}), RNG Saves.hash({x: rs}), step_.
// Planted controls: PLANT=rng, the watched mature session advances the planetary RNG once in Close-up, and the mature identity and
// continuation checks must FAIL. PLANT=battle (GPT-R55-F2), the pre-AB-18 battleDone() writes are restored in the page before
// the war-torn replay, and the replay identity check must FAIL on whole and world.
'use strict';
module.exports = async (page, log) => {
  let passed = 0, failed = 0;
  const check = (n, ok, d) => { ok ? passed++ : failed++; log((ok ? 'PASS ' : 'FAIL ') + n + (d !== undefined ? ' — ' + JSON.stringify(d) : '')); };
  const PLANT = process.env.PLANT || '';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await page.waitForFunction(() => window.__save && window.__sys && window.__runSteps && window.Cells && window.CloseUp && window.__watchFight, null, { timeout: 60000 });
  /* P-M1 r4 adaptation (CLAUDE-R275): the successor auto-loads the newest save on every page load. The probe applies its own
     fixture, so it first waits for that boot scan to settle (Saves.holding() false on an empty store). At 9662134 holding()
     does not exist, so the wait resolves at once. No oracle is changed: this only orders the probe after the page's own boot. */
  const bootSettled = await page.waitForFunction(() => !window.Saves || !window.Saves.holding || window.Saves.holding() === false, null, { timeout: 30000 }).then(() => true, () => false);
  const ident = () => page.evaluate(() => ({ whole: Saves.hash(Saves.snapshot()), world: Saves.hash({ x: __planet.snapshot() }), rng: Saves.hash({ x: __planet.rs }), step: __planet.step_, year: __planet.year }));
  const load = fx => page.evaluate(async fx => {
    const q = s => document.querySelector(s);
    q('#welcomeok')?.click(); q('#views [data-v="surface"]').click();
    if (q('#play').getAttribute('aria-pressed') === 'true') q('#play').click();
    const acc = Saves.apply(await Saves.open(await fetch('/tests/fixtures/' + fx + '.s2w.txt').then(r => r.text())), 'm1 long watch');
    if (acc === false) throw new Error('the page refused the fixture apply');
    if (q('#play').getAttribute('aria-pressed') === 'true') q('#play').click();
    return q('#play').getAttribute('aria-pressed');
  }, fx);
  const view = v => page.evaluate(v => document.querySelector('#views [data-v="' + v + '"]').click(), v);
  const play = on => page.evaluate(on => { const b = document.querySelector('#play'); if ((b.getAttribute('aria-pressed') === 'true') !== on) b.click(); return b.getAttribute('aria-pressed'); }, on);
  const cont = () => page.evaluate(() => { __runSteps(48); return { world: Saves.hash({ x: __planet.snapshot() }), whole: Saves.hash(Saves.snapshot()), step: __planet.step_ }; });

  /* GPT-R78: the empty store is checked, not assumed. Every slot must be empty at this point, because the probe applies
     its own fixture and the successor would otherwise have opened the newest save itself. */
  const records = await page.evaluate(async () => { try { let n = 0; for (const s of ['slot1', 'slot2', 'slot3', 'auto', 'import-backup', 'manual']) { const r = await window.__save.idb('readonly', st => st.get(s)); if (r) n++; } return n; } catch (e) { return 'error'; } });
  check('Boot settled and the store is empty before the probe applies its fixture (the successor auto-loads on page load)', bootSettled && records === 0, { settled: bootSettled, records });

  // ---- mature pair ----
  await load('mature'); const cA = await ident(); const cEnd = await cont();
  await load('mature'); const wA = await ident();
  check('Mature pair starts from the same identity', JSON.stringify(cA) === JSON.stringify(wA), { control: cA, watched: wA });
  await view('close');
  const close0 = await page.evaluate(() => { const p = __sys().patch; return p ? p.agents.map(a => Math.round(a.x) + ',' + Math.round(a.y)).join(';') : ''; });
  await play(true);   // the views animate only while playing; the planet waits in them (loop.js:47)
  if (PLANT === 'rng') await page.evaluate(() => __planet.rand());   // planted: one RNG draw while watching
  await sleep(120000);
  const close1 = await page.evaluate(() => { const p = __sys().patch; return { pos: p ? p.agents.map(a => Math.round(a.x) + ',' + Math.round(a.y)).join(';') : '', n: p ? p.agents.length : 0, playing: __sys().playing }; });
  check('Close-up animated for 120 s of wall clock (agents moved)', close1.n > 0 && close1.pos !== close0, { agents: close1.n });
  await play(false); await view('surface'); await view('cells'); await play(true);
  const cells0 = await page.evaluate(() => window.__stage ? window.__stage.t : null);
  await sleep(120000);
  const cells1 = await page.evaluate(() => window.__stage ? window.__stage.t : null);
  check('Cells animated for 120 s of wall clock (stage time advanced)', cells0 != null && cells1 > cells0, { from: cells0, to: cells1 });
  await play(false); await view('surface');
  const why = await page.evaluate(async () => {
    const b = document.querySelector('[data-why], .fr-why, .ls-why'); if (!b) return { found: false };
    b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.click(); await new Promise(r => setTimeout(r, 800));
    const ov = document.querySelector('.st-why'), opened = !!ov && !ov.hidden;
    document.querySelector('.st-why .st-close')?.click(); await new Promise(r => setTimeout(r, 300));
    return { found: true, opened, closed: !ov || ov.hidden };
  });
  check('One Why? card opened and closed', why.found && why.opened && why.closed, why);   // GPT-R55-F2: both asserted
  const wB = await ident();
  check('Watching (mature) leaves whole save, world, RNG and step unchanged', JSON.stringify(wA) === JSON.stringify(wB), { before: wA, after: wB });
  const wEnd = await cont();
  check('Mature: watched 48-step continuation equals the never-watched one', JSON.stringify(cEnd) === JSON.stringify(wEnd), { control: cEnd, watched: wEnd });

  // ---- war-torn pair (battle selection as v_battle_watch) ----
  const prepare = steps => page.evaluate(steps => {
    const P = () => window.__planet;
    const usable = () => (P().fightLog || []).slice().reverse().find(f => P().settlements.some(s => s.id === f.x) && P().settlements.some(s => s.id === f.y));
    let n = 0; if (steps == null) { while (!usable() && n < 48 * 40) { __runSteps(48); n += 48; } } else { __runSteps(steps); n = steps; }
    const f = usable(); return { steps: n, id: f ? f.id : null };
  }, steps);
  await load('wartorn'); const c = await prepare(null); const cB = await ident(); const cBEnd = await cont();
  await load('wartorn'); const o = await prepare(c.steps); const oB = await ident();
  check('War-torn pair reaches the same battle from the same identity', c.id != null && o.id === c.id && JSON.stringify(cB) === JSON.stringify(oB), { control: c, watched: o });
  if (c.id != null) {
    if (PLANT === 'battle') await page.evaluate(() => {   /* v_battle_watch.js's negative control, verbatim: the pre-AB-18 writes */
      window.battleDone = function () { if (!fight || fight.done) return; fight.done = true; const r = Battle.record(fight.B), Y = window.__planet.settlements.find(s => s.id === fight.Y); const P = window.__planet, L = P.battles || (P.battles = []);
        L.push({ year: P.year, geo: P.geoYears || 0, name: fight.entry.name || `Battle of ${fight.entry.yn}`, a: r.a, b: r.b, winner: r.winner, leaderFell: r.a.leaderFell || r.b.leaderFell }); if (L.length > 60) L.splice(0, L.length - 60);
        if (Y && Y.events) { Y.events.unshift({ year: P.year, geo: P.geoYears || 0, text: `The battle of ${fight.entry.yn}` }); if (Y.events.length > 12) Y.events.length = 12; } };
    });
    await page.evaluate(id => window.__watchFight(id), o.id);
    const began = Date.now(); let end = null, lastT = -1, movedAt = began;
    for (;;) {
      const s = await page.evaluate(() => ({ over: !!(fight && fight.B.over && fight.done), t: fight ? fight.B.time : 0 }));
      if (s.over) { end = 'over'; break; }
      if (s.t > lastT) { lastT = s.t; movedAt = Date.now(); }
      if (Date.now() - movedAt > 15000) { end = 'stall'; break; }
      if (Date.now() - began > 600000) { end = 'wall-ceiling'; break; }
      await sleep(500);
    }
    check('The battle replay ran to its end through the frame loop', end === 'over', { end, battleTime: Math.round(lastT), wallMs: Date.now() - began });
    await page.evaluate(() => document.querySelector('#legend [data-townback]')?.click());
    const oA = await ident();
    check('Watching the replay leaves whole save, world, RNG and step unchanged', JSON.stringify(oB) === JSON.stringify(oA), { before: oB, after: oA, differs: Object.keys(oB).filter(k => oB[k] !== oA[k]) });
    const oEnd = await cont();
    check('War-torn: watched 48-step continuation equals the never-watched one', JSON.stringify(cBEnd) === JSON.stringify(oEnd), { control: cBEnd, watched: oEnd });
  }
  log(`plant=${PLANT || 'none'}`); log(`${passed} passed, ${failed} failed`);
  return { passed, failed };
};
