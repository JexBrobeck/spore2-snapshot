const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {test}=require('node:test');

test('aggregate runner rejects incomplete plans and invalid child verdicts',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'plan-integrity-'));
  const scripts=path.join(root,'tests');
  fs.mkdirSync(scripts);
  fs.copyFileSync(path.resolve('tests/run.js'),path.join(scripts,'run.js'));
  for (const args of [['init','-q'],['-c','user.name=QA','-c','user.email=qa@example.invalid','commit','--allow-empty','-qm','Synthetic runner fixture']]) {
    assert.equal(spawnSync('git',args,{cwd:root}).status,0);
  }
  const call=(...args)=>spawnSync(process.execPath,[path.join(scripts,'run.js'),...args],{encoding:'utf8'});
  for(const args of [
    ['--only','unknown-suite'],
    ['--only','t_loadorder,missing-suite'],
    ['--only','t_loadorder','--skip','t_loadorder'],
    ['--only'],
    ['--only','v_saves']
  ]) assert.equal(call(...args).status,2,args.join(' '));
  assert.equal(call('--only','t_loadorder').status,1);
  const script=path.join(scripts,'t_loadorder.js');
  for(const invalid of [
    "console.log('0 passed, 0 failed');",
    "console.log('no summary');",
    "console.log('1 passed, 0 failed');process.exitCode=1;",
    "console.log('1 passed, 0 failed');console.log('NUMBERS {');"
  ]){
    fs.writeFileSync(script,invalid);
    assert.equal(call('--only','t_loadorder').status,1,invalid);
  }
  fs.writeFileSync(script,"console.log('1 passed, 0 failed');");
  assert.equal(call('--only','t_loadorder').status,0);
  fs.writeFileSync(path.join(scripts,'v_saves.js'),'');
  fs.writeFileSync(path.join(scripts,'serve.js'),"console.log('page errors: none'); console.log('runner: 1 passed, 0 failed (fixture) — ok: valid');");
  const two=call('--full','--pages','--only','v_saves');
  assert.equal(two.status,0,two.stdout);
  assert.match(two.stdout,/SELECTION GREEN: 2 of 2 tests/);
  const coverage=JSON.parse(two.stdout.split(/\r?\n/).find(line=>line.startsWith('TEST_COVERAGE ')).slice(14));
  assert.equal(coverage.planned,2);
  assert.equal(coverage.executed,2);
  assert.equal(coverage.coverage,'selective');
  assert.ok(coverage.after.status);
  // Retain the runner-only scratch fixture for reproducibility.
});
