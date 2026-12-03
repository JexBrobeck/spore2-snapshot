'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const [baseline,candidate]=process.argv.slice(2);
assert.ok(baseline,'Usage: node summarize-model.cjs BASE_EVIDENCE [CANDIDATE_EVIDENCE]');
const names=fs.readFileSync(path.join(__dirname,'full-model-manifest.txt'),'utf8').trim().split(/\s+/);
function load(dir,suite){
  const results=path.join(dir,'results.txt');
  const status=fs.existsSync(results)?fs.readFileSync(results,'utf8').split(/\r?\n/).findLast(line=>line.startsWith(suite+' exit=')):null;
  const log=path.join(dir,suite+'.log');
  if(!status)return {state:fs.existsSync(log)?'unfinalized':'not run'};
  const raw=fs.readFileSync(log,'utf8');
  const count=[...raw.matchAll(/^(\d+) passed, (\d+) failed\r?$/gm)].at(-1);
  const [,exit,elapsed]=status.match(/exit=(-?\d+) elapsedMs=(\d+)/);
  return {state:count?'finished':'invalid summary',exit:Number(exit),elapsedMs:Number(elapsed),passed:count?+count[1]:null,failed:count?+count[2]:null,
    assertions:raw.split(/\r?\n/).filter(l=>/^(PASS|FAIL) /.test(l)),failedAssertions:raw.split(/\r?\n/).filter(l=>/^FAIL /.test(l))};
}
const rows=names.map(suite=>{
  const base=load(baseline,suite);
  if(!candidate)return {suite,base};
  const next=load(candidate,suite);
  const comparable=[base,next].every(result=>result.state==='finished');
  const verdictsMatch=comparable&&base.exit===next.exit&&base.passed===next.passed&&base.failed===next.failed&&
    JSON.stringify(base.assertions.map(x=>x.split(' — expected ')[0]))===JSON.stringify(next.assertions.map(x=>x.split(' — expected ')[0]))&&
    JSON.stringify(base.failedAssertions)===JSON.stringify(next.failedAssertions);
  return {suite,base,candidate:next,comparable,verdictsMatch};
});
console.log(JSON.stringify(rows,null,2));
