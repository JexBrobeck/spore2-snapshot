// LS-JOURNAL — DIR-D262 D: the Journal's attribution, at runtime.
//   W=430 H=932 node tests/serve.js tests/ls_journal.js
//
// The journal records what it showed. r2/r3 never bound what a row was ABOUT: the Why? control resolved the row's
// words back into a subject, so two different events that happened to share words opened the same cause, and an entry
// with nothing recorded behind it guessed anyway. Here the entries keep the event's own ledger id and their subject
// as structure, the Why? control opens by id, and an unattributable entry says "cause not recorded". Two controls
// (identical words, different events; a hostile banner) and a plant (a Why? that always opens the same subject) keep
// the checks from passing on their own say-so.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  await s(3500);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(700);

  const SAME = 'The same words were shown twice.';

  /* seed two different recorded events whose text is identical, then let the journal paint from them */
  const seeded = await page.evaluate(async SAME => {
    const P = window.__planet;
    P.ledger = P.ledger && Array.isArray(P.ledger.e) ? P.ledger : { n: 0, e: [] };
    P.ledger.n = Math.max(P.ledger.n || 0, 902);
    P.ledger.e.push({ id: 901, k: 'founded', y: 12, text: SAME, t: 1, tn: 'Ash', c: [{ w: 'a good harbour' }] });
    P.ledger.e.push({ id: 902, k: 'famine', y: 12, text: SAME, t: 2, tn: 'Birch', c: [{ w: 'stores before the harvest', v: 0.08, u: ' years of food' }] });
    P.events = [{ id: 901, text: SAME, year: 12 }, { id: 902, text: SAME, year: 12 }];
    window.__journalReset();
    window.__lsShell.setTray('journal');
    await new Promise(r => setTimeout(r, 600));
    return { entries: window.__journal().entries.slice(0, 4),
      rows: [...document.querySelectorAll('#ls-journal-list li[data-j]')].map(r => ({ lid: r.dataset.jlid, text: (r.querySelector('.ls-jt') || {}).textContent })) };
  }, SAME);

  check('LS-JOURNAL-F01 entries keep the recorded event stable ledger id',
    !!(seeded.entries.length >= 2 && seeded.entries[0].lid === 902 && seeded.entries[1].lid === 901
      && seeded.rows[0].lid === '902' && seeded.rows[1].lid === '901'),
    JSON.stringify(seeded));
  check('LS-JOURNAL-F01 entries keep a structured subject, not just words',
    !!(seeded.entries.length >= 2 && seeded.entries.slice(0, 2).every(e => e.sub && e.sub.type === 'event' && typeof e.sub.id === 'number')),
    JSON.stringify(seeded.entries.slice(0, 2)));

  const clickRow = i => page.evaluate(i => {
    const rows = [...document.querySelectorAll('#ls-journal-list li[data-j]')];
    const r = rows[i]; if (!r) return null;
    (r.querySelector('button.ls-why') || r).click();
    return new Promise(res => setTimeout(() => res({ sub: (window.__lastWhy || {}).sub,
      title: ((window.__lastWhy || {}).ex || {}).title,
      body: ((document.querySelector('.st-why') || {}).innerText || ''),
      lid: r.dataset.jlid, text: (r.querySelector('.ls-jt') || {}).textContent }), 450));
  }, i);

  const a = await clickRow(0), b = await clickRow(1);
  const distinct = !!(a && b && a.sub && b.sub && a.sub.id !== b.sub.id && a.body !== b.body);
  check('LS-JOURNAL-F01 two events with identical text resolve to different causes',
    !!(a.text === SAME && b.text === SAME && a.sub.id === 902 && b.sub.id === 901 && distinct),
    JSON.stringify({ a: { id: a && a.sub && a.sub.id, title: a && a.title }, b: { id: b && b.sub && b.sub.id, title: b && b.title } }));

  /* after navigation */
  await page.evaluate(async () => {
    const v = document.querySelector('#views [data-v="globe"]') || document.querySelector('#views [data-v]');
    if (v) v.click();
    await new Promise(r => setTimeout(r, 700));
    window.__lsShell.setTray(null); await new Promise(r => setTimeout(r, 300));
    window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 400));
  });
  const a2 = await clickRow(0), b2 = await clickRow(1);
  check('LS-JOURNAL-F01 the same ids resolve correctly after navigation',
    !!(a2 && b2 && a2.sub.id === 902 && b2.sub.id === 901 && a2.body !== b2.body && a2.body === a.body),
    JSON.stringify({ a: a2 && a2.sub && a2.sub.id, b: b2 && b2.sub && b2.sub.id }));

  /* after world replacement: the frame reads window.__planet, so a new world is a new planet object */
  const replaced = await page.evaluate(async SAME => {
    const P = JSON.parse(JSON.stringify(window.__planet));
    P.ledger = P.ledger || { n: 0, e: [] };
    P.ledger.n = Math.max(P.ledger.n || 0, 904);
    P.ledger.e.push({ id: 903, k: 'founded', y: 30, text: SAME, t: 3, tn: 'Cedar', c: [{ w: 'a river mouth' }] });
    P.ledger.e.push({ id: 904, k: 'plague', y: 30, text: SAME, t: 4, tn: 'Dogwood', c: [{ w: 'a new sickness' }] });
    P.events = [{ id: 903, text: SAME, year: 30 }, { id: 904, text: SAME, year: 30 }];
    window.__planet = P;
    window.__journalReset();
    window.__lsShell.setTray(null); await new Promise(r => setTimeout(r, 250));
    window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 500));
    return window.__journal().entries.slice(0, 3).map(e => ({ lid: e.lid, sub: e.sub && e.sub.id }));
  }, SAME);
  const a3 = await clickRow(0), b3 = await clickRow(1);
  check('LS-JOURNAL-F01 ids survive world replacement and still resolve apart',
    !!(replaced[0].lid === 904 && replaced[1].lid === 903 && a3 && b3 && a3.sub.id === 904 && b3.sub.id === 903 && a3.body !== b3.body),
    JSON.stringify({ entries: replaced, a: a3 && a3.sub && a3.sub.id, b: b3 && b3.sub && b3.sub.id }));

  /* an entry nothing was recorded for says so */
  const unattributed = await page.evaluate(async () => {
    window.__journalReset();
    window.__banner('The quiet season passed without a nameable cause.', 'life');
    await new Promise(r => setTimeout(r, 400));
    window.__lsShell.setTray(null); await new Promise(r => setTimeout(r, 250));
    window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 400));
    const e = window.__journal().entries[0];
    return { entry: e, rows: document.querySelectorAll('#ls-journal-list li[data-j]').length };
  });
  const u = await clickRow(0);
  check('LS-JOURNAL-F01 an entry with nothing recorded says the cause was not recorded',
    !!(unattributed.entry && unattributed.entry.sub === null && u && /cause not recorded/i.test(u.body)),
    JSON.stringify({ entry: unattributed.entry, body: u && u.body && u.body.slice(0, 160) }));

  /* F02: a banner's words go in as text and as an attribute, never as markup */
  const HOSTILE = 'He said "the <b>war</b> ended" & <img src=x onerror="window.__pwned=1"> — twice.';
  const hostile = await page.evaluate(async text => {
    window.__journalReset();
    window.__banner(text, 'life');
    await new Promise(r => setTimeout(r, 400));
    window.__lsShell.setTray(null); await new Promise(r => setTimeout(r, 250));
    window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 450));
    const row = document.querySelector('#ls-journal-list li[data-j]');
    const btn = row && row.querySelector('button.ls-why');
    return { text: ((row && row.querySelector('.ls-jt')) || {}).textContent, label: btn && btn.getAttribute('aria-label'),
      markup: !!(row && (row.querySelector('b') || row.querySelector('img'))), pwned: !!window.__pwned,
      children: row ? row.children.length : null, entry: window.__journal().entries[0] };
  }, HOSTILE);
  check('LS-JOURNAL-F02 hostile words are set as text and as an attribute, never parsed',
    !!(hostile.text === HOSTILE && hostile.label === 'Why? ' + HOSTILE + ' (opens the story)' && hostile.markup === false
      && hostile.pwned === false && hostile.children === 2 && hostile.entry && hostile.entry.sub === null),
    JSON.stringify({ ...hostile, text: hostile.text && hostile.text.slice(0, 60) }));

  /* the plant: a Why? that always opens the same subject must be caught by the same detector */
  const planted = await page.evaluate(async SAME => {
    const P = window.__planet;
    P.ledger.e.push({ id: 905, k: 'founded', y: 40, text: SAME, t: 5, tn: 'Elm', c: [{ w: 'good soil' }] });
    P.ledger.e.push({ id: 906, k: 'drought', y: 40, text: SAME, t: 6, tn: 'Fir', c: [{ w: 'no rain' }] });
    P.events = [{ id: 905, text: SAME, year: 40 }, { id: 906, text: SAME, year: 40 }];
    window.__journalReset();
    window.__lsShell.setTray(null); await new Promise(r => setTimeout(r, 250));
    window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 450));
    const real = Story.show;
    Story.show = sub => real({ type: 'event', id: 905 }, sub && sub.text);
    const rows = [...document.querySelectorAll('#ls-journal-list li[data-j]')];
    const click = i => new Promise(res => { (rows[i].querySelector('button.ls-why') || rows[i]).click();
      setTimeout(() => res((window.__lastWhy || {}).sub), 400); });
    const one = await click(0), two = await click(1);
    Story.show = real;
    return { one: one && one.id, two: two && two.id };
  }, SAME);
  check('LS-JOURNAL-F01 plant: a Why? that opens one subject for both rows is caught',
    planted.one === planted.two && planted.one === 905,
    JSON.stringify(planted));

  await page.evaluate(() => { window.__lsShell.setTray(null); const c = document.querySelector('.st-why'); if (c) c.hidden = true; });
  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
