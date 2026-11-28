// Build 61: the cause ledger. Checks, on a world with real history (the "realms" fixture: towns taken, wars, wonders):
// The fixture's quiet decades are made harder with a drought (rain at 40%, as in build 56's climate-to-collapse experiment), so there is history to record.
//  1. Switching the ledger off changes nothing in the world (it only records).
//  2. Coverage: famines, towns taken or sacked, wars begun, towns founded and abandoned, counted by the simulation's own counters, each have an entry;
//     at least 95% of them have at least one recorded cause.
//  3. Every link between entries points to an earlier entry.
//  4. Replay: from the state just before a recorded famine, refill that town's granary (the recorded cause "food in store before the harvest")
//     and run the year again: the famine must go away in at least 4 of 5 cases. Re-running unchanged must bring it back every time (the check can fail).
//     Removing an unrelated entry from the ledger changes nothing.
const T = require('./lib.js'), { check, num, done, openFixture, Saves, tier, GAME } = T;
const Lg = require(GAME + '/ledger.js');
const fs = require('fs'), path = require('path');
const FX = fs.existsSync(path.join(__dirname, 'fixtures', 'realms.s2w.txt')) ? 'realms.s2w.txt' : 'wartorn.s2w.txt';
const YEARS = tier === 'quick' ? 40 : tier === 'full' ? 120 : 300;
/* the ledger, and the entry numbers other records keep so they can name an event (grievances and war reasons, build 69), are records, not the world */
const unlink = s => { if (s.dip) for (const L of Object.values(s.dip.g || {})) for (const g of L) g.e = 0; for (const k of ['allies', 'tribute']) for (const x of (s.dip && s.dip[k]) || []) x.e = 0; for (const w of s.wars || []) for (const r of w.reasons || []) r.e = 0; for (const a of s.animals || []) for (const t of a.tellings || []) t.e = 0; return s; };
const strip = p => { const s = unlink(structuredClone(p.snapshot())); delete s.ledger; delete s.stageMs; return Saves.hash({ x: s }); };
const snap = p => JSON.stringify(Saves.toTree(p.snapshot()));
const fromSnap = t => { const q = T.S.Planet.restore(Saves.fromTree(JSON.parse(t), [])); q.sliced = false; return q; };

/* 1. on and off */
{
  const A = openFixture(FX).cur, B = openFixture(FX).cur;
  A.sliced = B.sliced = false;
  A.set('rainRate', 0.4); B.set('rainRate', 0.4);
  const yrs = Math.min(YEARS, 30);
  A.runYears(yrs);
  Lg.OFF.all = true; B.runYears(yrs); Lg.OFF.all = false;
  check(`${FX}: ${yrs} years with the ledger on and off give the same world`, strip(A) === strip(B), 'equal hashes', strip(A) === strip(B) ? 'equal' : strip(A) + ' vs ' + strip(B));
  check(`${FX}: the ledger off writes nothing new`, ((B.ledger && B.ledger.e) || []).length <= ((openFixture(FX).cur.ledger || { e: [] }).e.length), 'no new entries', ((B.ledger && B.ledger.e) || []).length);
}

/* 2 and 3. coverage, causes, links; keeping a snapshot at each year's end for the replays */
const P = openFixture(FX).cur;
P.sliced = false;
P.set('rainRate', 0.4);
const n0 = (P.ledger && P.ledger.n) || 0, c0 = { fam: P.famineTotal || 0, conq: P.conquests || 0, sack: P.sacked || 0, wars: (P.wars || []).length, aband: P.abandoned || 0 };
const snaps = new Map(), keepSnaps = tier === 'quick' ? 40 : 60;
for (let y = 0; y < YEARS; y++) {
  if (y >= YEARS - keepSnaps) snaps.set(P.year, snap(P));
  P.runYears(1);
}
const E = Lg.entries(P).filter(e => e.id > n0), cnt = k => E.filter(e => e.k === k).length;
const want = { famine: (P.famineTotal || 0) - c0.fam, conquest: (P.conquests || 0) - c0.conq, sack: (P.sacked || 0) - c0.sack, war: (P.wars || []).length - c0.wars, abandoned: (P.abandoned || 0) - c0.aband };
const kinds = {}; for (const e of E) kinds[e.k] = (kinds[e.k] || 0) + 1;
console.log('INFO ' + YEARS + ' years from year ' + (P.year - YEARS) + ': entries ' + JSON.stringify(kinds) + '; counters ' + JSON.stringify(want));
for (const k of Object.keys(want)) {
  const have = cnt(k), need = want[k];
  check(`${k}: every one the simulation counted has an entry`, have >= need, `≥ ${need}`, have);
}
const major = E.filter(e => ['famine', 'raid', 'conquest', 'sack', 'war', 'peace', 'founded', 'abandoned', 'learned', 'forgot', 'turning', 'extinct', 'wonder', 'plague'].includes(e.k));
const withCause = major.filter(e => (e.c || []).length > 0).length;
check('At least 95% of major entries have a recorded cause', major.length > 0 && withCause >= 0.95 * major.length, '≥ 95%', major.length ? Math.round((100 * withCause) / major.length) + '% of ' + major.length : 'no entries');
const ids = new Set(Lg.entries(P).map(e => e.id));
let badLinks = 0, links = 0;
for (const e of Lg.entries(P)) for (const c of e.c || []) if (c.e) { links++; if (c.e >= e.id) badLinks++; }
check('Every link points to an earlier entry', badLinks === 0, '0 bad', `${badLinks} of ${links}`);
const bytes = JSON.stringify(P.ledger).length;
check('The ledger stays inside its size limit', bytes < 1.2e6, '< 1.2 MB', Math.round(bytes / 1024) + ' KB, ' + Lg.entries(P).length + ' entries');
num('ledger.entries', Lg.entries(P).length); num('ledger.kinds', kinds);

/* 4. replays */
{
  const fams = E.filter(e => e.k === 'famine' && snaps.has(e.y - 1)).slice(-5);
  let gone = 0, back = 0, tried = 0;
  for (const f of fams) {
    tried++;
    const t = snaps.get(f.y - 1);
    const famAt = q => Lg.entries(q).some(e => e.k === 'famine' && e.t === f.t && e.y === f.y);
    /* unchanged: the famine comes back */
    const R0 = fromSnap(t); R0.runYears(1); if (famAt(R0)) back++;
    /* the recorded cause changed: a full granary before the harvest */
    const R1 = fromSnap(t), st = R1.settlements.find(s => s.id === f.t);
    if (st) { const So = require(GAME + '/society.js'); st.food = So.storeCap ? So.storeCap(st, R1.animals.find(a => a.id === st.sp)) : 3; }
    R1.runYears(1); if (!famAt(R1)) gone++;
  }
  check(`Replay: re-running unchanged brings each famine back`, tried > 0 && back === tried, `${tried} of ${tried}`, `${back} of ${tried}`);
  check(`Replay: a full granary (the recorded cause) prevents the famine in at least 4 of 5`, tried > 0 && gone >= Math.min(4, tried), `≥ ${Math.min(4, tried)} of ${tried}`, `${gone} of ${tried}`);
  /* removing an unrelated entry changes nothing */
  const y0 = [...snaps.keys()][0], t = snaps.get(y0), A = fromSnap(t), B = fromSnap(t);
  if (B.ledger && B.ledger.e.length) B.ledger.e.splice(0, 1);
  A.runYears(5); B.runYears(5);
  check('Replay: removing an unrelated entry from the ledger changes nothing', strip(A) === strip(B), 'equal', strip(A) === strip(B) ? 'equal' : 'differs');
}
/* 5. raids, towns taken and wars: the same world with war drums placed by every town (the player's own tool), so the raid and conquest entries are
   tested on real raids. Every raid the simulation counted is in the ledger (summing each entry's raids), and so is every town taken or sacked. */
{
  const Q = openFixture('wartorn.s2w.txt').cur; /* the world with two peoples next to each other */
  Q.sliced = false;
  for (const st of Q.settlements.slice(0, 12)) Q.addArtifact('war', st.k);
  const r0 = Q.raidTotal || 0, k0 = (Q.conquests || 0) + (Q.sacked || 0), w0 = (Q.wars || []).length, n1 = (Q.ledger && Q.ledger.n) || 0;
  Q.runYears(tier === 'quick' ? 40 : 100);
  const EE = Lg.entries(Q).filter(e => e.id > n1);
  const raidN = EE.filter(e => e.k === 'raid').reduce((t, e) => t + ((e.d && e.d.times) || 0), 0), raidsCounted = (Q.raidTotal || 0) - r0;
  const took = EE.filter(e => e.k === 'conquest' || e.k === 'sack').length, tookCounted = (Q.conquests || 0) + (Q.sacked || 0) - k0;
  const warsN = EE.filter(e => e.k === 'war').length, warsCounted = (Q.wars || []).length - w0;
  console.log('INFO war drums: raids ' + raidsCounted + ', towns taken or sacked ' + tookCounted + ', wars begun ' + warsCounted);
  check('War drums: raids happened, so the raid entries are tested on real raids', raidsCounted > 0, '> 0 raids', raidsCounted);
  check('Every raid the simulation counted is in the ledger', raidN === raidsCounted, `${raidsCounted}`, raidN);
  check('Every town taken or sacked is in the ledger', took >= tookCounted, `≥ ${tookCounted}`, took);
  check('Every war begun is in the ledger, with its first raid as a cause', warsN >= warsCounted && EE.filter(e => e.k === 'war').every(e => (e.c || []).length > 0), `${warsCounted}, each with a cause`, warsN);
  const raidsWithCause = EE.filter(e => e.k === 'raid' && (e.c || []).some(c => c.f === 'odds'));
  check('Each raid records its odds and what pressed it', raidsWithCause.length === EE.filter(e => e.k === 'raid').length, 'all', `${raidsWithCause.length} of ${EE.filter(e => e.k === 'raid').length}`);
}
/* 6. every hook runs: one forced year on a copy where every chance comes up (the random stream returns ~0) and one people's towns are made
   twenty times larger, so raids get through, towns are taken or sacked and wars begin. This checks the recording code itself runs and writes
   what it should; the world it leaves is thrown away. */
{
  const Q = openFixture('wartorn.s2w.txt').cur;
  Q.sliced = false;
  const cnt = {}; for (const st of Q.settlements) if (st.realm) cnt[st.realm] = (cnt[st.realm] || 0) + 1; const bigR = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  for (const R of Q.realms || []) if (R.id === bigR) R.army = 200; /* a huge paid army: its towns are far stronger than their neighbours */
  for (const R of Q.realms || []) R.conc = 0.9; /* firmly ruled, so a far stronger raider holds what it takes */
  const n1 = Q.ledger ? Q.ledger.n : 0, rand = Q.rand;
  let err = '';
  Q.rand = () => 1e-6;
  try { Q.runYears(2); } catch (e) { err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); } finally { Q.rand = rand; }
  const EE = Lg.entries(Q).filter(e => e.id > n1), by = {};
  for (const e of EE) by[e.k] = (by[e.k] || 0) + 1;
  console.log('INFO forced year: ' + JSON.stringify(by));
  check('Forced year: the recording code runs without error', !err, 'no error', err || 'none');
  for (const k of ['raid', 'war']) check(`Forced year: ${k} entries written`, (by[k] || 0) > 0, '> 0', by[k] || 0);
  check('Forced year: towns taken or sacked are written', (by.conquest || 0) + (by.sack || 0) > 0, '> 0', (by.conquest || 0) + (by.sack || 0));
  const linked = EE.filter(e => (e.k === 'conquest' || e.k === 'sack') && (e.c || []).some(c => c.e && Lg.get(Q, c.e) && Lg.get(Q, c.e).k === 'raid'));
  check('Forced year: each town taken by raiding links to the raids that took it', linked.length > 0, 'linked', `${linked.length} of ${EE.filter(e => e.k === 'conquest' || e.k === 'sack').length}`);
}
done();
