'use strict';
// Measures the real game clock beside the 3D view. After the warm entry,
// every callback in the measured interval counts, including year boundaries.
// Usage: node tests/life-slice-1/shore-perf.cjs [seconds] [speed] [touch]
const assert=require('node:assert/strict');
const {runGame}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const [seconds=18,speed=1,layout='desktop']=process.argv.slice(2);
assert(+seconds>=4&&+seconds<=240&&[1,4,16,64].includes(+speed));
const narrow=layout==='touch';
async function measure({seconds,speed}){
  const {gpuTimer,stats,bufferMeter,raf}=await import('./tests/life-slice-1/meter.mjs');
  const request=window.requestAnimationFrame,frame=Clock.frame,create=HTMLCanvasElement.prototype.getContext;
  let gl,meter,timer,running=false,cost=0,previous=0,start=0,peak=0;
  const samples={sim:[],game:[],paint:[],interval:[],upload:[]};
  const peakCost={calls:0,triangles:0,subjects:0,bodyTriangles:0,rig:0};
  HTMLCanvasElement.prototype.getContext=function(kind,...args){
    const result=create.call(this,kind,...args);
    if(result&&!gl&&kind==='webgl2'&&this.id==='map3d'){
      gl=result;meter=bufferMeter(gl);timer=gpuTimer(gl);
      HTMLCanvasElement.prototype.getContext=create;
    }
    return result;
  };
  Clock.frame=function(...args){
    const t=performance.now(),n=frame.apply(this,args);
    cost=performance.now()-t;
    return n;
  };
  window.requestAnimationFrame=function(fn){
    if(fn.name!=='tick')return request.call(window,fn);
    const game=fn===window.tick;
    return request.call(window,t=>{
      if(!running){fn(t);return;}
      if(!game&&timer){timer.poll();timer.begin('shore');}
      cost=0;
      const a=performance.now();
      fn(t);
      const elapsed=performance.now()-a;
      if(game){samples.sim.push(cost);samples.game.push(elapsed);return;}
      timer?.end();samples.paint.push(elapsed);
      if(previous)samples.interval.push(t-previous);
      previous=t;
      samples.upload.push(meter.frame().uploaded);
      const info=__vis3d.info(),c=info.surface?.study;
      if(!c)throw Error('shore disappeared');
      peakCost.calls=Math.max(peakCost.calls,info.calls);
      peakCost.triangles=Math.max(peakCost.triangles,info.triangles);
      peakCost.subjects=Math.max(peakCost.subjects,c.instances);
      peakCost.bodyTriangles=Math.max(peakCost.bodyTriangles,c.tris);
      peakCost.rig=Math.max(peakCost.rig,c.rig);
      peak=Math.max(peak,performance.memory?.usedJSHeapSize||0);
    });
  };
  const pause=ms=>new Promise(r=>setTimeout(r,ms)),click=id=>document.getElementById(id).click();
  const beforeClick=performance.now();
  click('find-life');
  while(!__vis3d.surfaceInfo()?.study?.instances){
    if(performance.now()-beforeClick>14000)throw Error('shore entry');
    await raf();
  }
  const entry=performance.now()-beforeClick,debug=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
  await pause(1250);await raf();
  __setSpeed(speed);
  const state=()=>({steps:Clock.steps,owed:Clock.owed,step:__planet.step_,lost:Clock.dropped,year:__planet.year,
    tick:__habitats.read(__planet).tick,half:!!__planet._half,visits:__roamers.get(__planet)?.visits||0});
  const open=state();
  start=performance.now();running=true;click('play');
  while(performance.now()-start<seconds*1000)await raf();
  running=false;
  const ms=performance.now()-start;
  click('play');
  const final=state(),active=meter.state(),program=__vis3d.info();
  const queries=await timer.report();
  const pixels=__vis3d.buffer();
  const held=[];
  for(let i=0;i<10;i++){
    click('sh-out');await raf();await raf();
    const m=__vis3d.info();
    held.push({g:m.geometries,t:m.textures,b:meter.state().bytes});
    if(i<9){
      click('find-life');
      for(let j=0;j<12&&!__vis3d.surfaceInfo()?.study?.instances;j++)await raf();
      if(!__vis3d.surfaceInfo()?.study?.instances)throw Error('reopen');
    }
  }
  const after=meter.state();
  meter.restore();window.requestAnimationFrame=request;Clock.frame=frame;
  return {speed,seconds,ms,entry,gpu,pixels,open,final,rate:1000*(final.steps-open.steps)/ms,
    dropped:final.lost-open.lost,peakCost,program,queries,active,peak,held,after,
    slow:samples.interval.filter(v=>v>1000/30).length,
    samples:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,stats(v)]))};
}
runGame(async page=>{
  const r=await page.evaluate(measure,{seconds:+seconds,speed:+speed});
  verifyGPU(r.gpu);
  assert(r.final.steps>r.open.steps);
  assert.equal(r.final.step-r.open.step,r.final.tick-r.open.tick);
  assert.equal(r.final.steps-r.open.steps,r.final.tick-r.open.tick);
  assert(r.pixels.w*r.pixels.h<=(narrow?360000:900000));
  assert(r.peakCost.calls<=(narrow?75:120)&&r.peakCost.triangles<=(narrow?90000:240000));
  assert(r.peakCost.subjects<=6&&r.peakCost.bodyTriangles<=40000);
  assert(r.samples.sim.n&&r.samples.sim.n>=r.samples.paint.n*.98&&r.samples.interval.n===r.samples.paint.n-1);
  assert.deepEqual(r.held.at(-1),r.held[1],'unexpected growth after ten ground visits');
  return {...r,layout};
},{width:narrow?400:1400,height:narrow?820:850,touch:narrow,
  extra:['tests/life-slice-1/meter.mjs']})
.then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
