// T28-JOURNAL-F1 — the Journal keeps the story, not the census.
//
// The yearly settlement pass writes one routine `population` row per town (sim.js, DIR-D405). A mature world has
// nine towns, so five years write forty-five census rows against the Journal's forty-row list. Before the fix the
// last-twelve seed and the live read both took every row, so a founding or a war was pushed out of the Journal
// within a year of play. After the fix both readers keep the census out of the shown list while still taking its
// ids in the cursor, and the same entry survives five years.
//
// Run: node tests/serve.js tests/v_t28_journal.js     (the default ?nostart world is replaced by the mature fixture)
const fs = require('fs'), path = require('path');

module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  await s(3500);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(500);

  const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'mature.s2w.txt'), 'utf8');
  const r = await page.evaluate(async text => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const opened = await Saves.open(text);
    Saves.apply(opened, 'fixture');
    const P = window.__planet;
    __runSteps(48 * 6);                         /* six real years: the census and the story both fill */
    if (window.__sheet) __sheet(null);
    window.__lsShell.setTray('journal');
    await wait(900);                            /* the first paint seeds the history */
    const kindOf = id => { const e = window.Ledger.get(P, id); return e && e.k; };
    const seeded = window.__journal().entries.map(e => ({ lid: e.lid, k: kindOf(e.lid) }));
    /* the entry this check follows: a real founding or war from the seed, else the oldest story entry */
    const watch = [...seeded].reverse().find(e => e.k === 'founded' || e.k === 'war') || seeded[seeded.length - 1] || null;
    const rows = [];
    for (let y = 0; y < 5; y++) {
      __runSteps(48);
      await wait(1000);                         /* the Journal's own 900 ms read */
      rows.push({ year: P.year, shown: window.__journal().entries.length });
    }
    const shown = window.__journal().entries;
    const all = window.Ledger.entries(P);
    return {
      year: P.year,
      seededN: seeded.length,
      seedCensus: seeded.filter(e => e.k === 'population').length,
      census: all.filter(e => e.k === 'population').length,
      story: all.filter(e => e.k !== 'population').length,
      watch, shownN: shown.length, shownCensus: shown.filter(e => kindOf(e.lid) === 'population').length,
      kept: !!(watch && shown.some(e => e.lid === watch.lid)), rows,
      rowsSeen: shown.map(e => kindOf(e.lid))
    };
  }, text);

  check('a mature world makes a ledger with a founding or a war to follow',
    !!(r.watch && (r.watch.k === 'founded' || r.watch.k === 'war')) && r.story > 0,
    JSON.stringify({ watch: r.watch, story: r.story, year: r.year }));
  check('the seeded Journal shows story entries, never census rows',
    r.seededN > 0 && r.seedCensus === 0 && !r.rowsSeen.includes('population'),
    JSON.stringify({ seeded: r.seededN, seedCensus: r.seedCensus, shown: r.shownN, kinds: [...new Set(r.rowsSeen)] }));
  check('five mature years write more census rows than the Journal can hold',
    r.census > 40,
    JSON.stringify({ census: r.census, story: r.story, shown: r.shownN }));
  check('the founding or war entry is still in the Journal after five years',
    r.kept === true,
    JSON.stringify({ watch: r.watch, kept: r.kept, shown: r.shownN, shownCensus: r.shownCensus, rows: r.rows }));

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
