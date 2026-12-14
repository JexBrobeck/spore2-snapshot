'use strict';
// Drive the real UI in the exported HTML. Observe worker packets only within
// this disposable test page. No modifications to the application file.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const {runChrome}=require('./chrome-session.cjs');
const {verifyGPU}=require('./browser.cjs');
const [file,seconds='120',passes='2']=process.argv.slice(2);
const log={seconds:+seconds,passes:+passes,htmlSha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
  start:new Date().toISOString(),routes:[]};
assert(Number.isInteger(+seconds)&&+seconds>=3&&+seconds<=180);
assert(Number.isInteger(+passes)&&+passes>=1&&+passes<=3);

function observe(){
  const now=()=>performance.now();
  const nativeRAF=window.requestAnimationFrame.bind(window);
  const post=Worker.prototype.postMessage;
  let active=null,flight=null;
  const snap=v=>+v.toFixed(3);
  function stats(a){
    if(!a.length)return {n:0};
    const values=[...a].sort((x,y)=>x-y);
    const q=p=>snap(values[Math.ceil(p*a.length)-1]);
    return {n:a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)};
  }
  let startFrame=0;
  window.requestAnimationFrame=fn=>nativeRAF(t=>{
    startFrame=now();
    try{fn(t);}finally{startFrame=0;}
  });
  Worker.prototype.postMessage=function(packet,...rest){
    if(packet?.type==='init')this.addEventListener('message',({data})=>{
      if(data.type!=='frame'||!flight)return;
      const f=flight;flight=null;
      if(!f.route)return;
      if(data.revision!==f.revision||!data.complete||data.cold)f.route.invalid++;
      f.ack=now();f.build=data.buildMs;f.submit=data.submitMs;
    });
    if(packet?.type!=='frame')return post.call(this,packet,...rest);
    const before=now(),f={route:active,revision:packet.revision,sent:before,updated:!!(packet.body||packet.rows)};
    if(active){
      if(flight||!startFrame)active.invalid++;
      active.frames.push(f);
    }
    flight=f;
    post.call(this,packet,...rest);
    const after=now();f.post=after-before;f.main=after-startFrame;
  };
  document.addEventListener('visibilitychange',()=>{if(active)active.invalid++;});
  const raf=()=>new Promise(nativeRAF);
  const age=()=>document.getElementById('age');
  globalThis.route=async(ms)=>{
    if(active||document.hidden)throw Error('invalid start');
    const v=document.getElementById('view'),slider=age();
    const step=async()=>{await raf();await raf();};
    slider.value=32;slider.dispatchEvent(new Event('input'));
    document.getElementById('single').click();
    await step();while(flight)await raf();
    const route={frames:[],invalid:0,changes:0};
    // A real pointer-down has captured pointer 1. Repeated moves then drive
    // the same drag handler as normal input. Reverse at the edge of the arc.
    if(!v.hasPointerCapture(1))throw Error('camera drag not captured');
    const start=now();active=route;
    let next=0,index=0,time=0;
    do{
      time=await raf()-start;
      // One camera command per animation callback. Each 64-step cycle
      // rewinds the selected organism, then grows it to maturity again.
      if(time>=next&&time<ms-100){
        const level=Math.abs(32-index%64);
        slider.value=level;slider.dispatchEvent(new Event('input'));
        route.changes++;index++;next+=260;
      }
      const x=700+300*(2/Math.PI)*Math.asin(Math.sin(.7*Math.PI*time/(2*300*.009*1000)));
      v.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',pointerId:1,clientX:x,clientY:425,buttons:1}));
    }while(time<ms);
    await raf();active=null;
    for(let i=0;flight&&i<120;i++)await raf();
    const frames=route.frames,duration=now()-start;
    if(!frames.length||frames.some(f=>f.ack===undefined)||document.hidden)throw Error('missing acknowledgment');
    const diff=key=>frames.slice(1).map((f,i)=>f[key]-frames[i][key]);
    const intervals=diff('ack');
    const series=list=>({
      n:list.length,main:stats(list.map(f=>f.main)),post:stats(list.map(f=>f.post)),
      build:stats(list.map(f=>f.build)),submit:stats(list.map(f=>f.submit)),
      roundTrip:stats(list.map(f=>f.ack-f.sent))
    });
    const ruler=age();
    return {duration,invalid:route.invalid,changes:route.changes,
      interval:{...stats(intervals),late:intervals.filter(n=>n>1000/30).length},sent:stats(diff('sent')),
      all:series(frames),edited:series(frames.filter(f=>f.updated)),
      final:{slider:ruler.value,age:document.getElementById('time').textContent,counts:document.getElementById('counts').textContent,pixels:+v.dataset.pixels}};
  };
}
async function test({descriptor,product,send,evaluate,until,exceptions}){
  Object.assign(log,{descriptor,product,exceptions});
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+observe.toString()+')()'});
  await send('Page.navigate',{url:pathToFileURL(file).href});
  await until('document.getElementById("view")?.dataset.complete==="true"');
  const state=await evaluate('({...document.getElementById("view").dataset})');
  log.gpu=state.gpu;verifyGPU(log.gpu);
  assert.equal(state.backend,'worker');assert.equal(+state.pixels,899363);
  for(let i=0;i<+passes;i++){
    const mouse=type=>send('Input.dispatchMouseEvent',{type,x:700,y:425,button:'left',clickCount:1});
    await mouse('mousePressed');
    const r=await evaluate('route('+1000*seconds+')');
    await mouse('mouseReleased');
    log.routes.push(r);
    assert.equal(r.invalid,0);assert.equal(r.all.n,r.interval.n+1);
    assert.equal(r.changes,r.edited.n);
    assert.equal(r.final.slider,r.final.age);assert.equal(r.final.pixels,899363);
    assert.deepEqual(exceptions,[]);
  }
}
runChrome(test).then(()=>{log.passed=true;},e=>{log.failure=e.message;process.exitCode=1;})
  .finally(()=>console.log(JSON.stringify(log,null,2)));
