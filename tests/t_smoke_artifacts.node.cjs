'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');

test('v_smoke keeps its boot assertion and writes into a fresh scratch directory',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'codex007-smoke-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const gate=path.resolve(__dirname,'v_smoke.js');
  const probe=String.raw`
    const assert=require('node:assert/strict');
    const fs=require('node:fs');
    const path=require('node:path');
    const base=fs.realpathSync(process.env.BROWSER_ARTIFACT_DIR);
    const logs=[];
    global.setTimeout=fn=>queueMicrotask(fn);
    const mock={evaluate:async()=>1,screenshot:async opts=>{
      assert.equal(opts.fullPage,false);
      assert.equal(path.relative(base,fs.realpathSync(path.dirname(opts.path))).split(path.sep).length,1);
      assert.match(path.basename(path.dirname(opts.path)),/^spore2-browser-/);
      assert.equal(path.basename(opts.path),'smoke.png');
      fs.writeFileSync(opts.path,'mock screenshot',{flag:'wx'});
    }};
    require(process.argv[1])(mock,line=>logs.push(line)).then(()=>{
      assert.match(logs[0],/^PASS The game boots/);
      assert.equal(logs.at(-1),'1 passed, 0 failed');
    }).catch(e=>{console.error(e);process.exitCode=1;});
  `;
  for(let i=0;i<2;i++){
    const result=spawnSync(process.execPath,['-e',probe,gate],{
      env:{...process.env,BROWSER_ARTIFACT_DIR:root},encoding:'utf8'
    });
    assert.equal(result.status,0,result.stdout+result.stderr);
  }
  const contents=fs.readdirSync(root);
  assert.equal(contents.length,2);
  for(const child of contents){
    assert.deepEqual(fs.readdirSync(path.join(root,child)),['smoke.png']);
  }
});
