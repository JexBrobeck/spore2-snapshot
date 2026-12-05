// CONTINUE-001 (registered, DIR-D153; GPT-6.2 CONTINUE-F01/F02): save → leave → return through the player's own buttons, exact.
// Identity is the complete authoritative save identity Saves.hash(Saves.snapshot()); settings are compared separately.
// Leaving is done twice: a reload of the same page, and closing the page and opening a new one in the same browser context.
// NEG=1 plants a change in one future-determining field the old sampled fingerprint ignored (a town's headcount) after loading; the identity checks must FAIL.
// Run: node tests/run.js --full --pages --only v_continue
module.exports = async (page0, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let passed = 0, failed = 0, page = page0;
  const check = (n, ok, x) => { ok ? passed++ : failed++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  const info = (n, x) => log('INFO ' + n + (x !== undefined ? ' — ' + x : ''));
  const settle = async () => { await s(6000); await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); }); await s(500); };
  const id = () => page.evaluate(() => { const g = Saves.snapshot(); const L = (__planet.ledger && __planet.ledger.e) || [];
    return { hash: Saves.hash(g), settings: JSON.stringify(g.settings || null), year: __planet.year, step: __planet.step_, ledger: Saves.hash({ l: __planet.ledger || null }), ledgerN: L.length, animals: __planet.animals.length, towns: (__planet.settlements || []).length }; });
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
  await page.evaluate(() => document.querySelector('#tabs [data-tab="game"]').click()); await s(400);
  await tap('#svslots [data-sv="save"][data-slot="slot1"]');
  const saved = await page.evaluate(async () => { for (let i = 0; i < 60; i++) { if (/^Saved/.test((document.getElementById('savemsg') || {}).textContent || '')) return true; await new Promise(r => setTimeout(r, 200)); } return false; });
  const inSlot = await page.evaluate(async () => { const r = await __save.idb('readonly', st => st.get('slot1')); if (!r || !r.bytes) return null; const o = await Saves.open(r.bytes); return Saves.hash(o.g); });
  const reopened = await page.evaluate(async () => { const o = await Saves.open(await Saves.encode(Saves.snapshot())); return Saves.hash(o.g); });
  check('Save to slot 1 through the button says Saved, and slot 1 holds this exact world', saved && !!inSlot && inSlot === reopened, `slot ${inSlot} vs this world ${reopened}`);

  const returnAndLoad = async how => {
    const fresh = await id();
    check(`[${how}] the page starts a different world (nothing carried over in memory)`, fresh.hash !== start2.hash, fresh.hash);
    const msg = await page.evaluate(() => (document.getElementById('savemsg') || {}).textContent || '');
    check(`[${how}] the save line says a saved world was found and to tap Load`, /Found/.test(msg) && /Load/.test(msg), msg.slice(0, 120));
    const adv = await page.evaluate(() => (document.getElementById('advicetext') || {}).textContent || '');
    info(`[${how}] KNOWN P3 (PHONE-LAYOUT-002): the Next/advice line on return`, (/Load/.test(adv) ? 'points to Load: ' : 'does NOT point to Load: ') + adv.slice(0, 100));
    await page.evaluate(() => document.querySelector('#tabs [data-tab="game"]').click()); await s(400);
    const L = '#svslots [data-sv="load"][data-slot="slot1"]';
    await page.waitForSelector(L + ':not([disabled])', { timeout: 15000 }).catch(() => {});
    await tap(L);
    const afterFirst = await id(), armed = await page.evaluate(q => document.querySelector(q).textContent, L);
    check(`[${how}] the first Load tap only arms (asks to tap again) and changes nothing`, /Tap again/.test(armed) && afterFirst.hash === fresh.hash, armed);
    await s(800); await tap(L);
    const loaded = await page.evaluate(async () => { for (let i = 0; i < 80; i++) { if (/^Loaded/.test((document.getElementById('savemsg') || {}).textContent || '')) return true; await new Promise(r => setTimeout(r, 200)); } return false; });
    if (process.env.NEG) await page.evaluate(() => { const t = __planet.settlements[0]; t.size = (t.size || 0) + 1; });
    const back = await id();
    check(`[${how}] the second tap loads, and the returned world is exactly the saved one`, loaded && back.hash === start2.hash && back.settings === start2.settings, `${back.hash} vs ${start2.hash}`);
    check(`[${how}] year, step, the whole story, lineages and towns are back`, back.year === start2.year && back.step === start2.step && back.ledger === start2.ledger && back.animals === start2.animals && back.towns === start2.towns, `${back.year}/${back.step}, ${back.ledgerN} entries, ${back.animals} lineages, ${back.towns} towns`);
    const ran2 = await run(N), end2 = await id();
    check(`[${how}] both arms run exactly ${N} steps on`, ran1 === N && ran2 === N, `${ran1} and ${ran2}`);
    check(`[${how}] the future after returning is exactly the future without leaving`, end2.hash === end1.hash && end2.settings === end1.settings, `${end2.hash} vs ${end1.hash}`);
  };

  // leave 1: the same page reloads (Safari reloading a discarded tab)
  await page.reload(); await settle(); await returnAndLoad('reload');
  // leave 2: the page is closed and a new one opened in the same browser (the tab closed, the site reopened)
  /* CONTINUE-F03: tests/serve.js watches only the first page, so the replacement page gets the same watchers here, before it navigates:
     page errors and console errors (same filter) and the same remote-font block. Any error on it fails the suite. PLANT_ERR=1 throws one on purpose. */
  const ctx = page.context(), url = page.url(); await page.close(); page = await ctx.newPage();
  const errs2 = [];
  page.on('pageerror', e => errs2.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) errs2.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await page.goto(url); await settle();
  if (process.env.PLANT_ERR) await page.evaluate(() => { setTimeout(() => { throw new Error('planted replacement-page error (CONTINUE-F03 control)'); }, 0); });
  await returnAndLoad('new page');
  await s(300);
  check('[new page] the replacement page raised no page or console errors', errs2.length === 0, errs2.length ? errs2.slice(0, 3).join(' | ') : 'none');
  return { passed, failed };
};
