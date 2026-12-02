const { chromium }=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const audit=require('./traversal');
const scenarios=[
  {name:'straight',query:'site=forest',moves:[['advance',180],['advance',180],['walkBack',180],['walkBack',180]]},
  {name:'multidirectional',query:'site=mixed',moves:[['advance',180],['turn',-393],['advance',190],['walkBack',190],['turn',393],['walkBack',180]]},
  {name:'antimeridian',query:'lat=12&lon=179.999',moves:[['turn',-243],['advance',180],['advance',180],['walkBack',180],['walkBack',180],['turn',243]]},
  {name:'high-latitude',query:'lat=80&lon=20',moves:[['advance',180],['advance',180],['walkBack',180],['walkBack',180]]}
];
function observeListeners(){
  const active=[];
  const add=EventTarget.prototype.addEventListener, remove=EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener=function(type,fn,options){
    const result=Reflect.apply(add,this,[type,fn,options]);
    if(Error().stack.includes('/spike2/live/main.js'))active.push({target:this,type,fn,options});
    return result;
  };
  EventTarget.prototype.removeEventListener=function(type,fn,options){
    const result=Reflect.apply(remove,this,[type,fn,options]);
    const index=active.findIndex(row=>row.target===this&&row.type===type&&row.fn===fn&&row.options===options);
    if(index>=0)active.splice(index,1);
    return result;
  };
  window.__auditListeners=()=>active.map(row=>({type:row.type,target:row.target===window?'window':row.target.tagName}));
}
function contextProbe(){
  const canvas=document.querySelector('canvas'), gl=canvas.getContext('webgl2');
  const ext=gl?.getExtension('WEBGL_lose_context');
  if(!ext)return {supported:false};
  window.__auditContext={supported:true, events:[], counts:{before:0,lost:0,restored:0}};
  const result=window.__auditContext;
  return new Promise(resolve=>{
    let phase='before', frames=0;
    const names=['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'];
    const methods=names.map(name=>[name,gl[name]]);
    function finish(timedOut){
      clearTimeout(timeout);
      for(const [name] of methods)delete gl[name];
      result.timedOut=timedOut;
      result.contextLost=gl.isContextLost();
      result.live=__live.live();
      resolve(result);
    }
    const timeout=setTimeout(()=>finish(true),20000);
    for(const [name,fn] of methods)gl[name]=function(...args){
      result.counts[phase]++;
      return Reflect.apply(fn,this,args);
    };
    canvas.addEventListener('webglcontextlost',e=>{
      // Observe only. Three.js must opt in to restoration with its own listener.
      result.events.push({event:'lost',defaultPrevented:e.defaultPrevented,live:__live.live()});
      phase='lost';
      setTimeout(()=>ext.restoreContext(),100);
    },{once:true});
    canvas.addEventListener('webglcontextrestored',()=>{
      result.events.push({event:'restored',live:__live.live()});
      phase='restored';frames=0;
    },{once:true});
    function next(){
      frames++;
      if(phase==='before'&&frames===4)ext.loseContext();
      if(phase==='restored'&&frames===5){finish(false);return;}
      if(!result.timedOut)requestAnimationFrame(next);
    }
    requestAnimationFrame(next);
  });
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
 const write=(name,data)=>fs.writeFileSync(path.join(__dirname,name+'.json'),JSON.stringify(data));
 const log=[];
 try{
  const cdp=await browser.newBrowserCDPSession();
  const {gpu}=await cdp.send('SystemInfo.getInfo');
  write('environment',{chrome:browser.version(),playwright:require('playwright/package.json').version,headless:true,viewport:[1400,850],dpr:2,
    renderer:gpu.auxAttributes.glRenderer,features:gpu.featureStatus,cpuThrottle:1});
  for(const spec of scenarios.filter(s=>(process.env.M6_ROUTE || 'straight,multidirectional,antimeridian').split(',').includes(s.name))){
   const context=await browser.newContext({viewport:{width:1400,height:850},deviceScaleFactor:2});
   const errors=[], pending=[],scripts=[];
   try {
    await context.route('**/*',route=>route.continue());
    await context.addInitScript(observeListeners);
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push({kind:'page',message:String(error)}));
    page.on('console',m=>{if(m.type()==='error')errors.push({kind:'console',message:m.text()});});
    page.on('response',response=>{
     const u=new URL(response.url());
     if(u.origin!=='http://127.0.0.1:8000'||!u.pathname.endsWith('.js'))return;
     pending.push(response.body().then(body=>scripts.push({path:u.pathname,
       sha256:createHash('sha256').update(body).digest('hex'),matchesCheckout:body.equals(fs.readFileSync('.'+u.pathname))})));
    });
    await page.goto('http://127.0.0.1:8000/spike2/live/index.html?'+spec.query);
    await page.waitForFunction(()=>window.__live?.tiles.size>0,null,{timeout:60000});
    await Promise.all(pending);
    if(scripts.length!==21||scripts.some(s=>!s.matchesCheckout))throw Error('Script identity mismatch');
    const data=await page.evaluate(spec.moves?audit:contextProbe,spec);
    const display=spec.moves?{before:data.stages[0].keys.length,after:data.stages.at(-1).keys.length}:data;
    write(spec.name,{spec,scripts,errors,data});
    if(!spec.moves)await page.screenshot({path:path.join(__dirname,'context-restored.png')});
    log.push({scenario:spec.name,display,errors});
   }catch(error){log.push({scenario:spec.name,error:String(error.stack||error),errors});process.exitCode=1;}
   finally{await context.close();write('traversal-log',log);}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});


