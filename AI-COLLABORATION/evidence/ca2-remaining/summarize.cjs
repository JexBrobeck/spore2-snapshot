'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const dir=__dirname;
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const env=JSON.parse(read('environment.json'));
const entries=read('suite-results.jsonl').trim().split('\n').map(JSON.parse);
const rows=new Map(entries.map(x=>[x.suite,x]));
assert.equal(rows.size,entries.length,'duplicate suite results');
const completed=env.plan.map(name=>rows.get(name)||{suite:name,status:'INCOMPLETE'});
const totals=completed.reduce((a,r)=>({
  passed:a.passed+(r.passed||0),failed:a.failed+(r.failed||0),finished:a.finished+Number(rows.has(r.suite))
}),{passed:0,failed:0,finished:0});
if(process.argv[2]){
  const parse=log=>{
    const lines=log.split(/\r?\n/);
    const assertions=lines.filter(l=>/^(PASS|FAIL) /.test(l));
    const numbers=JSON.parse(lines.find(l=>l.startsWith('NUMBERS ')).slice(8));
    const elapsedSeconds=numbers.seconds;delete numbers.seconds;
    return {assertions,numbers,elapsedSeconds};
  };
  const baseline=parse(fs.readFileSync(process.argv[2],'utf8')), candidate=parse(read('knockouts.log'));
  const sameAssertions=JSON.stringify(baseline.assertions)===JSON.stringify(candidate.assertions);
  const sameNumbers=JSON.stringify(baseline.numbers)===JSON.stringify(candidate.numbers);
  fs.writeFileSync(path.join(dir,'knockouts-comparison.json'),JSON.stringify({sameAssertions,sameNumbers,
    previousSeconds:baseline.elapsedSeconds,candidateSeconds:candidate.elapsedSeconds,assertions:candidate.assertions.length},null,2)+'\n');
}
const lines=['# Remaining C-A2 model suites','','Source '+env.pin+', '+env.platform+' '+env.arch+' Node '+env.node+'.','','| Suite | Status | Passed | Failed | Elapsed seconds |','|---|---|---:|---:|---:|',...completed.map(x=>
  '| '+[x.suite,x.status,x.passed??'',x.failed??'',x.elapsedMs?(x.elapsedMs/1000).toFixed(2):''].join(' | ')+' |'),'',
  'Completed '+totals.finished+' of '+env.plan.length+' suites. '+totals.passed+' passing assertions and '+totals.failed+' failing assertions.',''];
fs.writeFileSync(path.join(dir,'suites.md'),lines.join('\n'));
console.log(JSON.stringify(totals));
