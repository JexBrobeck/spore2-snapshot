// Build 77 (page): know-how you can watch. The town view shows craft quality as bars; the people card says what they are working toward and
// why; deep time has a gentle 10-years-a-step pace for watching history.
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
  const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await s(5000);
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'realms.s2w.txt'), 'utf8');
  await page.evaluate(async t => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const o = await Saves.open(t); Saves.apply(o, 'know'); }, text);
  await s(1500);
  const r = await page.evaluate(async () => {
    const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click();
    const P = __planet, st = P.settlements.slice().sort((a, b) => b.size - a.size)[0], sp = P.animals.find(a => a.id === st.sp);
    sp.learning = { id: 'writing', prog: 0.3 };
    window.__openOrg && __openOrg(sp.id); await new Promise(r => setTimeout(r, 500));
    const tabs = [...document.querySelectorAll('button')].filter(b => /stats/i.test(b.textContent)); if (tabs[0]) tabs[0].click(); await new Promise(r => setTimeout(r, 400));
    const body = (document.getElementById('ocbody') || {}).innerText || '', m = body.match(/Working toward.*/);
    const g10 = document.querySelector('#geoRow button[data-g="10"]'); if (g10) g10.click(); const geo = P.p.geo; const off = document.querySelector('#geoRow button[data-g="0"]'); if (off) off.click();
    const close = document.querySelector('#orgcard .close, #occlose'); if (close) close.click();
    __openTown(st.id); await new Promise(r => setTimeout(r, 800));
    return { work: m ? m[0] : '', geo, back: P.p.geo };
  });
  await page.screenshot({ path: path.join(__dirname, 'results', 'v_know_town.png') });
  check('The people card says what they are working toward, and why', /Working toward/.test(r.work), 'a Working toward row', r.work.slice(0, 160));
  check('Deep time has a 10-years-a-step pace for watching history', r.geo === 10 && r.back === 0, '10, and back to off', `${r.geo} → ${r.back}`);
  check('No errors on the page (town view with craft bars)', errs.length === 0, 'none', errs.slice(0, 2).join(' | ') || 'none');
  log(pass + ' passed, ' + fail + ' failed');
};
