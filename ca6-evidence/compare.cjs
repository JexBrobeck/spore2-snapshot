'use strict';
const fs=require('node:fs');
const path=require('node:path');
const args=process.argv.slice(2);
if(args.length<2)throw Error('Usage: compare <capture> <capture> [capture...]');
const [base,...others]=args.map(f=>JSON.parse(fs.readFileSync(path.resolve(f),'utf8')));
const differences=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].sort().filter(k=>a[k]!==b[k]);
for(const other of others){
  const phases=[base.before,...base.stages,...base.annual,base.after];
  const target=[other.before,...other.stages,...other.annual,other.after];
  const rows=phases.map((l,i)=>{
    const r=target[i];
    if(!r||r.phase!==l.phase)return {phase:l.phase,gap:'Stage sequence differs'};
    return {phase:l.phase,base:[l.year,l.step],other:[r.year,r.step],different:differences(l.fields,r.fields)};
  });
  console.log(JSON.stringify({
    base:base.identity,other:other.identity,baseline:base.digests,comparison:other.digests,
    sameFixture:base.identity.fixtureSha256===other.identity.fixtureSha256,
    firstDifference:rows.find(r=>r.gap||r.different.length)||null,rows
  },null,2));
}
