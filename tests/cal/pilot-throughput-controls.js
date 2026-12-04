'use strict';
const assert=require('node:assert/strict');
const Ledger=require('../../ledger.js');
const {observeLedger,statuses}=require('./pilot-throughput.js');
const manifest=require('./pilot-plan-template.json');
assert.equal(manifest.packages.reduce((n,p)=>n+(p.arms||0),0),26);
assert.equal(manifest.packages.reduce((n,p)=>n+p.nominalCycles,0),4900);
const p={year:20,step_:960}, other={year:20}, events=[];
const stop=observeLedger(e=>events.push(e),p);
try{
  Ledger.add(other,'founded',{text:'control outside observed world'});
  Ledger.add(p,'founded',{text:'first',p:3,t:4,c:[Ledger.W('positive control')]});
  Ledger.add(p,'abandoned',{text:'second',p:3,t:4});
  assert.deepEqual(events.map(e=>[e.id,e.k]),[[1,'founded'],[2,'abandoned']]);
  assert.deepEqual(events[0].c,[{w:'positive control'}]);
}finally{stop();}
Ledger.add(p,'founded',{text:'after detach'});
assert.equal(events.length,2);
assert.equal(Ledger.entries(p).length,3);
assert.deepEqual(Object.keys(statuses),['COMPLETE','EXTINCT','CENSORED','TIMEOUT','ERROR','ENV-MISMATCH']);
console.log('PASS CP-A08 synthetic ledger counts, cause and observation boundary');
console.log('PASS Rev 2 plan structure (26 distinct arms, 4900 nominal cycles)');
