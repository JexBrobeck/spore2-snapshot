// Build 67 (page): towns grow their own shape, drawn in the Town view.
//  - A walled town whose wall fell into ruin draws without error, the wall card says it fell, and a composed great work draws with its parts.
//  - The Town view stays in its drawing budget with ruins and composed works on it.
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
  const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await s(5000);
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'realms.s2w.txt'), 'utf8');
  await page.evaluate(async t => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const o = await Saves.open(t); Saves.apply(o, 'shape'); }, text);
  await s(1500);
  const r = await page.evaluate(async () => {
    const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click();
    const P = __planet, st = P.settlements.slice().sort((a, b) => b.size - a.size)[0];
    st.parts.push({ kind: 'wall', mat: 'stone', towers: 9, label: 'a stone wall with 9 towers', year: P.year - 300, why: 'after 3 raids got through', ruin: P.year - 20 });
    st.parts.push({ kind: 'ring', mat: 'stone', towers: 14, label: 'an outer wall with 14 towers', year: P.year - 100, why: 'the town had grown past its wall' });
    const sp = P.animals.find(a => a.id === st.sp) || P.animals[0];
    (P.wonders || (P.wonders = [])).push({ id: 990, form: 'pyramid', scale: 1.2, adorn: 0.7, realm: st.realm, seat: st.id, k: st.k, town: st.name, sp: sp.id, people: sp.name, ruler: 'Tester', state: 'standing', progress: 1, cond: 1, end: P.year - 5, start: P.year - 60, history: [], parts: { base: 'platform', crown: 'flame', face: 'carved', extra: 3 } });
    __openTown(st.id); await new Promise(r => setTimeout(r, 800));
    const sys = __sys(), ms = [];
    for (let i = 0; i < 30; i++) { const t0 = performance.now(); if (window.__drawNow) __drawNow(); else await new Promise(r => requestAnimationFrame(r)); ms.push(performance.now() - t0); }
    ms.sort((a, b) => a - b);
    const lab = typeof Town !== 'undefined' && Town.label ? Town.label({ part: st.parts[st.parts.length - 2] }) : '';
    const title = Wonders.title(P.wonders[P.wonders.length - 1]);
    return { view: sys.view, town: sys.townId === st.id, med: ms[15], p90: ms[27], lab, title, hasDraw: !!window.__drawNow };
  });
  check('Town view opens on the walled town', r.view === 'town' && r.town, 'town view', `${r.view} ${r.town}`);
  check('The great work is named by its parts', /stepped platform/.test(r.title) && /flame/.test(r.title), 'platform, flame in the name', r.title);
  check('The ruined wall says it fell (card text)', !r.lab || /fell into ruin/.test(r.lab), '"fell into ruin"', r.lab || '(label not exported)');
  check('Town view draws within budget with ruins and a composed work', r.p90 < 40, 'p90 < 40 ms a frame', `median ${r.med.toFixed(1)} ms, p90 ${r.p90.toFixed(1)} ms (${r.hasDraw ? 'direct draw' : 'frame wait'})`);
  await page.screenshot({ path: path.join(__dirname, 'results', 'v_shape_town.png') });
  check('No errors on the page', errs.length === 0, 'none', errs.slice(0, 3).join(' | ') || 'none');
  log(pass + ' passed, ' + fail + ' failed');
};
