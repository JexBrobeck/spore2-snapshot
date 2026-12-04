'use strict';
const fs=require('fs'), path=require('path'), assert=require('assert/strict'), {spawnSync,execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../../..');
const main=path.resolve(root,'../sf-rebase-base'), reverted=path.resolve(root,'../sf-rebase-reverted');
const git=(cwd,...args)=>execFileSync('git',['-C',cwd,...args],{encoding:'utf8'}).trim();
assert.ok(git(main,'rev-parse','HEAD').startsWith('c901ab8'));
assert.equal(git(main,'status','--porcelain'),'');
assert.equal(git(reverted,'status','--porcelain'),'M sim.js');
assert.equal(git(main,'hash-object','sim.js'),git(reverted,'hash-object','sim.js'));
const source=git(root,'rev-parse','HEAD');
console.log(JSON.stringify({node:process.version,platform:process.platform,base:git(main,'rev-parse','HEAD'),candidate:source,reverted:git(reverted,'rev-parse','HEAD')}));
for(const [suite,expected] of [['t_teach_progress',12],['t_talk',6]]) {
  const result={};
  for(const [name,dir] of [['base',main],['candidate',root],['reverted',reverted]]) {
    const env={...process.env,GAME:dir,TIER:'quick'};
    const run=spawnSync(process.execPath,[path.join(root,'tests',suite+'.js')],{cwd:root,env,encoding:'utf8'});
    if(run.error)throw run.error;
    const out=run.stdout+run.stderr;
    fs.writeFileSync(path.join(__dirname,suite+'-'+name+'.log'),out);
    result[name]={out,status:run.status};
  }
  assert.equal(result.candidate.status,0);
  assert.match(result.candidate.out,new RegExp(expected+' passed, 0 failed'));
  assert.equal(result.base.status,1);
  assert.equal(result.reverted.status,1);
  assert.equal(result.base.out,result.reverted.out);
  const expectedFailures=suite==='t_talk'?['SF-A16']:['SF-A01','SF-A02','SF-A03','SF-A04','SF-A11'];
  assert.deepEqual([...result.base.out.matchAll(/^FAIL (SF-A\d+)/gm)].map(m=>m[1]), expectedFailures);
  console.log('PASS '+suite+' candidate '+expected+' checks, matched expected base/reverted failures '+expectedFailures.join(', '));
}
