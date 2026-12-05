// DANGER-GUARD-001 (EX-G01, DIR-D180): a [data-danger] control asks every time, not only the first time.
//  1. the first tap on New planet asks, and Cancel keeps the world;
//  2. confirming replaces the world;
//  3. a second tap on New planet (same page, no reload) asks again, and Cancel keeps the new world;
//  4. the same holds for New solar system.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  await s(6000);
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  const seed = () => page.evaluate(() => window.__planet && window.__planet.p.seed);
  const asking = () => page.evaluate(() => { const m = document.querySelector('[role="dialog"][aria-modal="true"]'); return !!(m && !m.hidden && m.querySelector('[data-cf="yes"]')); });
  const tap = id => page.evaluate(id => document.getElementById(id).click(), id);
  const answer = yes => page.evaluate(yes => document.querySelector(`[role="dialog"] [data-cf="${yes ? 'yes' : 'no'}"]`).click(), yes);
  const marked = id => page.evaluate(id => document.getElementById(id).hasAttribute('data-danger'), id);

  for (const id of ['newp', 'newsys']) {
    const before = await seed();
    await tap(id); await s(200);
    check(`${id}: first tap asks`, await asking());
    await answer(false); await s(300);
    check(`${id}: Cancel keeps the world`, (await seed()) === before, before);
    await tap(id); await s(200);
    check(`${id}: asks again after Cancel`, await asking());
    await answer(true); await s(4000);
    const after = await page.evaluate(() => window.__planet && window.__planet.p.seed);
    check(`${id}: confirming acts (the world is replaced)`, after != null && after !== before, `${before} → ${after}`);
    await s(500);
    check(`${id}: still guarded after a confirmed action`, await marked(id));
    const kept = await seed();
    await tap(id); await s(200);
    const asked = await asking();
    check(`${id}: the next tap after a confirmed action asks again`, asked);
    if (asked) await answer(false); else await s(4000);
    await s(300);
    check(`${id}: and the world is still the one confirmed`, (await seed()) === kept, `${kept} → ${await seed()}`);
  }
  log(`${pass} passed, ${fail} failed`);
  return { passed: pass, failed: fail };
};
