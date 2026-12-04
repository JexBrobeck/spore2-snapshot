'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const [checkout, dest, previous] = process.argv.slice(2);
const root=path.resolve(checkout);
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const commit=git('rev-parse','HEAD');
const pins=['b11e7f9aab349564991d7b01232bc36bfcd81bee','b63eb2eae130b9139f1f852a86da28d8110b1612','5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5'];
if(!pins.includes(commit)||git('status','--porcelain')||process.env.GAME)throw Error('Invalid checkout or GAME override');
const fixture='tests/fixtures/mature.s2w.txt';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const fields=tree=>Object.fromEntries(Object.keys(tree).sort().map(key=>[key,sha(JSON.stringify(tree[key]))]));
const {S,Saves,openFixture}=require(path.join(root,'tests/lib.js'));
const p=openFixture('mature.s2w.txt').cur;
const omitted=new Set(['ledger','stageMs','cutoff']);
const strip=s=>Object.fromEntries(Object.entries(s).filter(([key])=>!omitted.has(key)));
const switches={
  sliced:false,
  sim:{herds:true},
  society:{hunt:true},
  planet:Object.fromEntries(['NEED','SPLIT','TOWNS','SPREAD','TONGUE','NAMES'].map(n=>['OFF_'+n,true])),
  diplomacy:{all:true},
  tellings:{all:true},
  works:{shape:true}
};
p.sliced=false;
Object.assign(S.OFF,switches.sim);
Object.assign(S.Planet,switches.planet);
for(const name of ['society','diplomacy','tellings','works'])Object.assign(require(path.join(root,name+'.js')).OFF,switches[name]);
const priorComparableStart=p.snapshot();
const start=Saves.toTree(priorComparableStart);
const stages=[], annual=[];
const state=(phase,tree)=>({
  phase,year:p.year,step:p.step_,fields:fields(tree),
  rng:Object.fromEntries(Object.entries(tree).filter(([k])=>/^(?:r|rs|ws|rng.*|.*(?:seed|rand).*)$/i.test(k.replace(/^_/,''))))
});
const capture=(phase)=>state(phase,Saves.toTree(strip(p.snapshot())));
const ready=capture('before evolution');
const original=S.Planet.prototype._yearStages;
const originalRecord=S.Planet.prototype.recordYear;
if(typeof original!=='function')throw Error('Annual stage interface missing');
const names=['plants','fungi','animals','culture and settlement','civil','world'];
let firstYear=true;
S.Planet.prototype._yearStages=function(...args){
  const fs=original.apply(this,args);
  if(this!==p||!firstYear||args[0])return fs;
  firstYear=false;
  stages.push(capture('first annual stages start'));
  return fs.map((f,i)=>{
    if(typeof f!=='function')return f;
    return (...a)=>{const v=f(...a);stages.push(capture(names[i]||('stage '+i)));return v;};
  });
};
S.Planet.prototype.recordYear=function(...args){
  const value=originalRecord.apply(this,args);
  if(this===p)annual.push(capture('year complete'));
  return value;
};
try{p.runYears(10);}finally{
  S.Planet.prototype._yearStages=original;
  S.Planet.prototype.recordYear=originalRecord;
}
const end=p.snapshot(), full=strip(end), {deadLines,...without}=full;
const trees={start,end:Saves.toTree(end)};
const result={
  identity:{commit,root,node:process.version,platform:process.platform,arch:process.arch,fixtureBlob:git('rev-parse','HEAD:'+fixture),fixtureSha256:sha(fs.readFileSync(path.join(root,fixture)))},
  switches,
  digests:{full:Saves.hash({x:full}),withoutArchive:Saves.hash({x:without})},
  before:ready,stages,annual,after:capture('ten years complete'),...trees
};
if(previous){
  const other=JSON.parse(fs.readFileSync(previous,'utf8'));
  const changes=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k]);
  result.priorComparison={
    immediateStart:changes(fields(trees.start),fields(other.start)),
    legacyDeferredStart:changes(fields(Saves.toTree(priorComparableStart)),fields(other.start)),
    end:changes(fields(trees.end),fields(other.end))
  };
}
fs.writeFileSync(dest,JSON.stringify(result));
console.log(JSON.stringify({identity:result.identity,digests:result.digests,stages:stages.map(({phase,year,step})=>({phase,year,step})),priorComparison:result.priorComparison},null,2));
