// Build 70 (page): the people's card shows what they tell and believe; Why? on a recorded event sets what a people says beside what happened.
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
  const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await s(5000);
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'realms.s2w.txt'), 'utf8');
  await page.evaluate(async t => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const o = await Saves.open(t); Saves.apply(o, 'tell'); }, text);
  await s(1500);
  const r = await page.evaluate(async () => {
    const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click();
    const P = __planet, st = P.settlements[0], sp = P.animals.find(a => a.id === st.sp);
    const e = Ledger.add(P, 'conquest', { text: `${st.name} was taken by the Raiders`, p: sp.id, pn: sp.name, t: st.id, tn: st.name, c: [Ledger.W('test')] });
    Memory.remember(P, sp, 'lost', `the taking of ${st.name} by the Raiders`, 4);
    Tellings.year(P, P.settlements, 1, false, null);
    sp.skills.writing = sp.skills.writing || { q: 0.5 }; P._tongues(); /* build 71: words and a script */
    const ex = Story.explain(P, { type: 'event', id: e });
    window.__openOrg && __openOrg(sp.id); await new Promise(r => setTimeout(r, 500));
    const tabs = [...document.querySelectorAll('button')].filter(b => /stats/i.test(b.textContent)); if (tabs[0]) tabs[0].click(); await new Promise(r => setTimeout(r, 400));
    const body = (document.getElementById('ocbody') || {}).innerHTML || '';
    Story.show && Story.show({ type: 'event', id: e }); await new Promise(r => setTimeout(r, 400));
    const why = (document.querySelector('.st-why') || {}).innerText || '';
    return { told: (ex.told || []).length, card: /They tell/.test(body), counts: /Counts to/.test(body) && /Writes/.test(body), why: /what the .* say/i.test(why), whyText: why.slice(0, 300) };
  });
  check('Why? on a recorded event has what the people say', r.told >= 1, '≥ 1 telling', r.told);
  check('The Why? sheet shows it', r.why, '"What the … say"', r.whyText.replace(/\n/g, ' | ').slice(0, 200));
  check('The people card shows what they tell', r.card, '"They tell" row', r.card);
  check('The people card shows how far they count and how they write (build 71)', r.counts, '"Counts to" and "Writes" rows', r.counts);
  check('No errors on the page', errs.length === 0, 'none', errs.slice(0, 2).join(' | ') || 'none');
  log(pass + ' passed, ' + fail + ' failed');
};
