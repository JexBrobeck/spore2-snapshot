// Build 74 (page): a town's close-up has folk who answer from their household and their town's record.
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
  const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await s(5000);
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'realms.s2w.txt'), 'utf8');
  await page.evaluate(async t => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const o = await Saves.open(t); Saves.apply(o, 'folk'); }, text);
  await s(1500);
  const r = await page.evaluate(() => {
    const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click();
    const P = __planet, st = P.settlements.slice().sort((a, b) => b.size - a.size)[0], patch = new CloseUp.Patch(P, st.k);
    const a = patch.agents.find(x => x.folk && x.folk.trade !== 'child') || patch.agents.find(x => x.folk); if (!a) return { none: true };
    const d = patch.describe(a), qs = Speech.questions(a, d, P, st.k), home = Speech.replyDyn(a, d, P, st.k, 'dyn:home');
    return { name: a.pname, qs: qs.map(q => q.label), home: home.text, own: home.own };
  });
  check('Townsfolk in the close-up have names, lines and trades', !r.none && / line, /.test(r.name || ''), 'a named person', r.name);
  check('They can be asked of their household, and answer in their tongue', (r.qs || []).includes('Tell me of your household.') && !!r.own, 'question and answer', `${r.home} / ${r.own}`);
  check('No errors on the page', errs.length === 0, 'none', errs.slice(0, 2).join(' | ') || 'none');
  log(pass + ' passed, ' + fail + ' failed');
};
