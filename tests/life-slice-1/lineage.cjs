'use strict';
// Real mouse/touch release in the ordinary ground view, with no follow request.
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const phone=process.argv.includes('phone');
runGame(async page=>{
  await page.waitForFunction(()=>window.__vis3d?.active()&&window.__habitats);
  await page.evaluate(()=>{
    const p=window.__planet,k=window.__habitats.location(p);
    eval('probeAt = { i: '+(k%p.W)+', j: '+Math.floor(k/p.W)+' }');
    eval('diveExact = true');eval("setView('close')");
  });
  await page.waitForFunction(()=>window.__vis3d.surfaceInfo()?.study?.instances>0);
  await page.waitForTimeout(1300);
  const before=await page.evaluate(snapshot);
  const gpu=await page.evaluate(()=>{
    const gl=document.querySelector('#map3d').getContext('webgl2');
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
  });
  verifyGPU(gpu);
  const box=await page.locator('#map3d').boundingBox();
  // Force a null shoreline handle for one real release, then restore the
  // real layer. The ordinary picker still returns null on this surface.
  await page.evaluate(()=>{
    window.savedBridge=__shoreCamera;
    window.__shoreCamera={...__shoreCamera,pick:()=>false};
    window.ordinaryPicks=0;
  });
  const x0=box.x+box.width/2,y0=box.y+box.height/2;
  if(phone)await page.touchscreen.tap(x0,y0);else await page.mouse.click(x0,y0);
  assert.equal(await page.evaluate(()=>{window.__shoreCamera=window.savedBridge;return window.ordinaryPicks;}),1);
  const opened=page.locator('#sh-inherited');
  for(let n=0;n<120&&!await opened.isVisible();n++){
    const x=box.x+box.width/2+Math.cos(2.4*n)*Math.sqrt(n)*box.height*.016;
    const y=box.y+box.height/2+Math.sin(2.4*n)*Math.sqrt(n)*box.height*.016;
    if(!await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='map3d',[x,y]))continue;
    if(phone)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
  }
  assert(await opened.isVisible(),'tap a resident on the ground');
  const label=await opened.innerText();
  assert.match(label,/family · Founder/);
  assert.match(await page.locator('#sh-gen').innerText(),/Generation 0/i);
  assert.match(await page.locator('#sh-status').innerText(),/Site \d+/);
  assert(!await page.evaluate(()=>__shoreCamera.active()));
  if(phone)await page.tap('#sh-out');else await page.click('#sh-out');
  assert(!await opened.isVisible());
  const after=await page.evaluate(snapshot);
  for(const key of ['view','world','rng','step','clock'])assert.equal(after[key],before[key],key);
  console.log(gpu,label);return {label};
},{width:phone?400:1400,height:phone?820:850,touch:phone,setup:async page=>{
  await page.route('**/vis3d.js',async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('pick(clientX, clientY) {','pick(clientX, clientY) { window.ordinaryPicks++;');
    await route.fulfill({response,body});
  });
}})
.then(()=>console.log('PASS lineage')).catch(e=>{console.error(e);process.exitCode=1;});
