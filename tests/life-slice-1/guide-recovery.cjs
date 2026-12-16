'use strict';
const {runChrome,wait}=require('./chrome-session.cjs');
const {gameFiles,revision,startPaused,snapshot}=require('./game-fixture.cjs');
const {fixture}=require('./local-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const count=process.argv.includes('--extended')?100:20;

function events(){
  window.__lifecycle=[];
  for(const type of ['visibilitychange','freeze','resume','webglcontextlost','webglcontextrestored']){
    document.addEventListener(type,e=>{
      if(type.startsWith('webgl')&&e.target.id!=='wl-canvas')return;
      __lifecycle.push([type,document.visibilityState,e.isTrusted]);
    },true);
  }
}
async function monitor(){
  const {bufferMeter}=await import('./tests/life-slice-1/meter.mjs');
  const native=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
    const gl=native.call(this,type,...args);
    if(gl&&type==='webgl2'&&this.id==='wl-canvas'&&!window.__buffers){
      window.__buffers=bufferMeter(gl);
      HTMLCanvasElement.prototype.getContext=native;
    }
    return gl;
  };
}
function resources(){
  const info=__wildlife.info();
  return {buffers:__buffers.state(),heap:performance.memory?.usedJSHeapSize,
    bank:info.bank.bytes,entries:info.bank.entries,parkedBytes:info.parkedBytes,coves:info.coves,builds:info.builds,releases:info.releases,
    ...info.memory,selected:info.site,shown:info.displayed,trace:info.trace,zoom:info.view.zoom};
}
function checkFreed(row,warm){
  assert.equal(row.geometries+row.textures+row.programs+row.geometry+row.textureBytes+row.rig+row.rest,0,'scene retained');
  assert.equal(row.builds,row.releases,'subject retained');
  assert.equal(row.buffers.bytes,0,'GL buffer retained');
  assert.equal(row.buffers.allocations,row.buffers.releases,'lost GL buffer release');
  assert.equal(row.entries,1,'only one parked packet');
  assert.equal(row.parkedBytes,warm.parkedBytes,'unexpected retained cove');
  assert(row.parkedBytes>0&&row.parkedBytes+row.bank<3*1024**2,'parked pool cap');
  assert.equal(row.entries,warm.entries,'more bank entries');
  assert.equal(row.bank,warm.bank,'bank payload changed');
}
async function test({descriptor,product,send,evaluate,until,windowState,memory,exceptions},host){
  const log={...revision(),...descriptor,product,memory:{},visits:[]};
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+startPaused+')();('+events+')()'});
  await send('Page.navigate',{url:host.origin+'/index.html?nostart'});
  await until('!!window.__test && document.getElementById("splash").hidden && !playing');
  const heap=async()=>{
    // Outside every timed frame. Check retained JS after collection separately
    // from ordinary churn and the operating system's process working sets.
    await send('HeapProfiler.collectGarbage');
    const {usedSize,backingStorageSize,embedderHeapUsedSize}=await send('Runtime.getHeapUsage');
    const dom=await send('Memory.getDOMCounters');
    return {usedSize,backingStorageSize,embedderHeapUsedSize,total:usedSize+backingStorageSize,dom};
  };
  const state=()=>evaluate('('+snapshot+')()');
  const measure=()=>evaluate('('+resources+')()');
  const settle=()=>evaluate('new Promise(r=>{let n=4;function f(){if(--n)requestAnimationFrame(f);else r(1)}requestAnimationFrame(f)})');
  const shot=async()=>{
    const clip=await evaluate('(()=>{const {x,y,width,height}=document.getElementById("wl-canvas").getBoundingClientRect();return {x,y,width,height,scale:1}})()');
    const data=Buffer.from((await send('Page.captureScreenshot',{format:'png',clip})).data,'base64');
    return createHash('sha256').update(data).digest('hex');
  };
  const open=async()=>{
    await evaluate('document.getElementById("watchLife").click()');
    try {await until('__wildlife.info()?.frame?.record==="guide/0/32" && document.getElementById("wl-status").hidden');}
    catch(e){console.error('open at visit '+log.visits.length,await evaluate('({s:__wildlife.info(),status:document.getElementById("wl-status")?.textContent,hidden:document.hidden})'));throw e;}
    await settle();
  };
  const leave=async()=>{
    await evaluate('document.getElementById("wl-back").click()');
    await until('!__wildlife.active()');await settle();
  };
  await evaluate('('+monitor+')()');
  log.before=await state();log.memory.base=await memory();
  await open();
  log.gpu=await evaluate('__wildlife.info().gpu');verifyGPU(log.gpu);
  await evaluate('["wl-plus","wl-next"].forEach(id=>document.getElementById(id).click())');
  await settle();
  const initial=log.initial=await measure();
  assert.equal(initial.selected,19);assert(initial.trace&&initial.zoom>1);
  log.hash=await shot();
  log.memory.first=await memory();
  await leave();
  const warm=log.warm=await measure();log.heapWarm=await heap();log.memory.warm=await memory();
  assert.equal(warm.bank,initial.bank,'wrong packet on first exit');
  assert.equal(warm.coves,1,'unexpected cove count');
  checkFreed(warm,warm);
  for(let j=1;j<=count;j++){
    await open();await leave();
    const sample=await measure();log.visits.push(sample);
    checkFreed(sample,warm);
    if(j>count-5||j%5===0||j===1){sample.collected=await heap();log.memory['visit'+j]=await memory();}
  }
  await open();
  log.heapDelta=log.visits.slice(-5).map(v=>v.collected.total-log.heapWarm.total);
  log.afterFirstReturn=log.visits.slice(-5).map(v=>v.collected.total-log.visits[0].collected.total);
  assert.equal((await measure()).coves,1,'cove rebuilt while re-entering');
  log.reopened=await shot();
  assert.equal(log.reopened,log.hash,'changed render on re-entry');
  await windowState('minimized');await until('document.hidden');
  await send('Page.setWebLifecycleState',{state:'frozen'});await wait(650);
  await send('Page.setWebLifecycleState',{state:'active'});await windowState('normal');
  await until('!document.hidden && __lifecycle.length>=4');
  await settle();
  log.events=await evaluate('__lifecycle');
  assert.deepEqual(log.events,[
    ['visibilitychange','hidden',true],['freeze','hidden',true],
    ['resume','hidden',true],['visibilitychange','visible',true]]);
  log.resumed=await shot();assert.equal(log.resumed,log.hash,'changed render on resume');
  log.afterResume=await state();assert.deepEqual(log.afterResume,log.before);
  // Inject faults only after the ordinary retention and visibility checks.
  await leave();
  await evaluate(`(()=>{
    const gl=document.getElementById('wl-canvas').getContext('webgl2');
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
    gl.bufferData(gl.ARRAY_BUFFER,256,gl.STATIC_DRAW);
    window.__release=()=>gl.deleteBuffer(b);
  })()`);
  const leak=await measure();
  assert.throws(()=>checkFreed(leak,warm),/GL buffer retained/);
  log.rejectedBytes=leak.buffers.bytes;
  await evaluate('__release()');
  checkFreed(await measure(),warm);
  await open();
  await evaluate(`(()=>{
    __buffers.restore();
    const gl=document.getElementById('wl-canvas').getContext('webgl2');
    window.__loss=gl.getExtension('WEBGL_lose_context');__loss.loseContext();
  })()`);
  await until('__wildlife.info().lost');
  await wait(180);
  await evaluate('__loss.restoreContext()');
  await until('__wildlife.info().restores===1 && __wildlife.info().frame?.record==="guide/0/32"');
  await settle();
  log.injected=await evaluate('__lifecycle.slice(4)');
  assert.deepEqual(log.injected,[['webglcontextlost','visible',true],['webglcontextrestored','visible',true]]);
  log.restored=await shot();
  assert.equal(log.restored,log.hash,'changed render after graphics loss');
  await leave();
  log.after=await state();assert.deepEqual(log.after,log.before);
  log.memory.final=await memory();
  assert.deepEqual(exceptions,[]);assert.deepEqual(host.missing,[]);
  return log;
}
(async()=>{
  const host=await fixture([...gameFiles(),'tests/life-slice-1/meter.mjs']);
  try{console.log(JSON.stringify(await runChrome(session=>test(session,host)),null,2));}
  finally{host.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
