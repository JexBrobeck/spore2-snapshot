'use strict';
const T=require('../lib'), Town=require('../../town');
const p=T.openFixture('settled.s2w.txt').cur;
for(const width of [430,1400]){
  for(const s of p.settlements){
    const n=s.homes.length;
    const {houses}=Town.layout(p,s,width,width===430?932:850);
    const ok=houses.length===n&&new Set(houses.map(h=>h.i)).size===n&&houses.every(h=>h.i>=0&&h.i<n);
    console.log(ok?'PASS':'FAIL',width,s.name,'recorded',n,'layout',houses.length);
    if(!ok)process.exitCode=1;
  }
}
