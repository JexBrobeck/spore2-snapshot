// Build 59: optional goals. Milestones are noticed by themselves and match the world; rewards are paid once (Normal mode only); goals never change the planet;
// they can be hidden; the Lab experiments and export count; the start screen offers them.
const fs = require('fs'), path = require('path');
const { openTray, closeTray } = require('./trays.js');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + String(x).slice(0, 400) : '')); };
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await s(6000); await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(2500);
  await openTray(page, 'time');
  const chip = await page.evaluate(() => { const c = document.querySelector('.gl-chip'); return c && !c.hidden ? c.innerText.replace(/\s+/g, ' ').trim() : null; });
  check('A Goals chip shows in the status card', /^(Goals |★ )\d+\/24$/.test(chip || ''), chip);
  await closeTray(page);
  // Normal mode, a mature world
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'mature.s2w.txt'), 'utf8');
  await page.evaluate(async t => { const o = await Saves.open(t); Saves.apply(o, 'fixture'); if (__sys().creative) document.getElementById('creative').click(); Goals.reset(true); }, text);
  const b0 = await page.evaluate(() => { Goals.check(); return { done: Object.keys(Goals.state().done), bank: +(document.getElementById('bank').textContent.replace(/[^0-9].*$/, '').replace(/,/g, '') || 0) }; });
  // each reached milestone, checked against the world independently of goals.js
  const truth = await page.evaluate(() => { const P = __planet, s = P.stats || {}; return {
    'c.life': P.species.length + P.animals.length > 0, 'v.settle': P.settlements.length > 0, 'v.city': P.settlements.some(x => x.tier >= 3), 'v.realm': (P.realms || []).length > 0,
    'v.speech': P.animals.some(a => a.skills && a.skills.language), 'e.25': P.species.length + P.fungi.length + P.animals.length >= 25, 'e.flier': P.animals.some(a => a.speed.air > 0),
    'e.brain': P.animals.some(a => a.L.brain >= 3), 'v.wonder': (P.wonders || []).some(w => w.state === 'standing'), 'h.lock': !!P.p.locked }; });
  const wrong = Object.entries(truth).filter(([k, v]) => b0.done.includes(k) !== v);
  check('Every milestone reached (or not) matches the world', b0.done.length > 0 && !wrong.length, `reached ${b0.done.join(',')}; mismatched ${JSON.stringify(wrong)}`);
  log('  reached on the mature world: ' + b0.done.join(', '));
  // rewards: major ones in Normal mode, exactly once
  const pay = await page.evaluate(() => { const st = Goals.state(), majors = Goals.ALL.filter(x => x.major && st.done[x.id]).map(x => x.id), paths = Object.keys(st.paid).filter(k => k.startsWith('path:'));
    return { majors, paid: Object.keys(st.paid), paths }; });
  check('Each major milestone reached is marked paid', pay.majors.every(id => pay.paid.includes(id)), JSON.stringify(pay));
  const again = await page.evaluate(() => { const bank = () => document.getElementById('bank').textContent; const a = bank(); const g = Goals.state(); Goals.load(g); Goals.check(); Goals.check(); return { a, b: bank() }; });
  check('Checking again, or reloading the goal record, pays nothing more', again.a === again.b, JSON.stringify(again));
  // a reward that is due: set up a milestone by hand and watch the bank once
  const due = await page.evaluate(() => { const g = Goals.state(); delete g.done['v.settle']; delete g.paid['v.settle']; g.done['v.city'] = g.done['v.city'] || { y: 0 }; Goals.load(g);
    const n = () => +document.getElementById('bank').textContent.split(' ')[0].replace(/,/g, ''); const a = n(); Goals.check(); const b = n(); Goals.check(); const c = n(); return { a, b, c, minor: !Goals.ALL.find(x => x.id === 'v.settle').major }; });
  check('A minor milestone gives a badge, no energy', due.minor && due.b === due.a && due.c === due.b, JSON.stringify(due));
  const maj = await page.evaluate(() => { const n = () => +document.getElementById('bank').textContent.split(' ')[0].replace(/,/g, ''); const a = n(); const g = Goals.state(); delete g.done['c.biosphere']; delete g.paid['c.biosphere']; Goals.load(g);
    Goals.check(); const b = n(); Goals.check(); const c = n(); return { reached: !!Goals.state().done['c.biosphere'], a, b, c }; });
  check('A major milestone gives its energy once in Normal mode', maj.reached && maj.b - maj.a === 150 && maj.c === maj.b, JSON.stringify(maj));
  const unl = await page.evaluate(() => { document.getElementById('creative').click(); const g = Goals.state(); delete g.done['c.biosphere']; delete g.paid['c.biosphere']; Goals.load(g); Goals.check(); const st = Goals.state();
    const r = { creative: __sys().creative, reached: !!st.done['c.biosphere'], bank: document.getElementById('bank').textContent }; document.getElementById('creative').click(); return r; });
  check('In Unlimited mode goals give badges only', unl.creative && unl.reached && unl.bank === '\u221e', JSON.stringify(unl));
  // goals never change the planet
  const same = await page.evaluate(async t => { const run = async on => { const o = await Saves.open(t); Saves.apply(o, 'fixture'); Goals.reset(on); for (let i = 0; i < 4; i++) { __runSteps(48); Goals.check(); } return Saves.hash({ x: __planet.snapshot() }); };
    const a = await run(true), b = await run(false); return { a, b }; }, text);
  check('Goals on or off, the planet runs exactly the same', same.a === same.b, JSON.stringify(same));
  // hiding
  const hide = await page.evaluate(async () => { Goals.reset(true); Goals.open(); await new Promise(r => setTimeout(r, 150)); const ov = document.querySelector('.gl-why'); const paths = ov.querySelectorAll('.gl-path').length; ov.querySelector('[data-gl="hide"]').click(); await new Promise(r => setTimeout(r, 150));
    const c = document.querySelector('.gl-chip'); const before = Object.keys(Goals.state().done).length; Goals.check(); const after = Object.keys(Goals.state().done).length; return { paths, chipHidden: c.hidden, before, after, sw: document.getElementById('glshow').textContent }; });
  check('The goals panel lists six paths', hide.paths === 6, hide.paths);
  check('Hide goals hides the chip and stops checking', hide.chipHidden && hide.after === hide.before && /hidden/.test(hide.sw), JSON.stringify(hide));
  await page.evaluate(() => Goals.setOn(true));
  // the Lab
  await page.evaluate(() => window.__openLab()); for (let i = 0; i < 40 && !(await page.evaluate(() => !!window.Lab)); i++) await s(250);
  const lab = await page.evaluate(async () => { const r = await Lab.switchOff('predators', 2); const st = Goals.state(); const off = PlanetSim.OFF.predators; const s2 = await Lab.seeds(3, 4); const st2 = Goals.state(); document.getElementById('labclose').click();
    return { r: !!r && r.on.length === r.off.length, flag: !!st.done['x.switch'], off, seeds: !!s2 && !!st2.done['x.seeds'], rows: s2 && s2.a.length }; });
  check('A Lab switch-off runs on copies, restores the switch and counts as a goal', lab.r && lab.flag && lab.off === false, JSON.stringify(lab));
  check('Comparing two seeds in the Lab counts as a goal', lab.seeds, JSON.stringify(lab));
  const exp = await page.evaluate(async () => { window.dispatchEvent(new CustomEvent('spore2:export')); return !!Goals.state().done['x.export']; });
  check('Exporting a world counts as a goal', exp);
  // the record travels with the world
  const keep = await page.evaluate(async () => { const g = Saves.snapshot(), done = Object.keys(Goals.state().done).sort().join(); const b = await Saves.encode(g), o = await Saves.open(b); Goals.reset(true); Saves.apply(o, 'test'); return { done, back: Object.keys(Goals.state().done).sort().join() }; });
  check('Saving and loading keeps the goal record', keep.done === keep.back && keep.done.length > 0, JSON.stringify(keep));
  // start screen
  const st = await page.evaluate(async () => { const b = document.getElementById('newgame'); if (!b) return { btn: false }; b.click(); await new Promise(r => setTimeout(r, 300)); const r = { btn: true, toggle: !!document.querySelector('[data-goals="1"]') && !!document.querySelector('[data-goals="0"]') }; document.querySelector('[data-act="back"]').click(); return r; });
  check('The new-game screen offers goals or a pure sandbox', st.btn && st.toggle, JSON.stringify(st));
  await page.evaluate(() => Goals.open()); await s(300); await page.screenshot({ path: '/tmp/goals.png' });
  check('No page errors', !errs.length, errs.slice(0, 3).join(' | '));
  log(pass + ' passed, ' + fail + ' failed');
};
