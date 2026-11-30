// UI-003: the world's losses, read from the death archive (insight.js, lostLines).
//   node tests/t_lost_lines.js
// Display only: this checks the reading, its order and its limits, never the simulation. Retained records only — a
// discarded record keeps no name anywhere, so losses are counted and never listed — and a living lineage is never shown
// as lost, whatever the archive says.
const Insight = require('../insight.js');
let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('ok   ' + name); } else { fail++; console.log('FAIL ' + name + (detail !== undefined ? ' — ' + detail : '')); }
}

const planet = o => Object.assign({ animals: [], fungi: [], species: [] }, o);
const rec = over => Object.assign({ id: 7, kind: 'plant', name: 'Fern', parent: 0, parentName: '', born: 0, died: 42, group: 7 }, over || {});
const archive = over => Object.assign({
  chain: [], shape: [], dropped: 0, droppedProtected: 0, deathsTotal: 0, deathsRecorded: 0, deathsRetained: 0, tombDropped: 0,
  tomb: { id: new Uint32Array(256), why: new Uint8Array(256), len: 0 }
}, over || {});
const ring = (len, dropped) => archive({ tomb: { id: new Uint32Array(256), why: new Uint8Array(256), len }, tombDropped: dropped || 0 });
const ids = L => L.rows.map(r => r.id);

// 1. nothing to read: no archive at all, and an archive that has recorded no death
{
  const A = Insight.lostLines(planet({}), 8);
  check('a world with no archive reads as empty', A.rows.length === 0 && A.held === 0 && A.lost === 0 && A.total === 0, JSON.stringify(A));
  const B = Insight.lostLines(planet({ deadLines: archive() }), 8);
  check('an archive with no deaths reads as empty too', B.rows.length === 0 && B.held === 0 && B.lost === 0 && B.total === 0, JSON.stringify(B));
  const C = Insight.lostLines(planet({ deadLines: {} }), 8);
  check('a half-built archive object does not throw', C.rows.length === 0 && C.held === 0, JSON.stringify(C));
}

// 2. newest first, and the limit is a limit on rows only
{
  const chain = [rec({ id: 1, died: 10 }), rec({ id: 2, died: 20 }), rec({ id: 3, died: 30 })];
  const L = Insight.lostLines(planet({ deadLines: archive({ chain, deathsTotal: 3 }) }), 8);
  check('the most recent death is the first row', ids(L).join(',') === '3,2,1', ids(L).join(','));
  check('held counts every retained record, not just the shown ones', L.held === 3 && L.total === 3, JSON.stringify({ held: L.held, total: L.total }));
  const M = Insight.lostLines(planet({ deadLines: archive({ chain, deathsTotal: 3 }) }), 2);
  check('n limits the rows', M.rows.length === 2 && ids(M).join(',') === '3,2', ids(M).join(','));
  check('and leaves the counts alone', M.held === 3 && M.total === 3, JSON.stringify({ held: M.held, total: M.total }));
  const Z = Insight.lostLines(planet({ deadLines: archive({ chain, deathsTotal: 3 }) }), 0);
  check('n = 0 shows no row but still reports the record', Z.rows.length === 0 && Z.held === 3, JSON.stringify({ rows: Z.rows.length, held: Z.held }));
}

// 3. the default limit is eight
{
  const chain = []; for (let i = 1; i <= 12; i++) chain.push(rec({ id: i, name: 'L' + i, died: i }));
  const L = Insight.lostLines(planet({ deadLines: archive({ chain, deathsTotal: 12 }) }));
  check('with no n, eight records are shown', L.rows.length === 8 && L.held === 12, JSON.stringify({ rows: L.rows.length, held: L.held }));
  check('and they are the eight newest', ids(L).join(',') === '12,11,10,9,8,7,6,5', ids(L).join(','));
}

// 4. a living lineage is never listed as lost, whatever the archive says
{
  const chain = [rec({ id: 2, name: 'Old Fern' }), rec({ id: 3, name: 'Moss' }), rec({ id: 4, name: 'Ash' })];
  const P = planet({ species: [{ id: 3, name: 'Moss', share: 0.1 }], deadLines: archive({ chain, deathsTotal: 3 }) });
  const L = Insight.lostLines(P, 8);
  check('a living id in the chain is skipped', ids(L).join(',') === '4,2', ids(L).join(','));
  check('skipping one does not disturb the order of the rest', L.rows[0].name === 'Ash' && L.rows[1].name === 'Old Fern', JSON.stringify(L.rows.map(r => r.name)));
}

// 5. a lifespan is claimed only when a birth year is recorded
{
  const L = Insight.lostLines(planet({ deadLines: archive({ chain: [rec({ born: 10, died: 40 }), rec({ id: 8, born: 0, died: 12 })] }) }), 8);
  check('a recorded birth gives a lifespan', L.rows[1].years === 30, JSON.stringify(L.rows[1]));
  check('an absent birth year gives no lifespan and invents no year', L.rows[0].years === null && L.rows[0].born === 0, JSON.stringify(L.rows[0]));
}

// 6. parent and kingdom pass through as recorded
{
  const chain = [rec({ id: 1, kind: 'plant', parentName: 'Fern' }), rec({ id: 2, kind: 'fungus', parentName: '' }), rec({ id: 3, kind: 'animal', parentName: 'Grazers' })];
  const L = Insight.lostLines(planet({ deadLines: archive({ chain }) }), 8);
  check('the kingdom of each record is kept', L.rows.map(r => r.kind).join(',') === 'animal,fungus,plant', L.rows.map(r => r.kind).join(','));
  check('a parent name is kept, and an absent one stays empty', L.rows[0].parentName === 'Grazers' && L.rows[1].parentName === '', JSON.stringify(L.rows.map(r => r.parentName)));
}

// 7. losses are counted from the tombstone ring, and never attributed to a line
{
  const L = Insight.lostLines(planet({ deadLines: ring(3, 4) }), 8);
  check('lost is the ring length plus the tombstones dropped beyond it', L.lost === 7, JSON.stringify({ lost: L.lost }));
  check('lost records add no row: a discarded record has no name to show', L.rows.length === 0 && L.held === 0, JSON.stringify({ rows: L.rows.length, held: L.held }));
}

// 8. reading changes nothing, and the result cannot be used to change the archive
{
  const chain = [rec({ id: 1, name: 'A', died: 5 }), rec({ id: 2, name: 'B', died: 9 }), rec({ id: 3, name: 'C', died: 14 })];
  const P = planet({ deadLines: archive({ chain, deathsTotal: 3 }) });
  const before = JSON.stringify(chain);
  const L = Insight.lostLines(P, 2);
  check('a read leaves the chain as it was, in order', JSON.stringify(chain) === before, JSON.stringify(chain));
  check('the chain is not sorted in place', chain[0].id === 1 && chain[2].id === 3, chain.map(e => e.id).join(','));
  L.rows[0].name = 'tampered'; L.rows[0].died = -1; L.rows[0].years = 999;
  check('a row is a copy, not the archive\'s own object', JSON.stringify(chain) === before && Insight.lostLines(P, 2).rows[0].name === 'C', L.rows[0].name);
}

// 9. the real archive: 20 deaths in one world, read back newest first
{
  const T = require('./lib.js');
  const P = T.openFixture('realms.s2w.txt').cur;
  P.deadLines = archive();
  const alive = new Set([...P.species, ...P.fungi, ...P.animals].map(x => x.id));
  for (let i = 1; i <= 20; i++) P.recordDeath({ id: 500000 + i, name: 'Gone' + i, cover: null, born: 0, parent: 0, parentName: '' }, 'plant');
  const L = Insight.lostLines(P, 8);
  check('a real world reads back its eight newest records', L.rows.length === 8 && L.rows[0].id === 500020 && L.rows[7].id === 500013, ids(L).join(','));
  check('every shown id is genuinely dead', L.rows.every(r => !alive.has(r.id)), ids(L).filter(i => alive.has(i)).join(','));
  check('held equals the chain the archive now holds', L.held === P.deadLines.chain.length && L.held === 20, JSON.stringify({ held: L.held, chain: P.deadLines.chain.length }));
  check('the names come from the records, not from an index', L.rows.every(r => r.name === 'Gone' + (r.id - 500000)), JSON.stringify(L.rows.map(r => r.name)));
  check('a real world\'s counts agree with its own archive', L.total === 20 && L.lost === 0, JSON.stringify({ total: L.total, lost: L.lost }));
}

console.log(`${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
