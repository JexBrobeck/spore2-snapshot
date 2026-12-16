'use strict';
// Local invariants not exercised by the four fixture verdicts.
const assert = require('node:assert/strict');
const W = require('../wealth'), L = require('../ledger');
const st = {size: 50, bonded: 2, bondedNow: 3, hungryHH: 1,
  hh: [{id:1,k:6,w:2}, {id:2,k:14,w:5}]};
W.reconcileSize(st);
assert.deepEqual(st.hh, [{id:1,k:3,w:2}, {id:2,k:7,w:5}]);
assert.deepEqual([st.bonded,st.bondedNow,st.hungryHH],[1,1.5,.5]);
const after = structuredClone(st);
W.reconcileSize(st);
assert.deepEqual(st,after);
const empty = {size: 0,hh: []};
W.reconcileSize(empty);
assert.deepEqual(empty,{size:0,hh:[]});
console.log('PASS weighted reconciliation, identity, idempotence and empty lines');

const p = {year: 1};
const founding = L.add(p,'founded',{t:1,d:{n:0}});
for (let year=2;year<=60;year++) {
  p.year=year;
  for (let i=1;i<=100;i++) L.add(p,'population',{t:i,d:{n:0,before:100,after:100}});
  const rows = L.entries(p);
  assert(rows.length <= L.CAP);
  assert(L.get(p,founding));
  for (const y of [year-1,year].filter(y=>y>=2))
    assert.equal(rows.filter(e=>e.k==='population' && e.y===y).length,100);
}
console.log('PASS ledger cap, founding history and two complete recent censuses');
