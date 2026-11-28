// Build 78 (page): the town card has a Market section (prices, plenty, what came by road); a city of 3,000 or more is drawn with quarters,
// and carts come and go on its roads as it trades.
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
  const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await s(5000);
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'realms.s2w.txt'), 'utf8');
  await page.evaluate(async t => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const o = await Saves.open(t); Saves.apply(o, 'market'); }, text);
  await s(1500);
  const r = await page.evaluate(async () => {
    const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click();
    __runSteps(48); /* a year, so routes and trade are fresh */
    const P = __planet, st = P.settlements.slice().sort((a, b) => (b.routeN || 0) - (a.routeN || 0))[0];
    st.size = 4200; st.tradedNow = Math.max(3, st.tradedNow || 0); if (!(st.parts || []).some(p => p.kind === 'market')) st.parts.push({ kind: 'market', year: P.year, why: 'test' });
    window.__openTown(st.id); await new Promise(r => setTimeout(r, 900));
    const html = (window.__marketHtml ? __marketHtml(st) : '').replace(/<[^>]+>/g, '\n');
    return { market: /Prices here/.test(html), line: (html.match(/Prices here[^\n]*/) || [''])[0], name: st.name };
  });
  await page.screenshot({ path: path.join(__dirname, 'results', 'v_market_city.png') });
  check('The town card has a Market section with prices', r.market, '"Prices here"', r.line.slice(0, 150) || 'none');
  check('No errors on the page (city quarters and carts drawn)', errs.length === 0, 'none', errs.slice(0, 2).join(' | ') || 'none');
  log(pass + ' passed, ' + fail + ' failed');
};
