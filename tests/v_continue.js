// CONTINUE-001 r2 (registered, DIR-D153; GPT-6.2 CONTINUE-F01/F02; GPT-R68): the branch auto-loads the newest stored save at
// startup, so a returning player gets their world back before any manual Load tap. Identity is the complete authoritative save
// identity of the stored form: Saves.hash of snapshot -> encode -> open, on both sides, so a live snapshot is never compared with a
// stored one (the hash counts shared references, which a stored record cannot keep; that gap is logged, not hidden). Settings are
// compared separately. Leaving is done twice: a reload of the same page, and closing the page and opening a new one in the same
// browser context. The clock is held paused from the first frame, so the world cannot move between the load and the read, and the
// no-memory check reads the page's own world at the moment restoreGame is called. Manual Load stays a separate interaction: the
// first tap arms, the second restores the exact chosen slot. NEG=1 plants a change in one future-determining field (a town's
// headcount) after loading; the identity checks must FAIL. The old oracle's 16 of 18 log at its pin (582647c0) stays as the record
// of the old oracle. Run: node tests/run.js --full --pages --only v_continue
module.exports = async (page0, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let passed = 0, failed = 0, page = page0;
  const check = (n, ok, x) => { ok ? passed++ : failed++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  const info = (n, x) => log('INFO ' + n + (x !== undefined ? ' — ' + x : ''));
  /* GPT-R68: keep the clock paused from the first frame, so nothing moves between the startup load and the read. A play press
     anywhere (the start screen, a restored setting) is put down within one tick. */
  const bootWatch = () => page.addInitScript(() => { let real = null;
    setInterval(() => { const pl = document.getElementById('play'); if (pl && pl.getAttribute('aria-pressed') === 'true') pl.click(); }, 20);
    try { Object.defineProperty(window, '__save', { configurable: true, get: () => real, set: v => { real = v;
      const r = v.restoreGame; v.restoreGame = g => { try { window.__boot = { hash: Saves.hash(Saves.snapshot()), at: Math.round(performance.now()) }; } catch (e) {} return r(g); }; } }); } catch (e) {} });
  const settle = async () => { await page.waitForFunction(() => window.__planet && document.getElementById('play'), null, { timeout: 60000 }).catch(() => {}); await s(6000);
    await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl && pl.getAttribute('aria-pressed') === 'true') pl.click(); }); await s(500); };
  /* the stored-form identity: snapshot -> encode -> open -> hash. Used on both sides of every comparison. */
  const id = () => page.evaluate(async () => { const g = Saves.snapshot(); const L = (__planet.ledger && __planet.ledger.e) || [];
    const round = Saves.hash((await Saves.open(await Saves.encode(g))).g);
    return { hash: round, live: Saves.hash(g), settings: JSON.stringify(g.settings || null), year: __planet.year, step: __planet.step_, ledger: Saves.hash({ l: __planet.ledger || null }), ledgerN: L.length, animals: __planet.animals.length, towns: (__planet.settlements || []).length }; });
  const tap = async sel => { await page.evaluate(q => document.querySelector(q).click(), sel); await s(250); };
  const open = () => page.evaluate(async () => { const o = await Saves.open(await (await fetch('tests/fixtures/realms.s2w.txt')).text()); Saves.apply(o, 'continue'); __runSteps(48 * 2 + 20); });
  const run = n => page.evaluate(n => { const a = __planet.step_; __runSteps(n); return __planet.step_ - a; }, n);
  const N = 48 * 4;

  await settle();
  // arm 1, never leaving
  await open(); const start1 = await id(); const ran1 = await run(N); const end1 = await id();
  // arm 2, the played run
  await open(); const start2 = await id();
  check('Both arms start from exactly the same complete state', start1.hash === start2.hash && start1.settings === start2.settings, `${start1.hash} vs ${start2.hash}`);
  check('The world has a story worth returning to', start2.ledgerN > 0 && start2.towns > 0, `year ${start2.year}, ${start2.ledgerN} story entries, ${start2.towns} towns`);
  info('the live snapshot and its stored form differ in shared references (hash counts them)', start2.live === start2.hash ? 'the same' : `${start2.live} live vs ${start2.hash} stored`);
  await page.evaluate(() => document.querySelector('#tabs [data-tab="game"]').click()); await s(400);
  await tap('#svslots [data-sv="save"][data-slot="slot1"]');
  const saved = await page.evaluate(async () => { for (let i = 0; i < 60; i++) { if (/^Saved/.test((document.getElementById('savemsg') || {}).textContent || '')) return true; await new Promise(r => setTimeout(r, 200)); } return false; });
  const inSlot = await page.evaluate(async () => { const r = await __save.idb('readonly', st => st.get('slot1')); if (!r || !r.bytes) return null; const o = await Saves.open(r.bytes); return Saves.hash(o.g); });
  check('Save to slot 1 through the button says Saved, and slot 1 holds this exact world', saved && !!inSlot && inSlot === start2.hash, `slot ${inSlot} vs this world ${start2.hash}`);

  /* GPT-R68: startup opens the newest stored save by itself, on a reload and on a fresh page in the same browser context.
     The selected slot is the newest record in the store, and the save line must name it. */
  const autoLoaded = async how => {
    const got = await page.waitForFunction(() => /^Loaded/.test((document.getElementById('savemsg') || {}).textContent || ''), null, { timeout: 25000 }).then(() => true).catch(() => false);
    const boot = await page.evaluate(() => window.__boot || null);
    const newest = await page.evaluate(async () => { const rows = []; for (const k of ['slot1', 'slot2', 'slot3', 'auto']) { const r = await __save.idb('readonly', st => st.get(k)); if (r) rows.push([k, (r.meta || {}).when || 0]); }
      rows.sort((a, b) => b[1] - a[1]); return rows[0] ? rows[0][0] : null; });
    const label = newest === 'auto' ? 'Autosave' : newest ? 'Slot ' + newest.slice(4) : 'none';
    const msg = await page.evaluate(() => (document.getElementById('savemsg') || {}).textContent || '');
    check(`[${how}] the page starts a different world, so nothing carried over in memory`, !!boot && boot.hash !== null && boot.hash !== start2.live, boot && `${boot.hash} vs the saved world's live ${start2.live}`);
    const back = await id();
    check(`[${how}] startup opens the newest stored save by itself, before any Load tap`, got && back.hash === start2.hash && back.settings === start2.settings, `${back.hash} vs ${start2.hash}`);
    check(`[${how}] the save line says Loaded and names the selected slot (${label})`, got && /^Loaded/.test(msg) && !!newest && msg.includes(label), msg.slice(0, 140));
    if (process.env.NEG) await page.evaluate(() => { const t = __planet.settlements[0]; t.size = (t.size || 0) + 1; });
    const now = await id();
    check(`[${how}] year, step, the whole story, lineages and towns are back`, now.year === start2.year && now.step === start2.step && now.ledger === start2.ledger && now.animals === start2.animals && now.towns === start2.towns, `${now.year}/${now.step}, ${now.ledgerN} entries, ${now.animals} lineages, ${now.towns} towns`);
    const ran2 = await run(N), end2 = await id();
    check(`[${how}] both arms run exactly ${N} steps on`, ran1 === N && ran2 === N, `${ran1} and ${ran2}`);
    check(`[${how}] the future after returning is exactly the future without leaving`, end2.hash === end1.hash && end2.settings === end1.settings, `${end2.hash} vs ${end1.hash}`);
  };

  // leave 1: the same page reloads (Safari reloading a discarded tab)
  await bootWatch(); await page.reload(); await settle(); await autoLoaded('reload');
  // leave 2: the page is closed and a new one opened in the same browser (the tab closed, the site reopened)
  /* CONTINUE-F03: tests/serve.js watches only the first page, so the replacement page gets the same watchers here, before it navigates:
     page errors and console errors (same filter) and the same remote-font block. Any error on it fails the suite. PLANT_ERR=1 throws one on purpose. */
  const ctx = page.context(), url = page.url(); await page.close(); page = await ctx.newPage();
  const errs2 = [];
  page.on('pageerror', e => errs2.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) errs2.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await bootWatch(); await page.goto(url); await settle();
  if (process.env.PLANT_ERR) await page.evaluate(() => { setTimeout(() => { throw new Error('planted replacement-page error (CONTINUE-F03 control)'); }, 0); });
  await autoLoaded('new page');
  await s(300);
  check('[new page] the replacement page raised no page or console errors', errs2.length === 0, errs2.length ? errs2.slice(0, 3).join(' | ') : 'none');

  /* GPT-R68: manual Load stays a separate interaction. The world is moved on from the saved one, then the first tap only arms
     and the second restores the exact chosen slot. */
  const moved = await run(48), changed = await id();
  check('the world moved on from the saved one before the manual Load', moved === 48 && changed.hash !== start2.hash, `${changed.hash} vs ${start2.hash}`);
  await page.evaluate(() => document.querySelector('#tabs [data-tab="game"]').click()); await s(400);
  const L = '#svslots [data-sv="load"][data-slot="slot1"]';
  await page.waitForSelector(L + ':not([disabled])', { timeout: 15000 }).catch(() => {});
  await tap(L);
  const afterFirst = await id(), armed = await page.evaluate(q => document.querySelector(q).textContent, L);
  check('a manual Load first tap only arms (asks to tap again) and changes nothing', /Tap again/.test(armed) && afterFirst.hash === changed.hash, armed);
  await s(800); await tap(L);
  const loaded = await page.evaluate(async () => { for (let i = 0; i < 80; i++) { if (/^Loaded/.test((document.getElementById('savemsg') || {}).textContent || '')) return true; await new Promise(r => setTimeout(r, 200)); } return false; });
  const back = await id();
  check('the second tap restores the exact chosen slot', loaded && back.hash === start2.hash && back.settings === start2.settings, `${back.hash} vs ${start2.hash}`);
  return { passed, failed };
};
