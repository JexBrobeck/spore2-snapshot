// Test instrumentation for the actual game loop and its Wildlife view.
// Samples are collected in page time. No simulation step is injected here.
import {bufferMeter,gpuTimer,stats,raf} from './meter.mjs';

const now=()=>performance.now();
const intervals=values=>({...stats(values),over30:values.filter(v=>v>1000/30).length});
const get=id=>document.getElementById(id);
function ledger(){
  const p=window.__planet,R=__roamers.get(p);
  return {year:p.year,step:p.step_,half:!!p._half,clockSteps:Clock.steps,owed:Clock.owed,
    droppedSeconds:Clock.dropped,measuredRate:Clock.actual(),species:p.animals.length,
    visits:R?.visits??0,agents:R?.patch?.agents.filter(a=>a.alive).length??0,
    settlements:p.settlements?.length??0,heap:performance.memory?.usedJSHeapSize};
}
function phase(name){
  return {name,start:now(),before:ledger(),last:0,callback:0,frames:0,draws:0,
    upload:[],calls:0,triangles:0,pixels:0,interval:[],arrival:[],paint:[],pose:[],submit:[],ui:[],
    sim:[],game:[],other:[],account:[],owed:[],changes:[],slowest:[],lastId:-1,skipped:0,behind:0};
}

function summary(r){
  const after=ledger(),ms=now()-r.start,completed=after.clockSteps-r.before.clockSteps;
  return {name:r.name,ms,frames:r.frames,draws:r.draws,completed,stepsPerSecond:1000*completed/ms,
    speed:Clock.speed,before:r.before,after,dropped:after.droppedSeconds-r.before.droppedSeconds,
    intervals:intervals(r.interval),arrivals:intervals(r.arrival),gameTick:stats(r.game),sim:stats(r.sim),
    surroundingUI:stats(r.other),wildlife:stats(r.paint),pose:stats(r.pose),submit:stats(r.submit),
    combinedUI:stats(r.ui),accounted:stats(r.account),upload:stats(r.upload),owed:stats(r.owed),
    firstDraws:stats(r.changes),calls:r.calls,triangles:r.triangles,pixels:r.pixels,
    worst:r.slowest,skipped:r.skipped,behind:r.behind};
}

function instruments(){
  let current=null,gl,timer,meter,stepCost=0,gameUI=0,gameTime=-1;
  const next=window.requestAnimationFrame,frame=Clock.frame,context=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
    const result=context.call(this,type,...args);
    if(type==='webgl2'&&this.id==='wl-canvas'&&result&&!gl){
      gl=result;meter=bufferMeter(gl);timer=gpuTimer(gl);
      HTMLCanvasElement.prototype.getContext=context;
    }
    return result;
  };
  Clock.frame=function(...args){
    const a=now(),n=frame.apply(this,args);
    stepCost=now()-a;return n;
  };
  window.requestAnimationFrame=function(fn){
    const game=fn===window.tick,painting=fn.name==='paintWildlife';
    if(!game&&!painting)return next.call(window,fn);
    return next.call(window,t=>{
      const r=current;
      if(!r){fn(t);return;}
      if(game){
        stepCost=0;
        const first=now();
        fn(t);
        const elapsed=now()-first;
        gameUI=Math.max(0,elapsed-stepCost);gameTime=t;
        r.game.push(elapsed);r.sim.push(stepCost);r.other.push(gameUI);
        r.owed.push(Clock.owed);
        if(Clock.reached().behind)r.behind++;
        if(r.name==='map')observe(r,t,first,0);
        return;
      }
      if(timer){timer.poll();timer.begin(r.name);}
      const start=now();
      fn(t);
      const cost=now()-start;
      timer?.end();
      observe(r,t,start,cost);
    });
  };
  function observe(r,t,start,cost){
    if(r.last){
      const dt=t-r.last;
      r.interval.push(dt);r.arrival.push(start-r.callback);
      if(r.slowest.length<5||dt>r.slowest.at(-1).dt){
        r.slowest.push({frame:r.frames,dt,time:t,previousSim:r.sim.at(-2),previousPaint:r.paint.at(-1),
          step:Clock.steps,owed:Clock.owed,year:__planet.year});
        r.slowest.sort((a,b)=>b.dt-a.dt);r.slowest.length=Math.min(r.slowest.length,5);
      }
    }
    r.last=t;r.callback=start;r.frames++;
    if(r.name==='map')return;
    r.paint.push(cost);
    const f=__wildlife.info()?.frame;
    const uploads=meter?.frame();
    if(uploads)r.upload.push(uploads.uploaded);
    if(f&&f.id!==r.lastId){
      r.lastId=f.id;r.draws++;
      r.pose.push(f.poseMs);r.submit.push(f.submitMs);
      if(f.first)r.changes.push(cost);
      r.calls=Math.max(r.calls,f.calls);r.triangles=Math.max(r.triangles,f.triangles);r.pixels=Math.max(r.pixels,f.pixels);
      if(gameTime===t){
        r.ui.push(gameUI+Math.max(0,cost-f.poseMs));
        r.account.push(stepCost+gameUI+cost);
      }else r.skipped++;
    }
  }
  return {
    begin(name){current=phase(name);},
    finish(){const result=summary(current);current=null;return result;},
    state:()=>meter?.state(),
    async stop(){
      current=null;Clock.frame=frame;window.requestAnimationFrame=next;
      HTMLCanvasElement.prototype.getContext=context;
      const report=await timer?.report();
      meter?.restore();return report;
    }
  };
}

// Camera input is sent through the same DOM controls as play. Use real
// elapsed time. Never put a timer on the simulation, omit a slow frame or
// overwrite its RNG. 'map' is the identical starting world without Wildlife.
export async function run({seconds,speed,passes,mode}){
  const monitor=instruments(),out={mode,seconds,speed,route:[],before:ledger()};
  const max=out.peaks={geometry:0,textureBytes:0,rig:0,rest:0,heap:0};
  function sample(){
    const info=__wildlife.info();
    if(!info)return;
    max.heap=Math.max(max.heap,performance.memory?.usedJSHeapSize||0);
    for(const key of ['geometry','textureBytes','rig','rest'])max[key]=Math.max(max[key],info.memory[key]);
  }
  function click(id){get(id).click();}
  function down(canvas,x,kind='pointermove'){
    canvas.dispatchEvent(new PointerEvent(kind,{clientX:x,clientY:180,pointerId:175,
      pointerType:'mouse',buttons:1,bubbles:true}));
  }
  await raf();await raf();
  window.__setSpeed(speed);
  if(!playing)click('play');
  if(mode!=='map'){
    const start=now();monitor.begin('open');click('watchLife');
    out.openMs=now()-start;
    while(!__wildlife.info()?.frame){
      await raf();
      if(now()-start>14000)throw Error(get('wl-status')?.textContent||'entry timeout');
    }
    out.firstSubmission=now()-start;
    await raf();await raf();
    out.open=monitor.finish();
    out.first=__wildlife.info();sample();
    if(!out.first.animating)click('wl-motion');
  }
  for(let pass=0;pass<passes;pass++){
    let action=0,stamp=-1;
    const canvas=get('wl-canvas');
    const name=mode==='map'?'map':pass?'warm'+pass:'first';
    const seen=new Set(),input=[],lag=[],slider=get('wl-age');
    const requests=__wildlife.info()?.bank.requests||0;
    const start=now();
    if(canvas)down(canvas,240,'pointerdown');
    monitor.begin(name);
    for(;;){
      const t=await raf(),s=Math.max(0,(t-start)/1000);
      if(s>=seconds)break;
      if(mode==='map')continue;
      if(document.hidden||!__wildlife.active())throw Error('route hidden');
      if(Math.floor(s)!==stamp){stamp=Math.floor(s);sample();}
      down(canvas,240-s*87.5);
      if(mode==='scrub'){
        // Four device samples per animation frame, reversing once a second.
        // Count actual displayed frames too. A frozen body is not a pass.
        const before=now();
        for(let i=0;i<4;i++){
          const u=(s+i/240)%2;
          slider.value=Math.round(32*Math.abs(u-1));
          slider.dispatchEvent(new Event('input',{bubbles:true}));
        }
        input.push(now()-before);
        const i=__wildlife.info();
        if(i.displayed!==i.frame.record)throw Error('stale site label');
        seen.add(i.displayed);
        lag.push(Math.abs(i.age-Number(i.displayed.split('/')[2])));
      }
      if(mode==='guide'){
        const at=[4,21,26,41,46,59,64,79,84,98,103,114];
        if(s>=at[action]){
          const index=action++;
          if(index%4===0)click('wl-grow');
          else if(index%4===1)click('wl-trace');
          else if(index%4===2)click('wl-trace');
          else document.querySelector('[data-form="'+((index+1)/4%3)+'"]').click();
        }
      }
    }
    const result=monitor.finish();
    if(mode==='scrub'){
      result.scrub={events:input.length*4,handling:stats(input),distinct:seen.size,
        stepLag:stats(lag),requests:__wildlife.info().bank.requests-requests};
    }
    out.route.push(result);
    if(canvas)down(canvas,240-seconds*87.5,'pointercancel');
  }
  out.after=ledger();out.last=__wildlife.info();
  out.buffers=monitor.state();
  if(mode!=='map'){
    out.gpu=out.last.gpu;
    if(out.last.workerFailed||out.last.losses||out.last.frames===0)throw Error('renderer fault');
    click('wl-back');
    await raf();await raf();
    out.teardown={buffers:monitor.state(),memory:__wildlife.info().memory};
  }
  if(playing)click('play');
  out.queries=await monitor.stop();
  return out;
}
