'use strict';
// node tests/life-slice-1/recovery.cjs PATH.html [startup|recover] [worker|inline]
// This uses the exact, unmodified offline file. It never opens a user profile.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {verifyGPU}=require('./browser.cjs');
const {runChrome,wait}=require('./chrome-session.cjs');
const [file,mode='recover',backend='worker']=process.argv.slice(2);
assert(['recover','startup'].includes(mode)&&['worker','inline'].includes(backend));
const hash=b=>createHash('sha256').update(b).digest('hex');
const log={mode,backend,htmlSha256:hash(fs.readFileSync(file)),start:new Date().toISOString()};

function observe(){
  const state=globalThis.measurement={events:[],longTasks:[],reading:0,first:0,complete:0,groups:0};
  for(const event of ['visibilitychange','freeze','resume']){
    document.addEventListener(event,()=>state.events.push([event,document.visibilityState,performance.now()]));
  }
  new PerformanceObserver(list=>{
    for(const t of list.getEntries())state.longTasks.push([t.startTime,t.duration]);
  }).observe({type:'longtask',buffered:true});
  const observer=new MutationObserver(list=>{
    for(const m of list){
      const v=m.target;
      if(!state.reading&&v.id==='counts'&&v.textContent)state.reading=performance.now();
      if(v.id!=='view')continue;
      if(!state.first&&v.dataset.first)state.first=performance.now();
      if(m.attributeName==='data-complete'&&v.dataset.complete==='true'){
        if(!state.complete)state.complete=performance.now();
        state.groups++;
      }
    }
  });
  observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-first','data-complete']});
}

function selection(){
  const el=id=>document.getElementById(id);
  return {name:el('name').textContent,age:el('age').value,counts:el('counts').textContent,
    cut:el('cut').getAttribute('aria-pressed'),site:el('site').textContent,mass:el('mass').textContent,
    tissues:el('tissues').innerText,hidden:el('inspect').hidden,marker:el('marker').hidden,
    pixels:+el('view').dataset.pixels,complete:el('view').dataset.complete==='true',
    ready:el('message').hidden};
}

async function loseContext(graphics,until){
  await graphics('enable');
  const result=await graphics('evaluate',{expression:'WebGL2RenderingContext.prototype',objectGroup:'loss-check'});
  const {objects}=await graphics('queryObjects',{prototypeObjectId:result.result.objectId,objectGroup:'loss-check'});
  const invoke=async fn=>{
    const r=await graphics('callFunctionOn',{objectId:objects.objectId,returnByValue:true,functionDeclaration:String(fn)});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
    return r.result.value;
  };
  try{
    await invoke(function(){
      if(this.length!==1)throw Error('expected one active WebGL2 context');
      const gl=this[0],ext=gl.getExtension('WEBGL_lose_context');
      if(!ext)throw Error('no WebGL loss control');
      this.events=[];
      for(const ev of ['webglcontextlost','webglcontextrestored'])
        gl.canvas.addEventListener(ev,e=>this.events.push([ev,e.isTrusted]),{once:true});
      this.ext=ext;ext.loseContext();
    });
    await until('!document.getElementById("message").hidden && document.getElementById("message").innerText.includes("interrupted")');
    await invoke(function(){this.ext.restoreContext();});
    await until('document.getElementById("message").hidden && document.getElementById("view").dataset.complete==="true"');
    const events=await invoke(function(){return this.events;});
    assert.deepEqual(events,[['webglcontextlost',true],['webglcontextrestored',true]]);
    return events;
  }finally{await graphics('releaseObjectGroup',{objectGroup:'loss-check'});}
}

async function test({descriptor,product,send,evaluate,until,viewport,windowState,memory,exceptions,graphics}){
  Object.assign(log,{descriptor,product,exceptions});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+observe.toString()+')()'});
  const ready='document.getElementById("view")?.dataset.complete==="true"';
  const settle=()=>evaluate('new Promise(resolve=>{let n=6;function f(){if(--n)requestAnimationFrame(f);else resolve(true)}requestAnimationFrame(f)})');
  const get=()=>evaluate('('+selection.toString()+')()');
  let count=0;
  const shot=async()=>{
    // Centered subject and marker. Exclude the compositor's translucent UI,
    // whose text and state we compare separately in selection().
    const clip={x:400,y:14,width:600,height:604,scale:1};
    const data=Buffer.from((await send('Page.captureScreenshot',{format:'png',clip})).data,'base64');
    if(process.env.T36_CAPTURE)fs.writeFileSync(require('node:path').join(process.env.T36_CAPTURE,backend+'-recovery-'+(++count)+'.png'),data);
    return hash(data);
  };
  const url=pathToFileURL(file).href+(backend==='inline'?'?inline':'');
  await send('Page.navigate',{url});
  await until('globalThis.measurement?.complete>0');
  await settle();
  log.startup=await evaluate(`(()=>{
    const d=document.getElementById('view').dataset;
    return {backend:d.backend,gpu:d.gpu,contextMs:+d.contextMs,firstFrame:JSON.parse(d.first),
      reading:measurement.reading,first:measurement.first,complete:measurement.complete,longTasks:measurement.longTasks,
      viewport:[innerWidth,innerHeight],pixels:+d.pixels};
  })()`);
  const a=log.startup;
  verifyGPU(a.gpu);
  assert.equal(a.backend,backend==='worker'?'worker':'canvas');
  assert.deepEqual(a.viewport,[1400,850]);
  assert.equal(a.pixels,899363);
  assert(a.reading>0&&a.first>=a.reading&&a.complete>a.first);
  assert.deepEqual(exceptions,[]);
  if(mode==='startup')return;
  log.memory={initial:await memory()};
  const click=async(x,y)=>{
    for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});
  };
  await evaluate("document.getElementById('wide').click()");
  await settle();
  const angle=Math.PI+.05-.12,k=850/(2*154);
  await click(700+92*Math.sin(angle)*k,850*.425+(92*Math.cos(angle)*Math.sin(1.14)-3*Math.cos(1.14))*k);
  await until('document.getElementById("name").textContent==="Specimen 25" && '+ready);
  await settle();
  await evaluate(`(()=>{
    const a=document.getElementById('age');
    a.value=31;a.dispatchEvent(new Event('input'));document.getElementById('cut').click();
    const v=document.getElementById('view');v.focus();v.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
  })()`);
  await until('!document.getElementById("marker").hidden && '+ready);
  await settle();
  const expected=log.selected=await get();
  assert.equal(expected.counts,'23 sites · 457 mass units');
  assert.equal(expected.mass,'46 mass units');assert.equal(expected.cut,'true');
  assert(!expected.hidden&&!expected.marker&&expected.ready&&expected.complete);
  const initial=log.image=await shot();
  log.visits=[];
  for(let i=1;i<=20;i++){
    for(const [w,h,pixels] of [[400,850,340000],[1400,850,899363]]){
      await viewport(w,h);
      await until(ready+' && +document.getElementById("view").dataset.pixels==='+pixels);
      assert.deepEqual(await get(),{...expected,pixels});
    }
    log.visits.push(i);
    if(i%5===0)log.memory['visit'+i]=await memory();
  }
  await settle();log.afterVisits=await shot();
  assert.equal(log.afterVisits,initial,'image changed on re-entry');
  await windowState('minimized');
  await until('document.hidden');
  await send('Page.setWebLifecycleState',{state:'frozen'});
  await wait(650);
  await send('Page.setWebLifecycleState',{state:'active'});
  await windowState('normal');
  await until('!document.hidden && measurement.events.length>=4');
  await settle();
  log.events=await evaluate('measurement.events');
  assert.deepEqual(log.events.map(([name,state])=>[name,state]),[
    ['visibilitychange','hidden'],['freeze','hidden'],['resume','hidden'],['visibilitychange','visible']]);
  assert.deepEqual(await get(),expected);
  log.afterResume=await shot();
  assert.equal(log.afterResume,initial,'image changed on resume');
  log.loss=await loseContext(graphics,until);
  await settle();assert.deepEqual(await get(),expected);
  log.afterRestore=await shot();
  assert.equal(log.afterRestore,initial,'image changed on context restoration');
  await evaluate("document.getElementById('play').click()");
  await until('document.getElementById("time").textContent==="32"');
  await settle();
  log.replayed=await get();
  assert.deepEqual(log.replayed,{...expected,age:'32'});
  assert.deepEqual(exceptions,[]);
  log.memory.end=await memory();
}
runChrome(test).then(()=>{log.passed=true;},e=>{log.failure=e.message;process.exitCode=1;})
  .finally(()=>console.log(JSON.stringify(log,null,2)));
