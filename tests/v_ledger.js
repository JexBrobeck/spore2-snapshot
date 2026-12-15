// Build 61 (page): the cause ledger in the game, and the Next box.
//  - Why? on a recorded event shows the causes written down when it happened, says so, and every number it shows is the ledger's own.
//  - Why? on something nothing recorded (the climate) still works and says it is inferred from the yearly record.
//  - A banner about a recorded event opens that event.
//  - The Next box, opened, shows long advice in full: it scrolls instead of cutting the text off.
const fs = require('fs'), path = require('path');
const { openTray } = require('./trays.js');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
  const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  await s(5000);
  const fx = fs.existsSync(path.join(__dirname, 'fixtures', 'realms.s2w.txt')) ? 'realms' : 'wartorn';
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', fx + '.s2w.txt'), 'utf8');
  await page.evaluate(async t => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const o = await Saves.open(t); Saves.apply(o, 'ledger'); }, text);
  await s(1500);
  /* run a few years on the page so the ledger also fills from the sliced year */
  await page.evaluate(() => { const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); __runSteps(48 * 6); });
  const info = await page.evaluate(() => ({ has: !!window.Ledger, n: (__planet.ledger && __planet.ledger.e.length) || 0, kinds: (__planet.ledger ? __planet.ledger.e : []).reduce((m, e) => ((m[e.k] = (m[e.k] || 0) + 1), m), {}) }));
  check(`ledger loaded and holding entries (${fx} fixture)`, info.has && info.n > 0, 'entries', `${info.n} ${JSON.stringify(info.kinds)}`);
  const r = await page.evaluate(() => {
    const P = __planet, L = Ledger.entries(P), out = [];
    const pick = ['sack', 'conquest', 'famine', 'war', 'founded', 'learned'].map(k => L.filter(e => e.k === k).pop()).filter(Boolean);
    for (const e of pick) {
      const ex = Story.explain(P, { type: 'event', id: e.id });
      const evs = (ex.steps || []).flatMap(st => st.ev || []).filter(v => v.kind === 'led');
      let bad = 0;
      for (const v of evs) { const src = Ledger.get(P, v.entry), c = src && (src.c || []).find(c => c.f === v.f && c.w === v.label); if (!c || c.v !== v.v) bad++; }
      out.push({ k: e.k, rec: !!ex.recorded, role: ex.steps && ex.steps[0] && ex.steps[0].role, n: evs.length, bad, title: ex.title });
    }
    return out;
  });
  check('Why? on recorded events reads the ledger', r.length > 0 && r.every(x => x.rec && x.role === 'Recorded cause'), 'recorded, first step "Recorded cause"', JSON.stringify(r.map(x => [x.k, x.rec, x.role])));
  check('every number Why? shows from the ledger is the ledger\'s own', r.every(x => x.bad === 0), '0 mismatches', r.map(x => `${x.k}:${x.n - x.bad}/${x.n}`).join(' '));
  const sheet = await page.evaluate(() => { const L = Ledger.entries(__planet), e = L.filter(x => x.c && x.c.length).pop(); Story.show({ type: 'event', id: e.id }); const ov = document.querySelector('.st-why'); const t = ov ? ov.textContent : ''; ov.hidden = true;
    Story.show({ type: 'climate', what: 'T' }); const t2 = document.querySelector('.st-why').textContent; document.querySelector('.st-why').hidden = true; return { t, t2 }; });
  /* duet-R76 (CLAUDE-R485): DESIGN-001 decision 5 (9d1e8105, merged at 5ab033f7) rewrote both footers. A recorded cause now says
     "Recorded when it happened"; the inferred footer shows only when the yearly record supports an explanation, and a subject
     that barely changed says there is nothing to explain instead. Either way it must never claim a recorded cause. */
  check('the Why? sheet says when causes were written down', /Recorded when it happened/.test(sheet.t), 'footer says recorded when it happened', sheet.t.slice(-110));
  check('a Why? with no recorded cause says it is inferred, or that there is nothing to explain', !/Recorded when it happened/.test(sheet.t2) && (/Inferred from the yearly record/.test(sheet.t2) || /nothing to explain/.test(sheet.t2)), 'footer says inferred, or nothing to explain', sheet.t2.slice(-120));
  const b = await page.evaluate(() => { const L = Ledger.entries(__planet), e = L.filter(x => ['famine', 'sack', 'conquest', 'plague', 'abandoned'].includes(x.k) && x.y >= __planet.year - 3).pop();
    if (!e) return null; const sub = Story.subjectForText(__planet, e.text); return { id: e.id, sub }; });
  if (b) check('a banner about a recorded event opens that event', b.sub && b.sub.type === 'event' && b.sub.id === b.id, 'the same entry', JSON.stringify(b));
  else log('INFO no recent famine, sack or conquest to test the banner with');
  /* the Next box */
  await openTray(page, 'journal');
  const adv = await page.evaluate(async () => {
    const box = document.getElementById('advice'), tx = document.getElementById('advicetext');
    /* the page rewrites the advice every second while paused, which can replace the test's long text between the write
       and the read (measured: 58px, the page's own one-line advice). Pin the advice to the test's text while measuring. */
    const real = __planet.advice; if (typeof real === 'function') __planet.advice = () => tx.textContent;
    try {
    tx.textContent = 'Plants are established but there are no animals. '.repeat(14);
    box.classList.remove('open'); const closedH = box.clientHeight;
    box.click(); await new Promise(r => setTimeout(r, 200));
    const cs = getComputedStyle(box), h = box.clientHeight, sh = box.scrollHeight, oy = cs.overflowY, disp = cs.display; /* read now: the style object is live */
    box.scrollTop = 40; const moved = box.scrollTop;
    /* scrolled to the end, is the LAST line of the advice inside the card? A band that scrolls but stops short of the
       last line would still read as "readable" to a card that only measured scrollHeight, so measure the last line. */
    box.scrollTop = box.scrollHeight; const last = document.createRange(); last.selectNodeContents(tx);
    const lr = last.getBoundingClientRect(), br = box.getBoundingClientRect();
    const atEnd = lr.bottom <= br.bottom + 1 && lr.bottom > br.top;
    box.click();
    return { closedH, h, sh, oy, disp, moved, atEnd, narrow: innerWidth <= 520, maxH: parseFloat(cs.maxHeight) || 0 };
    } finally { if (typeof real === 'function') __planet.advice = real; }
  });
  /* On a phone the Next card lives in its own band and the CSS caps it (127 px max-height, PHONE-FIT PF-A13): opening
     it there must show the full text by scrolling inside the card, never by growing out of the band. On a wide screen
     it opens taller. The requirement is the same either way — the whole advice is readable — so measure that.
     The cap is frame.css:416-420 — `#stage .fr-advice { max-height: 127px }` and the `.open` rule that keeps the same
     127 px while it is open, which is why the opened card cannot be taller than the band it sits in. */
  const full = adv.h > adv.closedH || adv.atEnd || (adv.narrow && adv.maxH > 0 && adv.h + 1 >= adv.closedH && adv.sh > adv.h);
  check('the Next box shows the whole advice when opened (taller, or scrolling inside its capped band on a phone)', full,
    adv.narrow ? `taller than ${adv.closedH}px, or ${adv.sh}px of text scrollable inside a ${adv.maxH}px band` : `> ${adv.closedH}px`,
    `${adv.h}px of ${adv.sh}px (closed ${adv.closedH}px, max-height ${adv.maxH}px)`);
  check('opened, longer text is not cut off (it scrolls, or it already fits)', adv.disp === 'block' && (adv.sh <= adv.h + 1 || adv.moved > 0 || adv.atEnd), 'whole text reachable', JSON.stringify(adv));
  check('scrolled to the end, the last line of the advice is inside the card', adv.atEnd, 'the final line visible', `last line ${adv.atEnd ? 'inside' : 'outside'} the ${adv.h}px card`);
  log(pass + ' passed, ' + fail + ' failed');
};
