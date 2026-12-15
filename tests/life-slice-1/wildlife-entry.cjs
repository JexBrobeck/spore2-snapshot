'use strict';
// node tests/life-slice-1/wildlife-entry.cjs [import|prefetched|settled]
// T38 diagnostic: where the cold first entry of Wildlife spends its time at 1400x850.
// Does not change the game or the lens; wraps Worker and observes the dialog to stamp
// milestones on the page's own performance.now() clock from the click.
// Default: fresh page, click Wildlife, stamp shell / visible / worker / first paint, then close and reopen twice.
// import: before clicking, time a cold `import('./life/guide.mjs')` in the same fresh page, so the
// following open shows the guide() constructor cost and the entry cost without the module load.
const assert=require('node:assert/strict');
const {runGame}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const importFirst=process.argv[2]==='import';
const waitPrefetch=process.argv[2]==='prefetched';
const waitSettle=process.argv[2]==='settled';
async function test(p){
  p.setDefaultTimeout(15000);
  await p.evaluate(()=>{
    const W=window.Worker; window.__wlWorkers=[];
    window.Worker=function(url,opts){
      const rec={t:performance.now(),url:String(url),posts:0,msgs:0};
      const w=new W(url,opts);
      const post=w.postMessage.bind(w);
      w.postMessage=function(...a){rec.posts++;rec.lastPost=performance.now();return post(...a);};
      w.addEventListener('message',()=>{rec.msgs++;rec.first??=performance.now();rec.lastMsg=performance.now();});
      window.__wlWorkers.push(rec);
      return w;
    };
    window.__wlMarks=[];
    const gc=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...a){
      const t=performance.now(),ctx=gc.call(this,type,...a),d=performance.now()-t;
      if(window.__t0&&typeof type==='string'&&type.startsWith('webgl'))(window.__wlGL??=[]).push({t:+(t-window.__t0).toFixed(1),ms:+d.toFixed(1),type});
      return ctx;
    };
    const root=document.getElementById('wildlife');
    new MutationObserver(()=>{
      if(root.querySelector('.wl-bar'))window.__wlShell??=performance.now();
      const st=root.querySelector('#wl-status');
      if(st){const t=st.textContent+(st.hidden?' (hidden)':'');if(window.__wlLastStatus!==t){window.__wlLastStatus=t;window.__wlMarks.push({t:performance.now(),text:t});}}
    }).observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']});
  });
  let importMs=null;
  if(importFirst){
    importMs=await p.evaluate(async()=>{
      const t=performance.now();
      try{await import('./life/guide.mjs');}catch(e){return {error:String(e)};}
      return +(performance.now()-t).toFixed(1);
    });
  }
  const open=()=>p.evaluate(()=>{window.__t0=performance.now();document.getElementById('watchLife').click();});
  const collect=()=>p.evaluate(async()=>{
    const t0=window.__t0,st={};
    const ms=()=>+(performance.now()-t0).toFixed(1);
    return await new Promise(resolve=>{
      const tick=()=>{
        const i=__wildlife.info(),now=ms();
        if(st.shell===undefined&&window.__wlShell)st.shell=+(window.__wlShell-t0).toFixed(1);
        if(st.active===undefined&&__wildlife.active())st.active=now;
        const w=window.__wlWorkers[0];
        if(st.workerCreated===undefined&&w)st.workerCreated=+(w.t-t0).toFixed(1);
        if(st.workerPosted===undefined&&w&&w.posts)st.workerPosted=+(w.lastPost-t0).toFixed(1);
        if(st.workerReply===undefined&&w&&w.msgs)st.workerReply=+(w.first-t0).toFixed(1);
        if(i){
          if(st.visible===undefined&&i.visible)st.visible=now;
          if(st.displayed===undefined&&i.displayed)st.displayed=now;
          if(st.painted===undefined&&i.frame?.record){
            st.painted=now;
            resolve({...st,total:ms(),gpu:i.gpu,workerFailed:i.workerFailed,enters:i.enters,bank:i.bank,
              frame:{record:i.frame.record,first:i.frame.first,tier:i.frame.tier,sites:i.frame.sites,calls:i.frame.calls,triangles:i.frame.triangles},
              memory:i.memory,gl:window.__wlGL||[],workers:window.__wlWorkers.map(x=>({file:x.url.split('/').slice(-2).join('/'),posts:x.posts,msgs:x.msgs,created:+(x.t-t0).toFixed(1),reply:x.first?+(x.first-t0).toFixed(1):null})),
              status:(window.__wlMarks||[]).map(m=>({ms:+(m.t-t0).toFixed(1),text:m.text}))});
            return;
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  });
  if(waitPrefetch||waitSettle)await p.waitForTimeout(2000);
  await open();
  const cold=await collect();
  const idleImported=await p.evaluate(()=>performance.getEntriesByType('resource').some(e=>
    e.name.endsWith('/life/guide.mjs')&&e.responseEnd<=window.__t0));
  if(waitSettle)assert(!idleImported,'settled control loaded the module in advance');
  if(waitPrefetch)assert(idleImported,'no idle import before click');
  verifyGPU(cold.gpu);
  const warm=[];
  for(let n=0;n<2;n++){
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!__wildlife.active());
    await p.evaluate(()=>{window.__wlWorkers=[];window.__wlMarks=[];window.__wlLastStatus=null;window.__wlShell=undefined;window.__wlGL=[];});
    await open();
    warm.push(await collect());
  }
  assert.equal(cold.workerFailed,false,'worker backend');
  assert.equal(cold.frame.record,'guide/0/32','first record');
  const brief=(x)=>({model:importFirst?'warm module':waitPrefetch?'idle prefetched':waitSettle?'settled, no prefetch':'cold module',shell:x.shell,visible:x.visible,displayed:x.displayed,painted:x.painted,total:x.total,
    workerCreated:x.workerCreated,workerPosted:x.workerPosted,workerReply:x.workerReply,
    longestBuildMs:+x.bank.longestBuildMs.toFixed(1),readyMs:x.bank.readyMs===null?null:+x.bank.readyMs.toFixed(1),
    requests:x.bank.requests,hits:x.bank.hits,posted:x.bank.posted,completed:x.bank.completed,bytes:x.bank.bytes,
    gl:x.gl,workers:x.workers,status:x.status});
  return {importFirst,importMs,idleImported,gpu:cold.gpu,cold:brief(cold),warm:warm.map(brief)};
}
// Keep the settled control independent of the idle import now in watch.js.
runGame(test,{width:1400,height:850,setup:waitSettle||importFirst?
  p=>p.addInitScript(()=>{window.requestIdleCallback=undefined;}):null}).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e.stack||e);process.exitCode=1;});
