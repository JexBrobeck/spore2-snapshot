// UI-002: what became of a lineage, read from the death archive (insight.js, fate).
//   node tests/t_lineage_fate.js
// Display only: this checks the reading and its wording, never the simulation. The five states are different statements:
//   alive      a living lineage holds this id
//   held       its death record is in the chain
//   lost       its id is in the tombstone ring: the death record was discarded
//   unknown    nothing names it, and tombstones have themselves been lost
//   unrecorded nothing names it, and no tombstone loss is recorded
// A global loss counter can never establish that this particular id was among the lost records.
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
const tombOf = ids => ({ id: Uint32Array.from(ids.concat(new Array(256 - ids.length).fill(0))),
  why: Uint8Array.from(ids.map(() => 1).concat(new Array(256 - ids.length).fill(0))), len: ids.length });

// 1. a living lineage, and the living lists win over a record planted against them
{
  const P = planet({ species: [{ id: 2, name: 'Fern', share: 0.3 }] });
  const F = Insight.fate(P, 2);
  check('a living lineage is alive', F.state === 'alive' && F.alive === true && F.kind === 'plant', JSON.stringify(F));
  check('the alive sentence', F.sentence === 'Fern lives now.', F.sentence);
  const P2 = planet({ species: [{ id: 2, name: 'Fern', share: 0.3 }], deadLines: archive({ chain: [rec({ id: 2 })], tomb: tombOf([2]) }) });
  const F2 = Insight.fate(P2, 2);
  check('a living lineage is never shown as dead, whatever the archive says', F2.state === 'alive' && F2.tomb === true, JSON.stringify(F2));
}

// 2. a death record held in the chain
{
  const P = planet({ deadLines: archive({ chain: [rec({ id: 5, name: 'Moss', died: 42 })] }) });
  const F = Insight.fate(P, 5);
  check('a chain entry is held', F.state === 'held' && F.chain.died === 42 && F.kind === 'plant', JSON.stringify(F));
  check('the held sentence names the year of death', F.sentence === 'Moss died in year 42; its death record is held.', F.sentence);
}

// 3. its death record discarded: the id is in the tombstone ring
{
  const P = planet({ deadLines: archive({ dropped: 1, tomb: tombOf([6]) }), markLine: { id: 6, name: 'Ash' } });
  const F = Insight.fate(P, 6);
  check('a tombstoned record is lost, not unknown', F.state === 'lost' && F.tomb === true && F.chain === null, JSON.stringify(F));
  check('the lost sentence says the record was discarded', F.sentence === 'Ash died, and its death record was discarded when the archive overflowed; what became of it is no longer known.', F.sentence);
}

// 4. dropped alone is not evidence of irretrievable loss: an evicted record keeps its tombstone
{
  const P = planet({ deadLines: archive({ dropped: 44, tomb: tombOf([6]) }), markLine: { id: 6, name: 'Ash' } });
  check('dropped > 0 with a tombstone is still lost', Insight.fate(P, 6).state === 'lost');
  const Q = planet({ deadLines: archive({ dropped: 44, markLine: { id: 8, name: 'Ghost' } }) });
  const F = Insight.fate(Q, 8);
  check('dropped > 0 with no tombstone loss is unrecorded, not unknown', F.state === 'unrecorded' && F.tombDropped === 0, JSON.stringify(F));
}

// 5. tombstone loss makes an absent id unknown, and the sentence claims only that much
{
  const P = planet({ deadLines: archive({ dropped: 300, tombDropped: 44 }), markLine: { id: 8, name: 'Ghost' } });
  const F = Insight.fate(P, 8);
  check('a lost tombstone makes an unseen id unknown', F.state === 'unknown' && F.tombDropped === 44 && F.tomb === false, JSON.stringify(F));
  check('the unknown sentence claims neither existence nor record',
    F.sentence === 'There is no surviving evidence of whether Ghost was ever recorded.', F.sentence);
  check('unknown and unrecorded are not the same state', Insight.fate(planet({ deadLines: archive() }), 8).state === 'unrecorded');
}

// 6. no archive at all: unrecorded, and the sentence says only that
{
  const P = planet({ markLine: { id: 8, name: 'Ghost' } });
  const F = Insight.fate(P, 8);
  check('a world with no archive has no record, not a loss', F.state === 'unrecorded' && F.archive === false, JSON.stringify(F));
  check('the unrecorded sentence denies the inference', F.sentence === 'No record of Ghost is kept. That is not evidence that it never existed.', F.sentence);
  check('an unnamed id still gets an honest label', Insight.fate(planet({}), 999).sentence === 'No record of a lineage of this world is kept. That is not evidence that it never existed.');
}

// 7. a name is taken from the chain, from a living descendant's parent name, or from the mark; never invented
{
  const fromKid = planet({ animals: [{ id: 3, name: 'C', pop: 5, parent: 7, parentName: 'Fern' }], deadLines: archive() });
  check('a descendant keeps the parent name', Insight.fate(fromKid, 7).name === 'Fern', Insight.fate(fromKid, 7).name);
  const fromChain = planet({ deadLines: archive({ chain: [rec({ id: 7, name: 'Old Moss' })] }) });
  check('the chain supplies the name when nothing lives', Insight.fate(fromChain, 7).name === 'Old Moss');
}

// 8. the real archive: 300 deaths, then enough more to overflow the tombstones
{
  const T = require('./lib.js');
  const P = T.openFixture('realms.s2w.txt').cur;
  P.deadLines = archive();
  const aliveId = P.species.length ? P.species[0].id : P.animals[0].id;
  const dead = id => P.recordDeath({ id, name: 'D' + id, cover: null, born: 0, parent: 0, parentName: '' }, 'plant');
  for (let i = 1; i <= 300; i++) dead(10000 + i);
  const A = P.deadLines;
  check('300 real deaths evict 44 records and write a tombstone for each', A.dropped === 44 && A.tomb.len === 44 && A.tombDropped === 0,
    JSON.stringify({ dropped: A.dropped, len: A.tomb.len, tombDropped: A.tombDropped }));
  const held = Insight.fate(P, 10300), lost = Insight.fate(P, 10001), unseen = Insight.fate(P, 999999);
  check('the newest death is held', held.state === 'held' && held.chain.died === P.year, JSON.stringify({ s: held.state, died: held.chain && held.chain.died, year: P.year }));
  check('the first evicted record is lost', lost.state === 'lost' && lost.tomb === true, lost.state);
  check('an unseen id is not unknown while no tombstone is lost', unseen.state === 'unrecorded', JSON.stringify({ s: unseen.state, td: unseen.tombDropped }));
  check('a living lineage is still alive after 300 deaths', Insight.fate(P, aliveId).state === 'alive');
  for (let i = 1; i <= 300; i++) dead(20000 + i);
  check('a full ring latches tombDropped', P.deadLines.tombDropped > 0, P.deadLines.tombDropped);
  check('and only then does an unseen id become unknown', Insight.fate(P, 999999).state === 'unknown');
  check('the unknown sentence does not name a year or a certainty',
    Insight.fate(P, 999999).sentence === 'There is no surviving evidence of whether a lineage of this world was ever recorded.');
}

// 9. reading a fate never changes the world, and the result cannot be used to change it either
{
  const T = require('./lib.js');
  const P = T.openFixture('realms.s2w.txt').cur;
  P.recordDeath({ id: 777001, name: 'Witness', cover: null, born: 0, parent: 0, parentName: '' }, 'plant');
  /* a complete, stable picture of the world: every field of every lineage, every archive record and its order, the
   * tombstone ring, every counter. Functions are dropped; typed arrays are compared by content. */
  const snap = () => JSON.stringify(P, (k, v) => {
    if (typeof v === 'function') return undefined;
    if (v instanceof Uint32Array || v instanceof Uint8Array) return Array.from(v);
    return v;
  });
  const before = snap();
  /* the picture must be complete enough to notice a single changed field, or the invariant above would be vacuous */
  check('the snapshot covers the archive and the lineages themselves', before.length > 2000 && before.includes('Witness') && before.includes('"species"'), before.length);
  const probe = P.species[0] || P.animals[0] || P.fungi[0], kept = probe.name;
  probe.name = 'probe-name'; check('the snapshot notices one changed lineage field', snap() !== before); probe.name = kept;
  check('and the world is back as it was', snap() === before);
  const F = Insight.fate(P, 777001);
  check('a fate call leaves the whole world unchanged', snap() === before);
  check('and reports the record it just read', F.state === 'held' && F.chain.name === 'Witness', JSON.stringify({ s: F.state, n: F.chain && F.chain.name }));
  const died = P.deadLines.chain.find(e => e.id === 777001).died;
  F.chain.died = -1; F.chain.name = 'tampered'; F.name = 'tampered'; F.sentence = 'tampered'; F.tomb = true;
  check('the chain record returned is a copy, not the archive\'s own object',
    P.deadLines.chain.find(e => e.id === 777001).died === died && Insight.fate(P, 777001).chain.died === died);
  check('mutating the result changes nothing in the world', snap() === before);
  check('an id absent from every list and ring is still read without a write', snap() === before && Insight.fate(P, 888002).state === 'unrecorded');
}

console.log(`${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
