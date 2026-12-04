'use strict';
// Diagnostic companion to fate_hash_cause.js. The committed oracle is unchanged.
const fs = require('fs'), path = require('path'), {createHash} = require('crypto');
const {GAME,S,Saves,Runtime,openFixture} = require('../lib.js');
const file = process.argv[2];
if (!file) throw Error('Usage: node tests/cal/divergence_dump.js <new-output.jsonl>');
const hash = value => Saves.hash({x:value});
const fixture = 'mature.s2w.txt';
const gate = Runtime.check();
const switches = {
  herds: S.OFF, hunt: require(path.join(GAME,'society.js')).OFF,
  allDiplomacy: require(path.join(GAME,'diplomacy.js')).OFF,
  allTellings: require(path.join(GAME,'tellings.js')).OFF,
  shape: require(path.join(GAME,'works.js')).OFF
};
switches.herds.herds = switches.hunt.hunt = switches.allDiplomacy.all = switches.allTellings.all = switches.shape.shape = true;
const planetSwitches = ['NEED','SPLIT','TOWNS','SPREAD','TONGUE','NAMES'].map(name=>'OFF_'+name);
for (const name of planetSwitches) S.Planet[name] = true;
const open = () => { const p=openFixture(fixture).cur; p.sliced=false; return p; };
const p=open();
const start=p.step_;
function rngFields(p) {
  const result={};
  const seen=new Set();
  function visit(value,key) {
    if (!value || typeof value!=='object' || seen.has(value) || ArrayBuffer.isView(value)) return;
    seen.add(value);
    for(const name of Object.keys(value).sort()){
      const location=key+'.'+name, child=value[name];
      if (/^(?:_?rs|_ws|.*rng.*|.*seed.*|randomstate)$/i.test(name) && typeof child!=='function') result[location]=hash(child);
      else if (Array.isArray(child) && child.length && typeof child[0]!=='object') continue;
      else visit(child,location);
    }
  }
  visit(p,'planet');
  return result;
}
function row(index) {
  const lineages={};
  for(const kind of ['species','fungi','animals']) for(const sp of p[kind]){
    lineages[kind+':'+sp.id]={cover:hash(sp.cover),brain:hash(sp.brain)};
  }
  return {
    index,step:p.step_,year:p.year,geoYear:p.geoYears||0,
    groups:{
      elev:hash(p.elev),
      temperature:hash([p.T,p.Tmean,p.Tmin,p.Tmax,p._accT,p._mn,p._mx]),
      rain:hash([p.rain,p._accR]),
      npp:hash([p.npp,p.plank,p.nppM,p.nppV]),
      towns:hash(p.settlements)
    },
    lineages,ledgerLength:p.ledger?.e?.length||0,rng:rngFields(p)
  };
}
const fd=fs.openSync(file,'wx');
const write = value => fs.writeSync(fd, JSON.stringify(value)+'\n');
try {
  console.log('INPUT '+JSON.stringify({fixture,sha256:createHash('sha256').update(fs.readFileSync(path.join(__dirname,'../fixtures',fixture))).digest('hex'),sliced:false,planetSwitches,switches:['herds','hunt','diplomacy.all','tellings.all','works.shape']}));
  console.log('INITIAL '+JSON.stringify(row(0)));
  for(let i=1;i<=480;){
    if(p.step()===false)continue;
    if(p.step_!==start+i)throw Error('Unexpected successful step index');
    write(row(i++));
  }
} finally {fs.closeSync(fd);}
p.flushYear();
const digest=planet=>{
  const state=planet.snapshot();
  delete state.ledger; delete state.stageMs; delete state.cutoff;
  return hash(state);
};
const measured=digest(p);
const control=open();
control.runYears(10);
if(measured!==digest(control))throw Error('Trace differs from uninstrumented ten-year control');
console.log('PASS tracing and uninstrumented final digests match: '+measured);
if(!gate.ok){
  console.log('SKIP exact-world qualification — ENV-MISMATCH: '+gate.reasons.join('; '));
  console.log('ENV-MISMATCH '+JSON.stringify(Runtime.record(gate,{passed:1,skipped:1})));
  process.exitCode=Runtime.EXIT.incomplete;
}else{
  const expected=Runtime.REF.reference_hash;
  console.log((measured===expected?'PASS':'FAIL')+' exact-world qualification — expected '+expected+', measured '+measured);
  process.exitCode=measured===expected?Runtime.EXIT.pass:Runtime.EXIT.fail;
}
