'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const [root,evidence]=process.argv.slice(2);
const {openFixture,Saves}=require(path.join(root,'tests','lib.js'));
for(const name of ['living','settled','mature']){
  const p=openFixture(name+'.s2w.txt').cur.snapshot();
  const streams=Object.fromEntries(Object.entries(p).filter(([key])=>/^(rs|_rs|_ws)$|rng|rand/i.test(key)));
  const expected={rng:Saves.hash(streams),rngKeys:Object.keys(streams),year:p.year,step:p.step_,
    lineages:Object.fromEntries(['species','fungi','animals'].map(k=>[k,(p[k]||[]).map(v=>v.id)])),
    towns:(p.settlements||[]).map(x=>[x.id,x.sp,x.name,x.size])};
  for(const width of [1400,400]){
    const log=fs.readFileSync(path.join(evidence,'save-'+name+'-'+width+'.log'),'utf8');
    const line=log.split(/\r?\n/).find(line=>line.startsWith('IMPORTED '));
    assert.ok(line,'Missing imported observation for '+name+'/'+width);
    const {world,planet,...observed}=JSON.parse(line.slice(9));
    assert.deepEqual(observed,expected,name+'/'+width);
    console.log(JSON.stringify({name,width,expected,world,planet,verdict:'PASS'}));
  }
}
