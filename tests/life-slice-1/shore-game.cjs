'use strict';
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const touch=process.argv.includes('touch'),tiny=process.argv.includes('small');
const narrow=touch||tiny;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const brief=()=>({
  step:__planet.step_,time:__sys().system.t,pose:__vis3d.zoomState(),clock:Clock.steps,
  view:__sys().view,patch:!!__sys().patch,active:__shoreCamera.active(),
  pixels:__vis3d.buffer(),scene:__vis3d.info(),
  label:document.querySelector('#sh-title').textContent,
  message:document.querySelector('#sh-status').textContent
});
const frames=async p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
async function test(p){
  const {digest}=await import('./shore-ledger.mjs');
  const click=s=>narrow?p.tap(s):p.click(s);
  const study=()=>p.evaluate(()=>__habitats.snapshot(__planet));
  const capture=async()=>{const s=await study();return {hash:digest(s),clock:s.completed,tick:s.history.tick,
    rng:await p.evaluate(()=>Saves.hash({seed:__planet.rs})),live:await p.evaluate(snapshot)};};
  const usable=()=>p.waitForFunction(()=>__vis3d.surfaceInfo()?.study?.instances>=3&&__shoreCamera.active());
  p.setDefaultTimeout(13000);
  await p.waitForSelector('#find-life',{state:'visible'});
  const first=await capture();
  assert.equal(first.tick,0);
  const original=await study();
  assert.equal(original.history.active.length,0);
  assert.equal(original.history.reserved.length,3);
  // Unwatched reference, with no projection or GL context.
  const steps=[1,3,1,9,17,16,1,1,47,48];
  const base=[],tape=[];
  const G=require('../../life-growth.js');
  const {nursery}=await import('../../life/nursery.mjs');
  const headless=nursery({G,world:original.history.world,region:original.history.region});
  let splits=0;
  for(const n of steps){
    const block=await p.evaluate(n=>{
      const frames=[];
      for(let i=0;i<n;i++){
        const before=__habitats.revision(__planet);
        const half=__test.step()===false;
        if(half){
          if(__habitats.revision(__planet)!==before||!__planet._half)throw Error('early promotion');
          if(__test.step()===false)throw Error('owed half repeated');
        }
        if(__habitats.revision(__planet)!==before+1)throw Error('skipped or repeated study visit');
        frames.push({half,climate:__habitats.snapshot(__planet).history.last});
      }
      return frames;
    },n);
    for(const r of block){splits+=Number(r.half);tape.push(r.climate);headless.step(r.climate);}
    const live=await study();
    assert.equal(digest(live.history),digest(headless.state()),'Node tape mismatch at '+tape.length);
    base.push(await capture());
  }
  assert(splits>0,'no real split crossed');
  await p.reload({waitUntil:'domcontentloaded'});
  await p.waitForSelector('#find-life',{state:'visible'});
  await p.waitForFunction(()=>window.__test&&document.getElementById('play').getAttribute('aria-pressed')==='false');
  assert.equal((await capture()).hash,first.hash);
  await click('#find-life');await usable();await pause(1200);
  const unobstructed=()=>p.evaluate(()=>{
    const panel=document.getElementById('shore-card'),dock=document.querySelector('.ls-dock');
    return panel.closest('#stage.following-life')!==null &&
      (!dock?.offsetHeight||panel.getBoundingClientRect().bottom<=dock.getBoundingClientRect().top);
  });
  assert(await unobstructed(),'family card covers the game dock');
  const preview=await p.evaluate(brief);
  assert.equal(preview.scene.surface.study.instances,3);
  assert.equal(preview.view,'globe');assert.equal(preview.patch,false);
  assert(preview.pixels.w*preview.pixels.h<=(narrow?360000:900000));
  const gpu=await p.evaluate(()=>{
    const gl=document.getElementById('map3d').getContext('webgl2');
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
  });
  verifyGPU(gpu);
  const liveTitle=preview.label;
  await click('#sh-next');await frames(p);
  assert.notEqual((await p.evaluate(brief)).label,liveTitle);
  await click('#sh-prev');await click('#sh-family');
  assert(await unobstructed(),'expanded family covers the game dock');
  assert(await p.locator('#shore-more').isVisible());
  await click('#sh-family');await frames(p);
  const picked=await p.evaluate(()=>{
    const r=document.getElementById('map3d').getBoundingClientRect();
    for(let d=0;d<=16;d++)for(let x=-d;x<=d;x++)for(let y=-d;y<=d;y++){
      if(Math.max(Math.abs(x),Math.abs(y))!==d)continue;
      const a=r.left+r.width*(.5+x/38),b=r.top+r.height*(.5+y/38);
      if(document.elementFromPoint(a,b)?.id==='map3d'&&__shoreCamera.pick(a,b))return [a,b];
    }
    return null;
  });
  assert(picked,'no pickable growth site');
  await click('#sh-family');
  await frames(p);
  if(narrow)await p.touchscreen.tap(...picked);else await p.mouse.click(...picked);
  assert.match((await p.evaluate(brief)).message,/Site \d+/);
  await p.waitForSelector('#sh-inherited',{state:'visible'});
  assert.match(await p.locator('#sh-inherited').innerText(),/family · Founder/);
  await click('#sh-family');
  if(!narrow){
    await p.mouse.move(...picked);await p.mouse.wheel(0,-60);await frames(p);
    assert((await p.evaluate(brief)).pose.dist<preview.pose.dist);
    await p.mouse.down();await p.mouse.move(picked[0]+50,picked[1]+10,{steps:5});await p.mouse.up();
  }
  assert.equal((await capture()).hash,first.hash);
  assert.equal((await capture()).rng,first.rng);
  const played=[],visible=[],after=[];
  for(const [i,n] of steps.entries()){
    if(i===4){await click('#sh-out');await frames(p);assert.equal((await p.evaluate(brief)).active,false);}
    await p.evaluate(n=>__runSteps(n),n);await frames(p);
    const current=await capture(),expect=base[i];
    assert.equal(current.hash,expect.hash,'view impact on study at step '+current.tick);
    assert.equal(current.rng,expect.rng,'planet RNG differs');
    for(const tag of ['visits','step','year','half','clock'])assert.equal(current.live[tag],expect.live[tag],tag);
    played.push(current);
    if(i===4){await click('#find-life');await usable();await frames(p);}
    const shown=await p.evaluate(brief);
    assert.equal(shown.scene.surface.study.tick,current.tick);
    assert(shown.scene.surface.study.draws<=2&&shown.scene.surface.study.tris<=40000);
    assert(!shown.patch&&shown.active);
    const data=await study();
    const ids=[...data.history.active,...data.history.reserved].map(a=>a.id).sort((a,b)=>a-b);
    assert.deepEqual(shown.scene.surface.study.ids.slice().sort((a,b)=>a-b),ids);
    visible.push({ids,draws:shown.scene.calls,triangles:shown.scene.triangles,tick:current.tick,age:shown.label});
    if(i===6){
      assert.equal(data.history.census.returns,3);
      assert.equal(data.history.active.length,0);
      assert.equal(data.history.reserved.length,3);
      await click('#sh-family');await frames(p);
      assert.match(await p.locator('#sh-then').textContent(),/Parent #/);
      const bounds=await p.locator('#shore-card').boundingBox(),vp=p.viewportSize();
      assert(bounds.x>=0&&bounds.x+bounds.width<=vp.width&&bounds.y>=0&&bounds.y+bounds.height<=vp.height);
      await click('#sh-family');
    }
  }
  const final=await capture();assert.equal(final.tick,144);
  for(let i=0;i<6;i++){
    await click('#sh-out');await frames(p);
    const r=await p.evaluate(brief);
    assert.equal(r.scene.surface,null);after.push([r.scene.geometries,r.scene.textures]);
    await click('#find-life');await usable();await frames(p);
  }
  assert.equal((await capture()).hash,final.hash);
  assert.deepEqual(after.at(-1),after[1]);
  // Observe live Clock steps as well as the controlled replay.
  await p.evaluate(()=>document.getElementById('play').click());
  await p.waitForFunction(()=>Clock.steps>=8);
  await p.evaluate(()=>document.getElementById('play').click());await frames(p);
  const running=await capture();
  assert.equal(running.tick-final.tick,running.live.step-final.live.step);
  assert(running.tick>final.tick);
  await click('#sh-out');await frames(p);
  assert.equal(await p.evaluate(()=>__shoreCamera.active()),false);
  return {gpu,splits,tapeHash:digest(tape),layout:tiny?'small':touch?'touch':'desktop',first,preview,picked,
    direct:base,watched:played,visible,after,running};
}
runGame(test,{width:tiny?320:touch?400:1400,height:tiny?640:touch?820:850,touch:narrow})
  .then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error(e.stack||e);process.exitCode=1;});
