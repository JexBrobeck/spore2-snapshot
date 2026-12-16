'use strict';
// T93. Reuse the T92 cells and linear sRGB band measure on the actual world.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const fixture=fs.readFileSync(path.join(__dirname,'../fixtures/mature.s2w.txt'),'utf8');
const phone=process.argv.includes('phone');
async function measure(page){
  return page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
    const cv=document.querySelector('#map3d'),gl=cv.getContext('webgl2');
    const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    const w=cv.width,h=Math.floor(cv.height/3),pixels=new Uint8Array(w*h*4);
    const linear=Array.from({length:256},(_,i)=>i<11?i/3294.6:((i/255+.055)/1.055)**2.4);
    function band(y){
      gl.readPixels(0,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      let sum=0;
      for(let i=0;i<pixels.length;i+=4)
        sum+=.2126*linear[pixels[i]]+.7152*linear[pixels[i+1]]+.0722*linear[pixels[i+2]];
      return +(sum/(w*h)).toFixed(4);
    }
    resolve({top:band(cv.height-h),bottom:band(0),gpu});
  })));
}
async function check(k){
  return runGame(async page=>{
    await page.evaluate(async text=>{
      Saves.apply(await Saves.open(text),'T93');
      if(document.querySelector('#play').getAttribute('aria-pressed')==='true')document.querySelector('#play').click();
      setView('globe');
      await window.__vis3d.enable();
    },fixture);
    await page.waitForFunction(()=>window.__vis3d.active()&&window.__vis3d.zoomState()?.mode==='globe',null,{timeout:8000});
    await page.waitForTimeout(700);
    const before=await page.evaluate(snapshot);
    assert(await page.evaluate(k=>__vis3d.focusCell(k,{h:.27,now:true}),k));
    await page.waitForFunction(()=>window.__vis3d.info().region?.handoff===1);
    await page.waitForTimeout(550);
    const region=await measure(page);
    verifyGPU(region.gpu);
    const direct=await page.evaluate(()=>__vis3d.info().region.direct);
    assert.equal((await page.evaluate(snapshot)).world,before.world);
    await page.evaluate(()=>document.querySelector('#zin').click());
    await page.waitForFunction(()=>!!window.__vis3d.surfaceInfo());
    await page.waitForTimeout(850);
    const surface=await measure(page);
    const haze=await page.evaluate(()=>__vis3d.surfaceInfo().haze);
    assert(haze.near>30&&Math.abs(haze.far-haze.near-15)<1e-5);
    const local=await page.evaluate(()=>__vis3d.surfaceInfo().sky.direct);
    console.log(k,region.top,region.bottom,surface.top,surface.bottom,haze.colour.toString(16),direct,local);
    assert(Math.abs(direct-local)<.03,'sun intensity across the cut');
    assert(region.top>0&&surface.top>0);
    return {region,surface};
  },{width:phone?400:1400,height:phone?820:850,touch:phone});
}
(async()=>{
  const night=await check(3814),day=await check(5061);
  assert(Math.abs(night.region.top/night.surface.top-1)<=.20,'night top third within 20% of settled');
  assert(day.region.top>night.region.top);
  assert(day.region.top>.08);
  console.log('PASS horizon');
})().catch(e=>{console.error(e);process.exitCode=1;});
