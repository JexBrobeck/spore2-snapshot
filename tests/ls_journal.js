// LS-JOURNAL — DIR-D262 D as strengthened by DIR-D266 (JOURNAL-R01…R04): the Journal's provenance, at runtime.
//   W=430 H=932 node tests/serve.js tests/ls_journal.js
//
// The Journal records what it showed, and it now keeps only what a producer told it. A recorded event keeps the ledger
// id it was written with and is seeded from Ledger.entries(P), never from the feed's id-less items and never by reading
// the words back into a subject. A typed inference keeps the subject its producer gave it (the climate banner does).
// Everything else is shown as "cause not recorded". Subjects carry the world that produced them, so the same numeric
// ledger id in two different worlds never resolves across a replacement, and the product's own world watcher — not a
// test handle — clears the history, the seeded flag and the banner queue when the world is replaced.
//
// Controls: two different events with identical text (through the product's own ingestion, not by injecting ids into the
// feed), a hostile banner, and a world replacement carrying the same numeric ids with different causes. The plant (a
// Why? that always opens the same entry) runs through the SAME acceptance predicate and must be rejected by it.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  await s(3500);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(700);

  const SAME = 'The same words were shown twice.';
  const NEW_TEXT = 'The new world tells its own story.';
  const OLD = [{ id: 902, cause: 'stores ran out before the harvest' }, { id: 901, cause: 'a good harbour' }];
  const NEW = [{ id: 902, cause: "the new world's own plague cause" }, { id: 901, cause: "the new world's own founding cause" }];

  /* the one acceptance predicate: a row resolves to the id it should, through the recorded path, to that entry's cause */
  const accepted = (rows, expect) => !!(Array.isArray(rows) && rows.length >= expect.length && expect.every((e, i) => {
    const r = rows[i];
    return !!(r && r.sub && r.sub.id === e.id && typeof r.body === 'string'
      && r.body.includes(e.cause) && !/cause not recorded/i.test(r.body));
  }));

  /* a row is found by the id it carries, never by its position: the Journal also holds banners, and a world that has just
     been loaded raises a burst of goal banners of its own */
  const clickLid = lid => page.evaluate(lid => {
    const r = document.querySelector('#ls-journal-list li[data-jlid="' + lid + '"]');
    if (!r) return null;
    (r.querySelector('button.ls-why') || r).click();
    return new Promise(res => setTimeout(() => res({ sub: (window.__lastWhy || {}).sub,
      title: ((window.__lastWhy || {}).ex || {}).title,
      body: ((document.querySelector('.st-why') || {}).innerText || ''),
      lid: r.dataset.jlid, text: (r.querySelector('.ls-jt') || {}).textContent }), 450));
  }, lid);
  const clickRow = i => page.evaluate(i => {
    const rows = [...document.querySelectorAll('#ls-journal-list li[data-j]')];
    const r = rows[i]; if (!r) return null;
    (r.querySelector('button.ls-why') || r).click();
    return new Promise(res => setTimeout(() => res({ sub: (window.__lastWhy || {}).sub,
      title: ((window.__lastWhy || {}).ex || {}).title,
      body: ((document.querySelector('.st-why') || {}).innerText || ''),
      lid: r.dataset.jlid, text: (r.querySelector('.ls-jt') || {}).textContent }), 450));
  }, i);

  /* two different recorded events whose text is identical, ingested the way the product ingests them: they are written
     into the cause ledger and the Journal seeds itself from Ledger.entries(P) when it is first painted */
  const seeded = await page.evaluate(async ({ SAME }) => {
    const P = window.__planet;
    P.ledger = P.ledger && Array.isArray(P.ledger.e) ? P.ledger : { n: 0, e: [] };
    P.ledger.n = Math.max(P.ledger.n || 0, 902);
    P.ledger.e.push({ id: 901, k: 'founded', y: Math.round(P.year), text: SAME, t: 1, tn: 'Ash', c: [{ w: 'a good harbour' }] });
    P.ledger.e.push({ id: 902, k: 'famine', y: Math.round(P.year), text: SAME, t: 2, tn: 'Birch', c: [{ w: 'stores ran out before the harvest' }] });
    window.__lsShell.setTray('journal');
    await new Promise(r => setTimeout(r, 700));
    return { entries: window.__journal().entries.slice(0, 4),
      rows: [...document.querySelectorAll('#ls-journal-list li[data-j]')].map(r => ({ lid: r.dataset.jlid, text: (r.querySelector('.ls-jt') || {}).textContent })),
      ledger: window.__journal().entries.slice(0, 2).map(e => { const l = Ledger.get(window.__planet, e.lid);
        return { lid: e.lid, text: l && l.text, same: !!(l && l.text === e.text) }; }) };
  }, { SAME });

  check('LS-JOURNAL-R01 entries carry the ledger id the event was written with',
    !!(seeded.entries.length >= 2 && seeded.entries[0].lid === 902 && seeded.entries[1].lid === 901
      && seeded.rows[0].lid === '902' && seeded.rows[1].lid === '901'
      && seeded.ledger[0].same === true && seeded.ledger[1].same === true),
    JSON.stringify(seeded));
  check('LS-JOURNAL-R01 entries keep a structured subject, not just words',
    !!(seeded.entries.length >= 2 && seeded.entries.slice(0, 2).every(e => e.sub && e.sub.type === 'event'
      && typeof e.sub.id === 'number' && typeof e.sub.w === 'string' && e.sub.w.length > 0)),
    JSON.stringify(seeded.entries.slice(0, 2)));

  const a = await clickLid(902), b = await clickLid(901);
  check('LS-JOURNAL-R01 the identical-text control passes the acceptance predicate',
    accepted([a, b], OLD), JSON.stringify({ a: { id: a && a.sub && a.sub.id, cause: OLD[0].cause }, b: { id: b && b.sub && b.sub.id } }));

  /* after navigation */
  await page.evaluate(async () => {
    const v = document.querySelector('#views [data-v="globe"]') || document.querySelector('#views [data-v]');
    if (v) v.click();
    await new Promise(r => setTimeout(r, 700));
    window.__lsShell.setTray(null); await new Promise(r => setTimeout(r, 300));
    window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 400));
  });
  const a2 = await clickLid(902), b2 = await clickLid(901);
  check('LS-JOURNAL-R01 the same ids resolve correctly after navigation',
    accepted([a2, b2], OLD) && a2.body === a.body, JSON.stringify({ a: a2 && a2.sub && a2.sub.id, b: b2 && b2.sub && b2.sub.id }));

  /* the plant: a Why? that always opens entry 901 must be rejected by that same predicate */
  const planted = await page.evaluate(async () => {
    const real = Story.show;
    Story.show = (sub, lead) => real({ type: 'event', id: 901, w: Story.worldOf(window.__planet) }, sub && sub.text);
    const click = lid => new Promise(res => { const r = document.querySelector('#ls-journal-list li[data-jlid="' + lid + '"]');
      (r.querySelector('button.ls-why') || r).click();
      setTimeout(() => res({ sub: (window.__lastWhy || {}).sub, body: ((document.querySelector('.st-why') || {}).innerText || '') }), 400); });
    const one = await click(902), two = await click(901);
    Story.show = real;
    return [{ sub: one.sub, body: one.body }, { sub: two.sub, body: two.body }];
  });
  check('LS-JOURNAL-R01 plant: a Why? that opens one entry for both rows is rejected by the same predicate',
    planted[0].sub.id === 901 && planted[1].sub.id === 901 && accepted(planted, OLD) === false,
    JSON.stringify({ ids: planted.map(x => x.sub && x.sub.id), verdict: accepted(planted, OLD) }));

  /* an entry nothing was recorded for says so; a banner carries no subject unless its producer gave it one */
  const unattributed = await page.evaluate(async () => {
    window.__banner('The quiet season passed without a nameable cause.', 'life');
    await new Promise(r => setTimeout(r, 400));
    window.__lsShell.setTray(null); await new Promise(r => setTimeout(r, 250));
    window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 400));
    return { entry: window.__journal().entries[0] };
  });
  const u = await clickRow(0);
  check('LS-JOURNAL-R03 an entry with nothing recorded says the cause was not recorded',
    !!(unattributed.entry && unattributed.entry.sub === null && u && /cause not recorded/i.test(u.body)),
    JSON.stringify({ entry: unattributed.entry, body: u && u.body && u.body.slice(0, 160) }));

  /* the climate banner is a typed inference: its subject comes from the producer that raised it */
  const climate = await page.evaluate(async () => {
    window.__banner('The global temperature of the planet has increased to 22.4 °C', 'warm',
      { type: 'climate', what: 'T', w: Story.worldOf(window.__planet) });
    await new Promise(r => setTimeout(r, 400));
    window.__lsShell.setTray(null); await new Promise(r => setTimeout(r, 250));
    window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 400));
    return window.__journal().entries[0];
  });
  check('LS-JOURNAL-R02 a typed inference carries the subject its producer gave it',
    !!(climate && climate.sub && climate.sub.type === 'climate' && climate.sub.what === 'T'),
    JSON.stringify(climate));

  /* F02: a banner's words go in as text and as an attribute, never as markup */
  const HOSTILE = 'He said \"the <b>war</b> ended\" & <img src=x onerror=\"window.__pwned=1\"> — twice.';
  const hostile = await page.evaluate(async text => {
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

  /* ---------------- the Journal keeps reading the ledger (JOURNAL-R05, DIR-D269) ----------------
     Every record below is written through the product's own Ledger.add(), the route the simulation uses — no id is
     pushed into the feed by hand. The Journal must show it exactly once whether the tray is open or closed, and the
     dock's dot must say when one arrived while closed. */
  /* setTray toggles, so every step below names the state it needs instead of assuming the previous one */
  const jA01 = await page.evaluate(async () => {
    if (window.__lsShell.openName() !== 'journal') { window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 550)); }
    const before = window.__journal().entries.length;
    const id = Ledger.add(window.__planet, 'famine', { text: 'A storehouse burned at the river gate.', c: [Ledger.W('a lamp was left burning')] });
    await new Promise(r => setTimeout(r, 1900));               /* one ingestion beat and a repaint */
    const rows = [...document.querySelectorAll('#ls-journal-list li[data-jlid="' + id + '"]')];
    return { id, before, after: window.__journal().entries.length, rows: rows.length,
      open: window.__lsShell.openName(), dom: document.querySelectorAll('#ls-journal-list li').length,
      inLog: window.__journal().entries.filter(e => e.lid === id).length,
      text: rows[0] ? (rows[0].querySelector('.ls-jt') || {}).textContent : null };
  });
  /* the one J-A01 predicate: the real reading, the plant and anything else that claims a record was shown go through it */
  const jA01ok = r => !!(r && r.id > 0 && r.rows === 1 && r.after > r.before && r.text === 'A storehouse burned at the river gate.');
  check('LS-JOURNAL-J-A01 a record written after the first seed appears in the open Journal',
    jA01ok(jA01), JSON.stringify(jA01));
  /* the plant: a record is written and its row is withheld from the list before the reading — exactly what a Journal that
     stopped reading the ledger would show. The same predicate must reject it. */
  const jAPlant = await page.evaluate(async () => {
    const id = Ledger.add(window.__planet, 'plague', { text: 'A planted record nobody showed.', c: [Ledger.W('a planted cause')] });
    await new Promise(r => setTimeout(r, 1900));
    const row = document.querySelector('#ls-journal-list li[data-jlid="' + id + '"]');
    const seen = !!row; if (row) row.remove();
    return { id, seen, before: 0, after: 1, text: null,
      rows: document.querySelectorAll('#ls-journal-list li[data-jlid="' + id + '"]').length };
  });
  check('LS-JOURNAL-J-A01 plant: the same predicate rejects a Journal that did not show the record',
    jAPlant.seen === true && jA01ok(jAPlant) === false, JSON.stringify(jAPlant));

  const jA02 = await page.evaluate(async id => {
    window.__lsShell.setTray(null); await new Promise(r => setTimeout(r, 400));
    window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 600));
    return { rows: [...document.querySelectorAll('#ls-journal-list li[data-jlid="' + id + '"]')].length,
      entries: window.__journal().entries.filter(e => e.lid === id).length };
  }, jA01.id);
  check('LS-JOURNAL-J-A02 closing and reopening the Journal still shows it exactly once',
    jA02.rows === 1 && jA02.entries === 1, JSON.stringify(jA02));

  const jA03 = await page.evaluate(async () => {
    const T = 'The river took the same bridge twice.';
    const a = Ledger.add(window.__planet, 'flood', { text: T, c: [Ledger.W('the first flood')] });
    const b = Ledger.add(window.__planet, 'flood', { text: T, c: [Ledger.W('the second flood')] });
    await new Promise(r => setTimeout(r, 1900));
    const open = lid => new Promise(res => { const row = document.querySelector('#ls-journal-list li[data-jlid="' + lid + '"]');
      if (!row) return res(null); (row.querySelector('button.ls-why') || row).click();
      setTimeout(() => res({ lid, sub: (window.__lastWhy || {}).sub, body: ((document.querySelector('.st-why') || {}).innerText || '') }), 420); });
    const one = await open(a), two = await open(b);
    return { a, b, one, two,
      rowsA: [...document.querySelectorAll('#ls-journal-list li[data-jlid="' + a + '"]')].length,
      rowsB: [...document.querySelectorAll('#ls-journal-list li[data-jlid="' + b + '"]')].length };
  });
  check('LS-JOURNAL-J-A03 two later records with identical text keep distinct ids and their own explanations',
    !!(jA03.a !== jA03.b && jA03.rowsA === 1 && jA03.rowsB === 1 && jA03.one && jA03.two
      && jA03.one.sub.id === jA03.a && jA03.two.sub.id === jA03.b
      && /the first flood/.test(jA03.one.body) && !/the second flood/.test(jA03.one.body)
      && /the second flood/.test(jA03.two.body) && !/the first flood/.test(jA03.two.body)),
    JSON.stringify({ ids: [jA03.a, jA03.b], rows: [jA03.rowsA, jA03.rowsB],
      bodies: [jA03.one && jA03.one.body.slice(0, 120), jA03.two && jA03.two.body.slice(0, 120)] }));

    const jA04 = await page.evaluate(async () => {
    if (window.__lsShell.openName() !== 'journal') { window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 500)); }   /* opened: the dot is cleared */
    window.__lsShell.setTray(null); await new Promise(r => setTimeout(r, 400));
    const db = document.querySelector('.ls-dockbtn[data-dock="journal"]');
    const before = db ? db.dataset.dot : null;
    const id = Ledger.add(window.__planet, 'drought', { text: 'The wells went down before the rains came.', c: [Ledger.W('three dry seasons')] });
    await new Promise(r => setTimeout(r, 1900));
    const after = db ? db.dataset.dot : null;
    window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 600));
    return { id, before, after, cleared: db ? db.dataset.dot : null,
      rows: [...document.querySelectorAll('#ls-journal-list li[data-jlid="' + id + '"]')].length };
  });
  check('LS-JOURNAL-J-A04 a record written while the Journal is closed lights the dock dot, and is shown on opening',
    !!(jA04.before === '0' && jA04.after === '1' && jA04.rows === 1 && jA04.cleared === '0'), JSON.stringify(jA04));

  /* an unattributed notice says no cause is recorded FOR THIS NOTICE, not that none exists (DIR-D269 R05 wording) */
  const WORDING = 'A season nobody wrote down.';
  const wording = await page.evaluate(async text => { window.__banner(text, 'life');
    await new Promise(r => setTimeout(r, 500));
    /* a banner while the tray is open waits for the next paint: close and open again, the way a reader would */
    window.__lsShell.setTray(null); await new Promise(r => setTimeout(r, 300));
    window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 500));
    const row = [...document.querySelectorAll('#ls-journal-list li[data-j]')]
      .find(r => ((r.querySelector('.ls-jt') || {}).textContent || '') === text);
    if (!row) return 'ROW NOT FOUND';
    (row.querySelector('button.ls-why') || row).click(); await new Promise(r => setTimeout(r, 420));
    return ((document.querySelector('.st-why') || {}).innerText || ''); }, WORDING);
  check('LS-JOURNAL-R05 an unattributed notice says no cause is recorded for this notice',
    /no cause is recorded for this notice|cause not recorded for this notice/i.test(wording)
      && !/no cause exists/i.test(wording), wording.slice(0, 160));

  /* ---------------- world replacement (JOURNAL-R04) ----------------
     The replacement goes through the product's own load route. Nothing calls a test reset: the frame's own world watcher
     must clear the history, the seeded flag and the banner queue. The new world then carries the SAME numeric ids with
     different causes, and a subject kept from the old world must not resolve to them. */
  const before = await page.evaluate(() => {
    const e = window.__journal().entries.find(x => x.lid === 901) || window.__journal().entries[0];
    window.__lsShell.setTray(null);
    return { lid: e.lid, text: e.text, sub: e.sub };
  });
  const replaced = await page.evaluate(async ({ NEW_TEXT }) => {
    const txt = await (await fetch('/tests/fixtures/realms.s2w.txt')).text();
    const o = await Saves.open(txt);
    window.__save.restoreGame(o.g);
    await new Promise(r => setTimeout(r, 1700));           /* the frame's own watcher runs within a second */
    const P = window.__planet;
    P.ledger = P.ledger && Array.isArray(P.ledger.e) ? P.ledger : { n: 0, e: [] };
    P.ledger.n = Math.max(P.ledger.n || 0, 902);
    P.ledger.e.push({ id: 901, k: 'founded', y: Math.round(P.year), text: NEW_TEXT, t: 1, tn: 'Alder', c: [{ w: "the new world's own founding cause" }] });
    P.ledger.e.push({ id: 902, k: 'plague', y: Math.round(P.year), text: NEW_TEXT, t: 2, tn: 'Beech', c: [{ w: "the new world's own plague cause" }] });
    window.__lsShell.setTray('journal');
    await new Promise(r => setTimeout(r, 700));
    const rows = [...document.querySelectorAll('#ls-journal-list li[data-j]')];
    const text = r => ((r.querySelector('.ls-jt') || {}).textContent || '');
    return { entries: window.__journal().entries.map(e => ({ lid: e.lid, text: e.text, w: e.sub && e.sub.w })),
      lids: rows.map(r => r.dataset.jlid || null),
      oldRows: rows.filter(r => text(r) === 'The same words were shown twice.' || /quiet season|He said/.test(text(r))).length,
      newRows: rows.filter(r => text(r) === NEW_TEXT).length, year: Math.round(P.year) };
  }, { NEW_TEXT });
  const a3 = await clickLid(902), b3 = await clickLid(901);
  const seededRows = Object.fromEntries(replaced.entries.filter(e => e.lid !== null).map(e => [String(e.lid), e.text]));
  check('LS-JOURNAL-R04 a replaced world clears the Journal, with no test reset involved',
    !!(replaced.oldRows === 0 && replaced.newRows === 2 && replaced.lids.includes('902') && replaced.lids.includes('901')
      && seededRows['902'] === NEW_TEXT && seededRows['901'] === NEW_TEXT && replaced.year > 100),
    JSON.stringify({ oldRows: replaced.oldRows, newRows: replaced.newRows, lids: replaced.lids.filter(Boolean),
      ledgerRows: replaced.entries.filter(e => e.lid !== null) }));
  check('LS-JOURNAL-R04 the same numeric ids in the new world resolve to the new world\'s causes',
    accepted([a3, b3], NEW), JSON.stringify({ ids: [a3 && a3.sub && a3.sub.id, b3 && b3.sub && b3.sub.id],
      causes: NEW.map(x => x.cause) }));

  const stale = await page.evaluate(async b => {
    const real = Story.show, seen = [];
    Story.show = (sub, lead) => { const ex = real(sub, lead); seen.push({ body: (document.querySelector('.st-why') || {}).innerText || '' }); return ex; };
    Story.show(b.sub, b.text);
    Story.show = real;
    return seen[0];
  }, before);
  check('LS-JOURNAL-R04 a subject kept from the old world never resolves against the new one',
    /* DESIGN-001 decision 5 (duet-R32) words the wrong-world case as its own state; either wording proves the subject did not resolve */
    !!(stale && /cause not recorded|belongs to another world\. Its record is unavailable here/i.test(stale.body) && !/the new world/.test(stale.body)),
    JSON.stringify({ body: stale && stale.body && stale.body.slice(0, 200) }));

  /* J-A05: the cursor belonged to the old world. The new world is given the OLD number the cursor had already seen; if the
     cursor had survived the replacement this record would be skipped, so its appearance is the proof it was cleared. */
  const jA05 = await page.evaluate(async reuse => {
    const P = window.__planet, L = P.ledger || (P.ledger = { n: 0, e: [] });
    /* the next real record takes the old world's number, and exactly one entry in this world carries it: the cursor's
       question is about the NUMBER, so the world must not already hold a different record with it */
    L.e = L.e.filter(x => x.id < reuse); L.n = reuse - 1;
    const id = Ledger.add(P, 'drought', { text: 'A dry year took an old number.', c: [Ledger.W('the new world had no rain for two seasons')] });
    await new Promise(r => setTimeout(r, 1900));
    window.__lsShell.setTray('journal'); await new Promise(r => setTimeout(r, 600));
    const rows = [...document.querySelectorAll('#ls-journal-list li[data-jlid="' + id + '"]')];
    const row = rows[0] || null; if (row) (row.querySelector('button.ls-why') || row).click();
    await new Promise(r => setTimeout(r, 430));
    return { want: reuse, id, rows: rows.length, inLog: window.__journal().entries.filter(e => e.lid === id).length,
      inLedger: Ledger.entries(P).filter(x => x.id === id).length,
      lids: window.__journal().entries.map(e => e.lid).slice(0, 6), sub: (window.__lastWhy || {}).sub,
      body: ((document.querySelector('.st-why') || {}).innerText || '') };
  }, jA01.id);
  check('LS-JOURNAL-J-A05 a replacement clears the cursor: the old number is ingested again, explained by the new world',
    !!(jA05.id === jA05.want && jA05.inLedger === 1 && jA05.rows === 1 && jA05.inLog === 1 && jA05.sub && jA05.sub.id === jA05.id
      && /the new world had no rain for two seasons/.test(jA05.body) && /A dry year took an old number/.test(jA05.body)),
    JSON.stringify({ want: jA05.want, got: jA05.id, rows: jA05.rows, inLog: jA05.inLog, inLedger: jA05.inLedger, lids: jA05.lids, body: jA05.body.slice(0, 140) }));

  await page.evaluate(() => { window.__lsShell.setTray(null); const c = document.querySelector('.st-why'); if (c) c.hidden = true; });
  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};

