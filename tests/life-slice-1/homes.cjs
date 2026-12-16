'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const phone=process.argv.includes('phone');
runGame(async page=>{
  await page.evaluate(async text=>{
    Saves.apply(await Saves.open(text),'T66');
    if(document.querySelector('#play').getAttribute('aria-pressed')==='true')document.querySelector('#play').click();
    setView('globe');await window.__vis3d.enable();
    const p=window.__planet;
    const st=p.settlements.filter(s=>s.homes?.length).sort((a,b)=>b.homes.length-a.homes.length)[0];
    if(!st)throw Error('mature fixture has no homes');
    const k=st.k;
    eval('probeAt = { i: '+(k%p.W)+', j: '+Math.floor(k/p.W)+' }');
    eval('diveExact = true');eval("setView('close')");
  },fs.readFileSync(path.join(__dirname,'../fixtures/mature.s2w.txt'),'utf8'));
  await page.waitForFunction(()=>window.__vis3d.surfaceInfo()?.homes?.houses>0,null,{timeout:8000});
  const before=await page.evaluate(snapshot);
  await page.waitForTimeout(700);
  const out=await page.evaluate(()=>{
    const gl=document.querySelector('#map3d').getContext('webgl2');
    const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    const {homes,triangles}=__vis3d.surfaceInfo();
    return {gpu,homes,triangles};
  });
  console.log(out);verifyGPU(out.gpu);
  assert.equal(out.homes.draws,1);assert.equal(out.homes.omitted,0);
  assert(out.homes.triangles<=(phone?16000:40000)&&out.triangles<=(phone?90000:240000));
  const after=await page.evaluate(snapshot);
  for(const key of ['world','rng','step','clock'])assert.equal(after[key],before[key]);
  return out;
},{width:phone?400:1400,height:phone?820:850,touch:phone})
.then(()=>console.log('PASS homes')).catch(e=>{console.error(e);process.exitCode=1;});
