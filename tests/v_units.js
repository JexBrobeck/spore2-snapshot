// Build 80b (page): the Fahrenheit switch converts every temperature on the page and back; the top card never spills its year line or star badge
// out of its box, even with deep time running into the millions of years.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
  const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await s(5000);
  const r = await page.evaluate(async () => {
    const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click();
    const P = __planet; P.geoYears = 1.23e9; /* a long deep time, as on Brendan's phone */
    await new Promise(r => setTimeout(r, 1500));
    const st = document.querySelector('.fr-status'), sb = st.getBoundingClientRect(), out = [];
    for (const el of st.querySelectorAll('*')) { const b = el.getBoundingClientRect(); if (b.width && (b.right > sb.right + 1 || b.bottom > sb.bottom + 1)) out.push((el.className || el.tagName) + ':' + Math.round(b.right - sb.right)); }
    const temps0 = (document.body.innerText.match(/-?\d+(?:\.\d+)? ?°C/g) || []).length;
    const fb = document.querySelector('[data-unit="F"]'), cb = document.querySelector('[data-unit="C"]');
    const probe = document.createElement('div'); probe.id = 'tt'; probe.textContent = 'Now 36.9 °C. Yearly mean 26.2 °C, range 24 to 28 °C'; document.body.appendChild(probe);
    fb.click(); await new Promise(r => setTimeout(r, 300));
    const later = document.createElement('div'); later.textContent = 'Coldest -12 °C'; document.body.appendChild(later); await new Promise(r => setTimeout(r, 900));
    const t = document.body.innerText, f = (t.match(/°F/g) || []).length, cLeft = (t.match(/\d ?°C/g) || []).length, sample = probe.textContent + ' | ' + later.textContent;
    cb.click(); await new Promise(r => setTimeout(r, 1200));
    const back = (document.body.innerText.match(/°F/g) || []).length;
    return { out, temps0, f, cLeft, sample, back, unitKept: localStorage.getItem('spore2.unit'), clock: (document.getElementById('clock') || {}).textContent };
  });
  check('The top card holds its year line and star badge inside its box', r.out.length === 0, 'nothing spills out', r.out.join(' ') || `clean (${r.clock})`);
  check('Fahrenheit converts the temperatures on the page', r.f > 0 && r.cLeft === 0, '°F shown, no °C readings left', `${r.f} °F (was ${r.temps0} °C): "${r.sample}"`);
  check('…and Celsius converts them back, remembered on the device', r.back === 0 && r.unitKept === 'C', 'all back to °C', `${r.back} °F left, saved "${r.unitKept}"`);
  check('No errors on the page', errs.length === 0, 'none', errs.slice(0, 2).join(' | ') || 'none');
  log(pass + ' passed, ' + fail + ' failed');
};
