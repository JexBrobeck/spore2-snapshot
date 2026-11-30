// UI-001-P2: the death archive and its tombstone ring, against the real implementation.
//   node tests/t_tomb.js
// Covers: admission, replacement (moving to newest, tail cleared), eviction at capacity, the latch at 65,535,
// shape eviction never writing a tombstone, a full ring passing load validation (no zero slot at len 256),
// save -> load -> save, a v2 world with no archive still loading, and every real death path recording once.
const T = require('./lib.js'), { check, num, done, openFixture, Saves, roundTrip } = T;

const planetOf = g => { const pl = g.system.bodies[g.cur].planet; return pl && pl.$v ? pl.$v : pl; };
const stub = id => ({ id, name: 'L' + id, cover: null, born: 0 });
const ids = T_ => Array.from(T_.id.slice(0, T_.len));

/** a freshly decoded world with the given ring planted in it, for load validation */
const withRing = (idArr, whyArr, len) => {
  const g = openFixture('realms.s2w.txt').g, pl = planetOf(g);
  pl.deadLines = { chain: [], shape: [], dropped: 0, droppedProtected: 0, deathsTotal: 0, deathsRecorded: 0,
    deathsRetained: 0, tombDropped: 0, tomb: { id: Uint32Array.from(idArr), why: Uint8Array.from(whyArr), len } };
  return g;
};
const refused = g => { try { Saves.checkGame(g); return null; } catch (e) { return e.message; } };

const o = openFixture('realms.s2w.txt'), p = o.cur;

/* 1. a v2 world from before the archive still loads, and has none */
check('A v2 world with no death archive loads', p.deadLines === undefined, 'undefined', String(p.deadLines));
check('The same world passes load validation unchanged', refused(openFixture('realms.s2w.txt').g) === null, 'accepted', 'accepted');

/* 2. admissions, and a replacement that moves to the newest position and clears the tail it left */
const A = p.deadArchive();
p.tombWrite(11); p.tombWrite(22);
check('Two admissions give len 2', A.tomb.len === 2, 2, A.tomb.len);
check('why is 1 for every tombstone', A.tomb.why[0] === 1 && A.tomb.why[1] === 1, '1,1', `${A.tomb.why[0]},${A.tomb.why[1]}`);
p.tombWrite(11);
check('A replacement does not grow the ring', A.tomb.len === 2, 2, A.tomb.len);
check('A replacement moves the id to the newest slot', ids(A.tomb).join(',') === '22,11', '22,11', ids(A.tomb).join(','));
check('The slot a replacement vacated is cleared', A.tomb.id[A.tomb.len] === 0, 0, A.tomb.id[A.tomb.len]);

/* 3. eviction at capacity drops slot 0 and counts it */
A.tomb.len = 0; A.tomb.id.fill(0); A.tomb.why.fill(0); A.tombDropped = 0;
for (let i = 0; i < 256; i++) p.tombWrite(1000 + i);
check('256 admissions fill the ring without a drop', A.tomb.len === 256 && A.tombDropped === 0, '256,0', `${A.tomb.len},${A.tombDropped}`);
p.tombWrite(4242);
check('The 257th admission drops exactly one', A.tombDropped === 1 && A.tomb.len === 256, '1,256', `${A.tombDropped},${A.tomb.len}`);
check('It dropped the oldest, not the newest', A.tomb.id[0] === 1001 && A.tomb.id[255] === 4242, '1001…4242', `${A.tomb.id[0]}…${A.tomb.id[255]}`);

/* 4. load validation of the ring, including the full-ring case */
check('A full ring of 256 passes load validation', refused(withRing(A.tomb.id, A.tomb.why, 256)) === null, 'accepted', 'accepted');
const badWhy = A.tomb.why.slice(); badWhy[3] = 2;
const msgWhy = refused(withRing(A.tomb.id, badWhy, 256));
check('A tombstone with why = 2 is refused', /reason that is not a lost death record/.test(msgWhy || ''), 'refused', msgWhy || 'accepted');
const msgTail = refused(withRing(A.tomb.id, A.tomb.why, 250));
check('A non-zero slot past len is refused', /past the ring's length/.test(msgTail || ''), 'refused', msgTail || 'accepted');
const dupId = A.tomb.id.slice(); dupId[5] = dupId[9];
const msgDup = refused(withRing(dupId, A.tomb.why, 256));
check('Two tombstones for one lineage are refused', /same lineage/.test(msgDup || ''), 'refused', msgDup || 'accepted');
const zeroId = A.tomb.id.slice(); zeroId[7] = 0;
const msgZero = refused(withRing(zeroId, A.tomb.why, 256));
check('A tombstone naming no lineage is refused', /names no lineage/.test(msgZero || ''), 'refused', msgZero || 'accepted');
const bigLen = refused(withRing(A.tomb.id, A.tomb.why, 257));
check('A length past the cap is refused', /not 0 to 256/.test(bigLen || ''), 'refused', bigLen || 'accepted');

/* 5. the counter latches instead of wrapping to zero */
const q = openFixture('realms.s2w.txt').cur, B = q.deadArchive();
B.tombDropped = 65534;
for (let i = 0; i < 256; i++) q.tombWrite(2000 + i);
q.tombWrite(5001); q.tombWrite(5002); q.tombWrite(5003);
check('tombDropped latches at 65,535 rather than wrapping', B.tombDropped === 65535, 65535, B.tombDropped);

/* 6. a shape leaving the ring writes no tombstone (death-record-only semantics) */
const r = openFixture('realms.s2w.txt').cur, C = r.deadArchive();
for (let i = 0; i < 100; i++) r.recordDeath(stub(900 + i), 'plant');
check('The shape list is capped at 64', C.shape.length === 64, 64, C.shape.length);
check('36 shape evictions wrote no tombstone', C.tomb.len === 0 && C.tombDropped === 0, '0,0', `${C.tomb.len},${C.tombDropped}`);
check('The chain below its cap evicted nothing', C.chain.length === 100 && C.dropped === 0, '100,0', `${C.chain.length},${C.dropped}`);

/* 7. a chain over the cap evicts its oldest entries, one tombstone each */
for (let i = 0; i < 200; i++) r.recordDeath(stub(1100 + i), 'animal');
check('The chain is capped at 256', C.chain.length === 256, 256, C.chain.length);
check('Every evicted chain entry wrote one tombstone', C.tomb.len === C.dropped && C.dropped === 44, '44', `${C.tomb.len} tombstones, ${C.dropped} dropped`);
check('The tombstones name the oldest entries', C.tomb.id[0] === 900 && C.tomb.id[43] === 943, '900…943', `${C.tomb.id[0]}…${C.tomb.id[43]}`);
check('No tombstoned id is still in the chain', ids(C.tomb).every(id => !C.chain.some(e => e.id === id)), 'none present', 'checked');

/* 8. save -> load -> save, with the archive present */
const back = roundTrip(r);
const same = JSON.stringify(Saves.toTree(back.snapshot())) === JSON.stringify(Saves.toTree(r.snapshot()));
check('A world with an archive survives save and load byte for byte', same, 'identical', same ? 'identical' : 'differs');
check('The ring length survives the round trip', back.deadLines.tomb.len === C.tomb.len, C.tomb.len, back.deadLines.tomb.len);

/* 9. real deaths through the simulation, not just the methods */
const live = openFixture('realms.s2w.txt').cur;
const before = live.extinct + live.fExtinct + live.aExtinct;
live.runYears(60);
const D = live.deadArchive();
const lost = (live.extinct + live.fExtinct + live.aExtinct) - before;
check('Every lineage lost in 60 years was recorded once', D.deathsRecorded === lost, lost, D.deathsRecorded);
check('Every tombstone came from a dropped chain entry', D.tomb.len + D.tombDropped === D.dropped, D.dropped, `${D.tomb.len} + ${D.tombDropped}`);
check('Chain ids are real lineage ids', D.chain.every(e => Number.isInteger(e.id) && e.id >= 1), 'all', 'checked');

num('deaths.60yr', D.deathsRecorded);
num('deathsLost.60yr', lost);
num('tomb.len.forced', C.tomb.len);
done();
