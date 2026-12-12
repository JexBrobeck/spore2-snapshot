// UX01-F2: every notice and goal whose Why? can say "cause not recorded" or "no clear cause", counted at this SHA through
// the product's own resolver (Goals.subjectOf), its own banner carrier (__banner → Journal) and its own Why? sheet.
// Run: node tests/serve.js tests/v_ux01_f2_causes.js   (realms fixture world: 17 towns, 8 realms, a ledger with founded, plague and learned entries)
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  await page.waitForFunction(() => window.Goals && window.Story && window.__planet, null, { timeout: 60000 });
  await page.waitForTimeout(4000);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'realms.s2w.txt'), 'utf8');
  await page.evaluate(async t => { const o = await Saves.open(t); Saves.apply(o, 'fixture'); }, text);
  await page.waitForTimeout(2500);
  const world = await page.evaluate(() => { const P = window.__planet; return { planet: P.name, year: Math.round(P.year), species: (P.species || []).length, fungi: (P.fungi || []).length, animals: (P.animals || []).length, towns: (P.settlements || []).length, hasSubjectOf: typeof Goals.subjectOf === 'function' }; });
  log('fixture world:', JSON.stringify(world));
  ok(world.species + world.animals > 0 && world.towns > 0, 'the fixture world holds life and towns, so subjects exist to name');
  // every goal, through the product's own resolver and its own sheet
  const rows = await page.evaluate(() => {
    const P = window.__planet, out = [];
    for (const ms of Goals.ALL) {
      const lead = 'Goal reached: ' + ms.name;
      const sub = typeof Goals.subjectOf === 'function' ? Goals.subjectOf(ms, P) : null;
      let ex; try { ex = sub ? Story.show(sub, lead) : Story.showUnrecorded(lead); } catch (e) { ex = { steps: [], none: 'error: ' + e.message }; }
      const steps = ex.steps || [], withEv = steps.filter(s => (s.ev || []).length).length;
      out.push({ id: ms.id, path: ms.path, name: ms.name, sub: sub ? sub.type + ':' + sub.id : null, recorded: !!ex.recorded, steps: steps.length, ev: withEv, none: ex.none || null, title: ex.title || '' });
    }
    return out;
  });
  const withSub = rows.filter(r => r.sub), noSub = rows.filter(r => !r.sub);
  const caused = withSub.filter(r => r.recorded && r.ev > 0), fallback = rows.filter(r => r.none);
  log('goals in total: ' + rows.length + ' | wired to a recorded cause: ' + withSub.length + ' | of those showing the recorded chain: ' + caused.length + ' | showing a fallback: ' + fallback.length);
  log('wired: ' + (withSub.map(r => r.id + '→' + r.sub).join(', ') || 'none in this world'));
  log('fallback: ' + fallback.map(r => r.id).join(', '));
  ok(world.hasSubjectOf, 'the build resolves a goal to a recorded cause where one exists (Goals.subjectOf)');
  ok(withSub.length >= 1, 'at least one goal is wired to the cause the ledger wrote when it happened');
  const firstLife = rows.find(r => r.id === 'c.life');
  log('Goal reached: First life →', JSON.stringify(firstLife));
  ok(!!firstLife && !firstLife.sub && firstLife.none && /cause not recorded/.test(firstLife.none), 'Goal reached: First life keeps the truthful fallback: the ledger holds no entry for the first life');
  ok(caused.length === withSub.length, 'every wired goal shows the recorded chain with its own evidence (' + caused.length + ' of ' + withSub.length + ')');
  ok(noSub.every(r => r.none && /not recorded|No clear cause/.test(r.none)), 'every goal that is not wired keeps the truthful fallback');
  // the notice path end to end: a wired goal banner carries its cause into the Journal, where Why? opens it
  const wired = (withSub[0] || {}).id || 'c.life';
  await page.evaluate(id => { const ms = Goals.ALL.find(x => x.id === id); const sub = typeof Goals.subjectOf === 'function' ? Goals.subjectOf(ms, window.__planet) : null; window.__banner('Goal reached: ' + ms.name, 'goal', sub || null); }, wired);
  await page.waitForTimeout(2200);
  const e2e = await page.evaluate(id => { const ms = Goals.ALL.find(x => x.id === id); const e = (window.__journal().entries || []).find(x => x.text === 'Goal reached: ' + ms.name); if (!e) return { found: false };
    const ex = e.sub ? Story.show(e.sub, e.text) : Story.showUnrecorded(e.text);
    return { found: true, wired: id, sub: e.sub ? e.sub.type + ':' + e.sub.id : null, lid: e.lid, recorded: !!ex.recorded, steps: (ex.steps || []).length, ev: ((ex.steps || []).filter(s => (s.ev || []).length)).length, none: ex.none || null }; }, wired);
  log('goal notice in the Journal:', JSON.stringify(e2e));
  ok(e2e.found, 'the goal notice reaches the Journal');
  ok(!!e2e.sub && e2e.recorded && e2e.ev > 0, 'its Why? in the Journal opens the recorded cause with its evidence, not the fallback');
  // the count that the report quotes: notices with a cause, notices with the fallback
  log('COUNT goals ' + rows.length + ' recorded-cause ' + caused.length + ' fallback ' + (rows.length - caused.length));
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
