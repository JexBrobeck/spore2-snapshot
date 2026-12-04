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

const {coverage,lifeState,riskSnapshot,exposures,demographicEndpoints}=require('./pilot-observation.js');
const empty={species:[],fungi:[],animals:[],plank:new Float32Array(2),life:false};
assert.equal(lifeState(empty).terminal,false);
assert.equal(lifeState(empty,true).terminal,true);
assert.equal(lifeState({...empty,life:true},true).terminal,false);
assert.equal(lifeState({...empty,succ:{stage:1}},true).terminal,false);
assert.equal(lifeState({...empty,succ:{stage:8}},true).terminal,true);
assert.equal(lifeState({...empty,plank:new Float32Array([0,0.5])}).observedOccupied,true);
assert.equal(lifeState({...empty,plank:new Float32Array([0,0.5])},true).terminal,false);
assert.equal(lifeState({...empty,plank:undefined},true).terminal,false);
console.log('PASS plankton, enabled life and succession never trigger terminal extinction; prior occupation is required');

const political={animals:[{},{}],settlements:[{size:8,realm:1},{size:4,realm:1},{size:9,realm:2},{size:3,realm:3},{size:1}],
  realms:[{id:1},{id:2},{id:3},{id:4}],wars:[
    {a:'r1',b:'r2',declared:'r1'},
    {a:'r2',b:'r1',declared:'r2'},
    {a:'r3',b:'r1',declared:'r3',ended:1},
    {a:'r3',b:'r2'},
    {a:'r3',b:'r4',declared:'r3'}]};
assert.deepEqual(riskSnapshot(political),{settlements:5,settlementPopulation:25,lineages:2,realms:3,realmsAtWar:2});
assert.deepEqual(exposures(riskSnapshot(political),5),
  {settlementYears:25,settlementPopulationYears:125,animalLineageYears:10,realmYears:15,realmYearsAtWar:10});
assert.equal(demographicEndpoints({settlements:0,settlementPopulation:0},riskSnapshot(political)).settlementCountRatio,null);
assert.equal(demographicEndpoints(riskSnapshot(political),{settlements:10,settlementPopulation:30}).settlementPopulationRatio,1.2);
assert.equal(coverage['DM-E01/PA-G04'].status,'unmeasured');
assert.equal(coverage['DM-S02/PO-E03'].status,'unmeasured');
console.log('PASS known eligible and ineligible realm-years, duplicate war exclusion, five-year weighting and unsupported-denominator flags');

{
  const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
  const {gzipSync}=require('node:zlib'), {createHash}=require('node:crypto');
  const {reconstruct}=require('./pilot-reconstruct.js');
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'cal-reconstruct-'));
  const parent=path.join(root,'parent'), child=path.join(root,'child'), files=new Set();
  fs.mkdirSync(parent); fs.mkdirSync(child);
  function write(folder,file,data) {
    const output=path.join(folder,file);
    fs.writeFileSync(output,data);
    files.add(output);
  }
  const json=(folder,file,data)=>write(folder,file,JSON.stringify(data));
  const jsonl=(folder,file,data)=>write(folder,file,data.map(row=>JSON.stringify(row)).join('\n'));
  const observe=cycle=>({cycle,updates:[{exposure:{realmYears:3,realmYearsAtWar:1}}]});
  const event=(cycle,id)=>({cycle,event:{id}});
  const checkpoint={attemptId:'parent',cycle:1,hash:'digest',rng:'rng'};
  const bytes=gzipSync(JSON.stringify(checkpoint));
  const link={attemptId:'parent',cycle:1,digest:'digest',rng:'rng',sha256:createHash('sha256').update(bytes).digest('hex')};
  const base={family:'F-M',manifestSha256:'same',runnerSha256:'same',fixtureSha256:'same',instrument:true,plannedCycles:3};
  const childStart={attemptId:'child',resumedFrom:link,initial:{cycle:1,digest:'digest',rng:'rng'}};
  try {
    write(parent,'cycle-1.json.gz',bytes);
    json(parent,'start.json',{attemptId:'parent',initial:{cycle:0},resumedFrom:null});
    json(parent,'summary.json',{...base,attemptId:'parent',status:'TIMEOUT',resumedFrom:null,committedCycle:2,
      publishedCheckpoints:[{...link,file:'cycle-1.json.gz'}]});
    // A committed cycle without a restorable checkpoint and a partial third-cycle event are both outside the resumed history.
    jsonl(parent,'observations.jsonl',[observe(1),observe(2)]);
    jsonl(parent,'events.jsonl',[event(1,1),event(2,2),event(3,3)]);
    json(child,'start.json',childStart);
    json(child,'summary.json',{...base,attemptId:'child',status:'ERROR',resumedFrom:link,committedCycle:2,publishedCheckpoints:[]});
    jsonl(child,'observations.jsonl',[observe(2)]);
    jsonl(child,'events.jsonl',[event(2,2),event(3,3)]);
    const output=reconstruct([parent,child]);
    assert.equal(output.status,'ERROR');
    assert.equal(output.committedCycle,2);
    assert.deepEqual(output.events.map(row=>row.event.id),[1,2]);
    assert.deepEqual(output.observations.map(row=>row.cycle),[1,2]);
    assert.deepEqual(output.attempts.map(row=>row.droppedEventRows),[2,1]);
    assert.equal(output.realmTimeAtWar,1/3);
    const censored=reconstruct([parent]);
    assert.equal(censored.status,'TIMEOUT');
    assert.equal(censored.committedCycle,2);
    assert.equal(censored.attempts[0].droppedEventRows,1);
    assert.throws(()=>reconstruct([child]),/Initial attempt is missing/);
    jsonl(child,'events.jsonl',[event(2,1)]);
    assert.throws(()=>reconstruct([parent,child]),/duplicate committed ledger ID/);
    jsonl(child,'events.jsonl',[event(2,2)]);
    write(parent,'cycle-1.json.gz',Buffer.from('altered'));
    assert.throws(()=>reconstruct([parent,child]),/checkpoint bytes do not match/);
  } finally {
    for (const file of files) fs.unlinkSync(file);
    fs.rmdirSync(parent);fs.rmdirSync(child);fs.rmdirSync(root);
  }
  console.log('PASS reconstruction drops abandoned and partial-cycle tails, preserves failed/censored exposure and rejects duplicate IDs and altered checkpoints');
}
