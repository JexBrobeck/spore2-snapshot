'use strict';
// Offline integrity and synthetic tests only. Never collect performance data.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {files,patched,schedule,manifest,html}=require('./run.cjs');
const {analyse}=require('./report.cjs');
const {spawnSync}=require('node:child_process');
assert.deepEqual(manifest,require('./manifest.json'));
for(const source of [patched,files['/vis3d-surface.js']]){
  const r=spawnSync(process.execPath,['--input-type=module','--check'],{input:source});
  assert.equal(r.status,0,r.stderr.toString());
}
assert.equal(schedule().length,100);
assert.equal(new Set(schedule().map(x=>[x.block,x.n,x.arm].join())).size,100);
const {Saves}=require('../../../tests/lib.js');
const [a,b]=[8,16].map(n=>Saves.fromTree(JSON.parse(files['/A'+n]),[]));
assert.equal(a.agents.length,8);
assert.equal(b.agents.length,16);
assert.deepEqual(a.agents,b.agents.slice(0,8));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'synthetic-w3-'));
const put=(key,data)=>fs.writeFileSync(path.join(dir,key+'.json'),JSON.stringify(data));
put('environment',{synthetic:true});
for(const n of [8,16]) for(let arm=1;arm<=5;arm++)
  put([-1,n,arm].join('_'),{hashes:Array(780).fill('synthetic'),renderer:'mock',final:'mock'});
for(const job of schedule()){
  const {n,arm,block}=job, wait=arm===5 ? 5:0;
  const row={delta:16,simulation:1,feedback:0,frame:5+wait,poseFill:1+wait,render:2,draw:1,
    upload:1,flora:0,pose:0,matrix:0,descriptor:0,record:0,wait,calls:1,bytes:2,triangles:3,gpuStatus:'off'};
  put([block,n,arm].join('_'),{...job,steps:3120,feedback:1,errors:[],renderer:'mock',
    final:'mock',rows:Array(600).fill(row)});
}
const r=analyse(dir);
assert.equal(r.criticalPath,'INCONCLUSIVE');
assert.equal(r.contrast.gpu,'UNAVAILABLE');
assert.deepEqual(r.cells[8].failures,[]);
assert.deepEqual(r.cells[16].overhead['4-3 p95'].raw,Array(10).fill(0));
assert.equal(r.cells[8].plant.poseFill.median,5);
const bad=JSON.parse(fs.readFileSync(path.join(dir,'0_8_5.json')));
bad.rows[0].wait=0;put('0_8_5',bad);
assert.ok(analyse(dir).cells[8].failures.includes('missed plant'));
console.log('PASS manifest, source variants, schedule, paired fixtures, synthetic report and missed-plant control');
if(process.argv.includes('--imports')) (async()=>{
  const browser=await require('playwright').chromium.launch();
  try{
    const page=await browser.newPage(), failures=[];
    page.on('pageerror',e=>failures.push(e.message));
    await page.route('**/*',route=>{
      const key=new URL(route.request().url()).pathname;
      if(key==='/') return route.fulfill({contentType:'text/html',body:html});
      if(!Object.hasOwn(files,key)) return route.abort();
      return route.fulfill({contentType:'text/javascript',body:key==='/vis3d-surface.js'?patched:files[key]});
    });
    await page.goto('http://localhost/');
    const counts=await page.evaluate(async()=>{
      const {g}=await Saves.open(await (await fetch('/world')).text());
      const P=Saves.scratch(g)[g.cur];
      Object.assign(window,{__planet:P,system:g.system,cur:g.cur});
      if(typeof (await import('/vis3d.js')).create!=='function'||readSnapshot().planet!==P) throw Error('snapshot');
      return Promise.all([8,16].map(async n=>{
        const p=Saves.fromTree(await (await fetch('/A'+n)).json(),[]);
        if(!(p instanceof CloseUp.Patch)) throw Error('bad patch class');
        return p.agents.length;
      }));
    });
    assert.deepEqual(counts,[8,16]);
    assert.deepEqual(failures,[]);
    console.log('PASS isolated imports and fixture decode, no steps or frames');
  }finally{await browser.close();}
})();
