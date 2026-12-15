'use strict';
// Open and close before the module is available, and fail the idle import.
// Confirm no orphaned lens, then retry with the actual game and worker.
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const mode=process.argv[2]||'close';
assert(['close','retry','compile'].includes(mode));
let intercept=0,unblock;
const gate=new Promise(resolve=>{unblock=resolve;});
async function setup(p){
  if(mode==='compile'){
    await p.addInitScript(()=>{
      const Worker0=window.Worker;
      window.Worker=function(url,args){
        const w=new Worker0(url,args);
        if(!String(url).endsWith('/portrait-worker.mjs'))return w;
        if(!window.__started){
          window.__started=true;
          const post=w.postMessage.bind(w);
          w.postMessage=(...a)=>{
            post(...a);
            // Run before the first settled render or worker callback.
            queueMicrotask(()=>__wildlife.close());
          };
        }
        return w;
      };
    });
    return;
  }
  if(mode==='close')await p.addInitScript(()=>{window.requestIdleCallback=undefined;});
  await p.route('**/life/guide.mjs',async route=>{
    intercept++;
    if(mode==='close')await gate;
    if(mode==='retry'&&intercept===1)return route.abort('failed');
    return route.continue();
  });
}
async function test(p){
  p.setDefaultTimeout(12000);
  const before=await p.evaluate(snapshot);
  if(mode==='retry'){
    // Wait for the actual idle fetch to fail before the first user click.
    await p.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('/life/guide.mjs')));
    assert.equal(intercept,1);
  }else{
    await p.evaluate(()=>{window.__firstOpen=__wildlife.open();});
    if(mode==='close'){
      await p.click('#wildlife .wl-loading button');
      unblock();
    }
    await p.evaluate(()=>window.__firstOpen);
    await p.waitForFunction(()=>!__wildlife.active());
    const closed=await p.evaluate(()=>__wildlife.info());
    if(mode==='close')assert.equal(closed,null);
    else{
      assert(!closed.active&&!closed.visible&&!closed.working);
      assert.equal(closed.bank.queued+closed.bank.entries+closed.memory.programs,0);
    }
    assert.deepEqual(await p.evaluate(snapshot),before);
  }
  await p.evaluate(()=>__wildlife.open());
  const failed=await p.locator('#wildlife[data-unavailable]').count();
  // Some engines cache failed imports for one click. The return path
  // must stay usable if the browser reports an unavailable module.
  if(failed){
    assert.equal(mode,'retry');
    await p.click('#wildlife .wl-loading button');
    await p.evaluate(()=>__wildlife.open());
  }
  await p.waitForFunction(()=>__wildlife.info()?.frame?.record==='guide/0/32');
  const i=await p.evaluate(()=>__wildlife.info());
  verifyGPU(i.gpu);
  assert(!i.workerFailed&&i.visible&&i.active&&i.frame.tier==='focus');
  assert.equal(i.enters,mode==='compile'?2:1);
  await p.click('#wl-back');
  assert.deepEqual(await p.evaluate(snapshot),before);
  return {mode,intercept,failed,gpu:i.gpu,enters:i.enters,worker:i.bank.completed};
}
runGame(test,{setup}).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{
  unblock();console.error(e);process.exitCode=1;
});
