'use strict';
// T112. One steady-state run per level in the stock game. Observe renderer
// totals after the crossfade, without polling world data during the sample.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const coast=process.argv.includes('coast');

async function measure(page,level){
  await page.waitForTimeout(1500);
  const result=await page.evaluate(async level=>{
    const next=()=>new Promise(requestAnimationFrame);
    const samples=[];
    let previous=await next();
    for(let i=0;i<180;i++){
      const now=await next();
      samples.push(now-previous);
      previous=now;
    }
    samples.sort((a,b)=>a-b);
    const pct=p=>+samples[Math.ceil(samples.length*p/100)-1].toFixed(2);
    const {calls,triangles,region,surface}=__vis3d.info();
    const gl=document.querySelector('#map3d').getContext('webgl2');
    const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    const tier=level==='surface'?__vis3d.surfaceDebug().tier:null;
    const cap=level==='globe'?[80000,8]:[90000,75];
    if(tier)Vis3DSurface.budget(tier).total.forEach((v,i)=>cap[i]=Math.min(v,cap[i]));
    return {level,tier,cap,gpu,buffer:__vis3d.buffer(),p50:pct(50),p95:pct(95),p99:pct(99),calls,triangles,
      mode:__vis3d.zoomState().mode, region:level==='region'?region:null,
      surface:level==='surface'?surface:null};
  },level);
  console.log(JSON.stringify(result));
  verifyGPU(result.gpu);
  assert(result.triangles>0&&result.calls>0);
  assert(result.triangles<=result.cap[0]&&result.calls<=result.cap[1],level+' geometry budget');
  assert(result.buffer.w*result.buffer.h<=360000,level+' pixel budget');
  return result;
}
runGame(async page=>{
  const k=await page.evaluate(async ({text,coast})=>{
    Saves.apply(await Saves.open(text),'T112');
    if(document.querySelector('#play').getAttribute('aria-pressed')==='true')document.querySelector('#play').click();
    setView('globe');await window.__vis3d.enable();
    // Same save, different windows. The nursery town has no mooring.
    return coast?3896:6070;
  },{text:fs.readFileSync(path.join(__dirname,'../fixtures/mature.s2w.txt'),'utf8'),coast});
  await page.waitForFunction(()=>window.__vis3d.active()&&window.__vis3d.zoomState()?.mode==='globe');
  const before=await page.evaluate(snapshot);
  const globe=await measure(page,'globe');
  assert.equal(globe.mode,'globe');
  assert(await page.evaluate(k=>__vis3d.focusCell(k,{h:.27,now:true}),k));
  await page.waitForFunction(()=>window.__vis3d.info().region?.handoff===1);
  const region=await measure(page,'region');
  assert.equal(region.region.focus,k);
  assert.equal(region.region.handoff,1);
  await page.evaluate(()=>document.querySelector('#zin').click());
  await page.waitForFunction(()=>window.__vis3d.surfaceInfo()?.homes?.houses>0);
  const local=await measure(page,'surface');
  assert.equal(local.mode,'surface');
  assert(local.surface.haze&&local.surface.weather.lines&&local.surface.rivers.draws);
  assert(coast?local.surface.boats.count:local.surface.study.instances);
  const after=await page.evaluate(snapshot);
  for(const key of ['world','rng','step','clock'])assert.equal(after[key],before[key]);
},{width:400,height:850,touch:true}).then(()=>console.log('PASS sample')).catch(e=>{console.error(e);process.exitCode=1;});
