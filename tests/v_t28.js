'use strict';
// DIR-D405 companion to Freebuff's unchanged 9fb7b5a2 control.
// Each town must reconcile individually, even if two errors cancel globally.
const T = require('./lib'), assert = require('node:assert/strict');
const W = require(T.GAME + '/wealth'), L = require(T.GAME + '/ledger');
const years = Number(process.env.YEARS || 120);
assert(Number.isSafeInteger(years) && years > 0);
const census = p => new Map(p.settlements.map(t => [t.id,t.size || 0]));

function verify(before, after, events) {
  // A fixture can open in the middle of a sliced year. One runYears(1)
  // then finishes two different ledger years. Reconcile BOTH from the opening census.
  const expected = new Map(before);
  let opening = new Set(before.keys()), moves = new Set(), year;
  function finish() {
    for (const id of opening) if (expected.has(id)) assert(moves.has(id),'missing move '+id);
  }
  function debit(id, n) {
    assert(Number.isSafeInteger(n) && expected.has(id), 'invalid flow');
    const value = expected.get(id) + n;
    assert(value >= 0, 'negative population');
    expected.set(id,value);
  }
  for (const {k,t,x,d,y} of events) {
    if (year !== undefined && y !== year) {
      assert(y > year);
      finish();
      opening = new Set(expected.keys());
      moves = new Set();
    }
    year = y;
    if (k === 'population') {
      assert(opening.has(t) && !moves.has(t), 'unexpected or duplicate move');
      assert.equal(d.before,expected.get(t),'wrong opening size');
      debit(t,d.n);
      assert.equal(d.after,expected.get(t),'wrong food-target delta');
      moves.add(t);
    } else if (k === 'abandoned') {
      assert(expected.has(t) && !moves.has(t),'invalid abandonment');
      assert.equal(d.n,expected.get(t),'abandoned count');
      expected.delete(t);
    } else if (k === 'founded') {
      assert(!expected.has(t) && d.n === 0,'founding before food step');
      expected.set(t,d.n);
    } else if (k === 'migrated') {
      assert(d.n > 0 && t !== x);
      debit(t,-d.n);
      debit(x,d.n);
    } else if (k === 'eruption' || k === 'deluge' || k === 'drought') {
      if (d?.dead) debit(t,-d.dead);
    }
  }
  finish();
  assert.deepEqual(expected,after,'unexplained town population');
}
const b = new Map([[1,10],[2,5]]), a = new Map([[1,10]]);
const move = {k:'population',t:1,d:{before:10,n:0,after:10}}, gone = {k:'abandoned',t:2,d:{n:5}};
verify(b,a,[move,gone]);
for (const planted of [[gone],[move,move,gone],[move,{...gone,d:{n:4}}],[{...move,d:{...move.d,n:1}},gone]]) {
  assert.throws(()=>verify(b,a,planted));
}
for (const name of ['mature','realms']) {
  const p = T.openFixture(name+'.s2w.txt').cur;
  p.sliced = !!process.env.SLICED;
  let bad = 0, worst = 0, failures = 0, moves = 0, abandoned = 0, towns = 0;
  for (let y=0; y<years; y++) {
    const before = census(p), last = L.entries(p).at(-1)?.id || 0;
    p.runYears(1);
    const events = L.entries(p).filter(e=>e.id>last);
    moves += events.filter(e=>e.k==='population').length;
    abandoned += events.filter(e=>e.k==='abandoned').length;
    try { verify(before,census(p),events); }
    catch (err) {
      if (!failures++) console.error(name,p.year,err.message.slice(0,240));
    }
    for (const st of p.settlements) {
      if (!st.hh?.length) { bad++; continue; }
      towns++;
      const off = Math.abs(st.hh.reduce((n,h)=>n+h.k,0)-W.householdsOf(st));
      worst = Math.max(worst,off);
      if (!(off<=1)) bad++;
    }
  }
  T.check(name+' households',bad===0,'0 mismatches',{bad,worst,towns});
  T.check(name+' recorded flows',failures===0,'0 unexplained years',{failures,years,moves,abandoned});
  console.log(JSON.stringify({name,bad,worst,towns,failures,years,moves,abandoned}));
}
T.done();
