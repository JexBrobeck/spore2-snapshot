const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {loadFixture,pause,findTile}=require(path.join(process.env.ISOLATION_TOOLS,'lib/page'));
module.exports=async (page,log)=>{
  const { waitForBootstrap }=require(process.env.ISOLATION_BOOTSTRAP);
  await waitForBootstrap(page);
  await page.evaluate(pause);
  const text=fs.readFileSync('tests/fixtures/settled.s2w.txt','utf8');
  const loaded=await page.evaluate(loadFixture,{text});
  assert.equal(loaded.ok,true,JSON.stringify(loaded));
  const tile=await page.evaluate(findTile);
  assert.equal(tile.ok,true);
  await page.evaluate(async ({i,j})=>{
    const {create}=await import('/vis3d.js');
    const {BufferGeometry}=await import('/vendor/three/three.module.min.js');
    const canvas=document.createElement('canvas');
    document.body.append(canvas);
    const stage={losses:0,disposed:[]};
    const original=BufferGeometry.prototype.dispose;
    BufferGeometry.prototype.dispose=function(){
      stage.disposed.push(this.id);
      return Reflect.apply(original,this,[]);
    };
    stage.api=create(canvas,{dpr:2,onLost:()=>stage.losses++});
    stage.canvas=canvas;
    stage.snapshot=()=>({planet:__planet,system,focus:j*__planet.W+i,tier:'low',biomes:BIOMES,patch:{agents:[]}});
    stage.cleanup=()=>{stage.api.dispose();BufferGeometry.prototype.dispose=original;canvas.remove();};
    stage.api.setMode('surface');
    stage.oldPlanet=__planet;
    stage.api.frame(stage.snapshot(),0.016);
    stage.api.frame(stage.snapshot(),0.016);
    window.__pendingTest=stage;
  },tile);
  try{
    const read=()=>page.evaluate(()=>{
      const t=__pendingTest;
      return {disposed:t.disposed.length, surface:!!t.api.surfaceInfo(), state:t.api.info().preparation, shader:t.api.info().shaderReadiness, losses:t.losses};
    });
    const first=await read();
    assert.equal(first.surface,false);
    assert.equal(first.state.frames,2);
    assert.ok(["pending","ready"].includes(first.shader.state));
    assert.equal((await page.evaluate(loadFixture,{text})).ok,true);
    await page.evaluate(pause);
    const replacement=await page.evaluate(()=>{
      const t=__pendingTest;
      t.api.frame(t.snapshot(),0.016);
      return __planet!==t.oldPlanet;
    });
    assert.equal(replacement,true);
    const pending=await read();
    assert.equal(pending.surface,false);
    assert.equal(pending.state.frames,3);
    assert.equal(pending.shader.state,"cancelled");
    assert.ok(pending.disposed>=first.disposed+2);
    await page.waitForFunction(()=>{
      const t=__pendingTest;
      t.api.frame(t.snapshot(),0.016);
      return t.api.surfaceInfo();
    },null,{timeout:5000});
    assert.equal((await read()).shader.state,'ready');
    log('PASS live save replacement restarts pending entry, disposes old geometry and submits the replacement');
    const cycles=await page.evaluate(()=>{
      const t=__pendingTest;
      t.api.surfaceExit(false);
      const cycles=[];
      for(let i=0;i<8;i++){
        t.api.setMode('surface');
        t.api.frame(t.snapshot(),0.016);
        t.api.frame(t.snapshot(),0.016);
        const pending=t.api.info().preparation?.pending===true;
        const start=t.disposed.length;
        t.api.surfaceExit();
        cycles.push({pending,disposed:t.disposed.slice(start),exit:t.api.info().preparation===null,shader:t.api.info().shaderReadiness});
      }
      return cycles;
    });
    assert.ok(cycles.every(row=>row.pending&&row.exit&&row.disposed.length>=2&&row.shader.state==="cancelled"));
    assert.equal(new Set(cycles.flatMap(row=>row.disposed)).size,cycles.flatMap(row=>row.disposed).length);
    log('PASS eight rapid shader-pending entries release unique scene geometries');
    const beforeLoss=await page.evaluate(()=>{
      const t=__pendingTest;
      t.api.setMode('surface');
      t.api.frame(t.snapshot(),0.016);
      t.api.frame(t.snapshot(),0.016);
      const ext=t.canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
      if(!ext)throw Error('WEBGL_lose_context unavailable');
      const before={disposed:t.disposed.length, state:t.api.info().preparation,shader:t.api.info().shaderReadiness};
      ext.loseContext();
      return before;
    });
    assert.equal(beforeLoss.state.pending,true);
    await page.waitForFunction(()=>__pendingTest.losses===1);
    const afterLoss=await read();
    assert.equal(afterLoss.surface,false);
    assert.equal(afterLoss.state,null);
    assert.equal(afterLoss.shader.state,'cancelled');
    assert.equal(afterLoss.shader.reason,'context-lost');
    assert.ok(afterLoss.disposed>=beforeLoss.disposed+2);
    log('PASS actual WebGL context loss clears pending scene and releases partial geometry');
    const disposed=await page.evaluate(async()=>{
      const {create}=await import('/vis3d.js');
      const canvas=document.createElement('canvas');
      const renderer=create(canvas,{dpr:2});
      const sn=__pendingTest.snapshot();
      renderer.setMode('surface');
      renderer.frame(sn,0.016);
      renderer.frame(sn,0.016);
      const before=renderer.info().shaderReadiness;
      renderer.dispose();
      renderer.dispose();
      renderer.frame(sn,0.016);
      return {before,after:renderer.info().shaderReadiness,surface:renderer.surfaceInfo()};
    });
    assert.ok(['pending','ready'].includes(disposed.before.state));
    assert.equal(disposed.after.state,'cancelled');
    assert.equal(disposed.after.reason,'renderer-disposed');
    assert.equal(disposed.surface,null);
    log('PASS disposing a renderer cancels unsubmitted shader work, including a repeated disposal call');
    log(JSON.stringify({first,pending,cycles,beforeLoss,afterLoss,disposed}));
    return {passed:4,failed:0};
  } finally {
    await page.evaluate(()=>__pendingTest.cleanup());
  }
};
