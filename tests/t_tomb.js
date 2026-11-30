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

const refused2 = g => { try { Saves.checkGame(g); return null; } catch (e) { return e.message; } };
/** a complete, empty archive, with overrides, planted in a freshly decoded world */
const archive = over => Object.assign({
  chain: [], shape: [], dropped: 0, droppedProtected: 0, deathsTotal: 0, deathsRecorded: 0, deathsRetained: 0, tombDropped: 0,
  tomb: { id: new Uint32Array(256), why: new Uint8Array(256), len: 0 }
}, over || {});
const withArchive = a => { const g = openFixture('realms.s2w.txt').g; planetOf(g).deadLines = a; return g; };
const rec = (id, over) => Object.assign({ id, kind: 'plant', name: 'L' + id, parent: 0, parentName: '', born: 0, died: 0, group: id }, over || {});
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


/* 10. a present archive must be complete: deadArchive() only initialises an absent field */
check('A complete empty archive is accepted', refused2(withArchive(archive())) === null, 'accepted', refused2(withArchive(archive())) || 'accepted');
const m1 = refused2(withArchive({}));
check('An archive with no lists is refused', /death chain list is missing/.test(m1 || ''), 'refused', m1 || 'accepted');
const noTomb = archive(); delete noTomb.tomb;
const m2 = refused2(withArchive(noTomb));
check('An archive with no tombstone block is refused', /tombstone block is missing/.test(m2 || ''), 'refused', m2 || 'accepted');
const noCount = archive(); delete noCount.deathsTotal;
const m3 = refused2(withArchive(noCount));
check('An archive with a missing counter is refused', /deathsTotal count is missing/.test(m3 || ''), 'refused', m3 || 'accepted');
const m4 = refused2(withArchive(archive({ chain: {} })));
check('An archive whose chain is not a list is refused', /death chain list is missing/.test(m4 || ''), 'refused', m4 || 'accepted');
const m5 = refused2(withArchive(archive({ chain: Array.from({ length: 257 }, (_, i) => rec(i + 1)) })));
check('A chain past its cap is refused', /more than 256/.test(m5 || ''), 'refused', m5 || 'accepted');
const m6 = refused2(withArchive(archive({ shape: Array.from({ length: 65 }, (_, i) => ({ id: i + 1, cells: 1 })) })));
check('A shape list past its cap is refused', /more than 64/.test(m6 || ''), 'refused', m6 || 'accepted');
const m7 = refused2(withArchive(archive({ chain: [rec(1, { born: 50, died: 40 })] })));
check('A death record that died before it was born is refused', /impossible dates/.test(m7 || ''), 'refused', m7 || 'accepted');
const m8 = refused2(withArchive(archive({ chain: [rec(0)] })));
check('A death record naming no lineage is refused', /names no lineage/.test(m8 || ''), 'refused', m8 || 'accepted');
const m9 = refused2(withArchive(archive({ chain: [rec(5), rec(5)] })));
check('Two death records for one lineage are refused', /two death records name the same lineage/.test(m9 || ''), 'refused', m9 || 'accepted');
const m10 = refused2(withArchive(archive({ chain: [rec(1, { died: 999999 })] })));
check('A death record dated after the world is refused', /died after the world's year/.test(m10 || ''), 'refused', m10 || 'accepted');
const m11 = refused2(withArchive(archive({ shape: [{ id: 3, cells: 9e9 }] })));
check('A shape holding more cells than the map is refused', /impossible number of cells/.test(m11 || ''), 'refused', m11 || 'accepted');

/* 11. protected ancestry: a living lineage's parent chain is evicted last, at any depth */
const w = openFixture('realms.s2w.txt').cur, E = w.deadArchive();
w.animals.push({ id: 99001, parent: 500, name: 'heir', cover: null });
for (let i = 0; i < 256; i++) w.recordDeath(stub(500 + i), 'plant');
E.chain.find(e => e.id === 500).parent = 600; /* 600 is also in the chain, so 500's own parent is protected too */
w.recordDeath(stub(9999), 'plant');
check('A protected ancestor survives while the oldest unprotected entry is evicted',
  E.chain.some(e => e.id === 500) && E.chain.some(e => e.id === 600) && !E.chain.some(e => e.id === 501) && E.tomb.id[0] === 501,
  '500 and 600 held, 501 evicted', `501 present: ${E.chain.some(e => e.id === 501)}, tomb[0] ${E.tomb.id[0]}`);
const deep = openFixture('realms.s2w.txt').cur, F = deep.deadArchive();
for (let i = 0; i < 200; i++) F.chain.push(rec(7000 + i, { parent: 7001 + i }));
deep.animals.push({ id: 99002, parent: 7000, name: 'heir', cover: null });
const held = deep.protectedChains(0);
check('Protection follows a parent chain past 128 hops', held.size === 200, 200, held.size);

num('deaths.60yr', D.deathsRecorded);
num('deathsLost.60yr', lost);
num('tomb.len.forced', C.tomb.len);
done();
