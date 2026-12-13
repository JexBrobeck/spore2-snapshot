'use strict';
/* CLAUDE-R398 part 7 — SETTLE conservation, read-only (M3 prerequisite, SPEC-M3-FIRST-PEOPLE-001 r4 §10).
   The question: over a long continuation, does every settlement's population reconcile each year with
     (a) its households, and
     (b) the change in the people's total, with nothing created or lost outside births, deaths and migration?
   This probe reads the model as it stands and changes nothing in it. It measures, year by year:
     1. each town's people (st.size) against its households (wealth.js householdsOf(st) and st.hh sum);
     2. the change in the planet's people (the sum of every town's size) against the flows the model records:
        'founded' and 'abandoned' ledger entries and the people moved by 'migrated' entries (which the code moves
        from one town to another, so they net to zero across the planet);
     3. the part of each year's change that no recorded flow explains. The model's size follows a food target
        (sim.js settlements step), so this part is the case the spec asks about: people who appear or vanish with
        no birth, death or migration behind them.
   Run: node tests/v_settle_conservation.js   (YEARS=n for a longer continuation; default 120)
   Read-only: no product file is touched, and this file is not registered in tests/run.js. */
const T = require('./lib.js'), { check, num, done, openFixture } = T;
const Wk = require(T.GAME + '/wealth.js'), Lg = require(T.GAME + '/ledger.js');

const YEARS = Math.max(1, +(process.env.YEARS || 120));
const people = p => (p.settlements || []).reduce((t, st) => t + (st.size || 0), 0);
const sumK = st => (st.hh || []).reduce((t, h) => t + (h.k || 0), 0);
const ids = p => new Map((p.settlements || []).map(st => [st.id, st]));

/** One fixture, one year at a time. Returns what was measured, never a verdict on its own. */
function run(name) {
  const p = openFixture(name).cur;
  p.sliced = false;
  const R = { name, years: 0, townYears: 0,
    hhOff: 0, hhWorst: 0, hhWorstAt: '', hhStale: 0, hhStaleAt: '',
    unattributed: 0, unattributedYears: 0, firstUnattributed: null, worstYear: { n: 0, y: 0, where: '' },
    founded: 0, foundedPeople: 0, abandoned: 0, abandonedPeople: 0, migrated: 0, migratedPeople: 0,
    people0: people(p), people1: people(p), towns0: (p.settlements || []).length, towns1: 0 };
  let lastEntry = (Lg.entries(p).slice(-1)[0] || { id: 0 }).id;
  let before = ids(p), beforeTotal = people(p);
  for (let y = 0; y < YEARS; y++) {
    p.runYears(1);
    R.years++;
    const after = ids(p), afterTotal = people(p);
    /* 1. households against people, in the year just lived */
    for (const st of after.values()) {
      if (!st.hh || !st.hh.length) continue;            /* a town before its first wealth pass has no lines yet */
      R.townYears++;
      const want = Wk.householdsOf(st), got = sumK(st), off = Math.abs(got - want);
      if (off > R.hhWorst) { R.hhWorst = off; R.hhWorstAt = `${st.name} (id ${st.id}) at year ${p.year}, ${got.toFixed(3)} households against ${want.toFixed(3)} expected`; }
      if (off > 1) { R.hhOff++; (R.hhCases || (R.hhCases = [])).length < 6 && R.hhCases.push(`${st.name} (id ${st.id}) year ${p.year}: ${got.toFixed(3)} households, ${want.toFixed(3)} expected, size ${st.size}, size last year ${before.get(st.id) ? before.get(st.id).size : 'new'}, ${st.hh.length} lines`); }
      /* one year behind is a different fault from plain drift: name it */
      const prevSize = before.get(st.id) ? before.get(st.id).size : null;
      if (off > 1 && prevSize !== null && Math.abs(got - Math.max(1, prevSize / 5)) < 1e-9) { R.hhStale++; R.hhStaleAt = R.hhStaleAt || `${st.name} (id ${st.id}) at year ${p.year} still carries year ${p.year - 1}'s people`; }
    }
    /* 2. the recorded flows of this year, read from the ledger's own entries */
    const fresh = Lg.entries(p).filter(e => e.id > lastEntry);
    if (fresh.length) lastEntry = fresh[fresh.length - 1].id;
    let founded = 0, abandoned = 0, migrated = 0;
    const born = fresh.filter(e => e.k === 'founded').map(e => e.t);
    const lost = fresh.filter(e => e.k === 'abandoned').map(e => e.t);
    for (const id of born) { const st = after.get(id); if (!st || before.has(id)) continue; founded += st.size || 0; R.founded++; }
    for (const id of lost) { const st = before.get(id); if (!st || after.has(id)) continue; abandoned += st.size || 0; R.abandoned++; }
    for (const e of fresh) if (e.k === 'migrated' && e.d && typeof e.d.n === 'number') { migrated += e.d.n; R.migrated++; R.migratedPeople += e.d.n; }
    R.foundedPeople += founded; R.abandonedPeople += abandoned;
    /* 3. what no flow explains: the planet's people moved by an amount the flows do not account for */
    const moved = afterTotal - beforeTotal;
    /* migration moves people between towns, so across the planet it adds nothing; a town founded or abandoned takes
       its people with it, which is its own kind of creation unless the spec counts it */
    const explained = founded - abandoned;
    const unexplained = moved - explained;
    if (unexplained !== 0) {
      R.unattributed += unexplained; R.unattributedYears++;
      if (R.firstUnattributed === null) R.firstUnattributed = `year ${p.year}: ${unexplained > 0 ? '+' : ''}${Math.round(unexplained)} people with no birth, death or migration (towns ${before.size} → ${after.size}, people ${Math.round(beforeTotal)} → ${Math.round(afterTotal)})`;
      if (Math.abs(unexplained) > Math.abs(R.worstYear.n)) R.worstYear = { n: unexplained, y: p.year, where: `${Math.round(beforeTotal)} → ${Math.round(afterTotal)} people, ${founded ? 'founded ' + Math.round(founded) : 'no founding'}, ${abandoned ? 'abandoned ' + Math.round(abandoned) : 'no abandonment'}` };
    }
    before = after; beforeTotal = afterTotal;
  }
  R.people1 = people(p); R.towns1 = (p.settlements || []).length;
  R.pace = { geo: p.p && p.p.geo, yearStep: p.yearStep ? p.yearStep() : null };
  return R;
}

const out = [run('mature.s2w.txt'), run('realms.s2w.txt')];
for (const R of out) {
  console.log(`--- ${R.name}: ${R.years} years, ${R.towns0} → ${R.towns1} towns, ${Math.round(R.people0)} → ${Math.round(R.people1)} people`);
  check(`${R.name}: every town carries the households of its people in the year just lived`,
    R.hhOff === 0, '0 town-years more than 1 household off',
    `${R.hhOff} of ${R.townYears} town-years; worst ${R.hhWorst.toFixed(3)} households — ${R.hhWorstAt || 'none'}`);
  check(`${R.name}: the planet's people change only with a recorded flow`,
    R.unattributedYears === 0, '0 uncontrolled people in every year',
    `${R.unattributedYears} of ${R.years} years carry ${Math.round(R.unattributed)} people no birth, death or migration explains; first ${R.firstUnattributed || 'none'}`);
  num('settle.' + R.name.replace(/\..*/, ''), { years: R.years, people0: Math.round(R.people0), people1: Math.round(R.people1),
    towns: R.towns1, founded: R.founded, foundedPeople: Math.round(R.foundedPeople), abandoned: R.abandoned, abandonedPeople: Math.round(R.abandonedPeople),
    migrated: R.migrated, migratedPeople: Math.round(R.migratedPeople), unattributed: Math.round(R.unattributed), unattributedYears: R.unattributedYears,
    hhOff: R.hhOff, hhWorst: +R.hhWorst.toFixed(3) });
  console.log(`   pace: geo ${R.pace.geo}, year step ${R.pace.yearStep}; household mismatches: ${(R.hhCases || []).join(' | ') || 'none'}`);
  if (R.hhOff) console.log(`   households off in ${R.hhStale} of those town-years by exactly the previous year's people${R.hhStaleAt ? ' — ' + R.hhStaleAt : ''}`);
  if (R.unattributedYears) console.log(`   the largest single year: ${R.worstYear.where}, year ${R.worstYear.y} (${R.worstYear.n > 0 ? '+' : ''}${Math.round(R.worstYear.n)})`);
}
done();
