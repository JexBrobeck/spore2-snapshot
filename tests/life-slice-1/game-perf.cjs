'use strict';
// node tests/life-slice-1/game-perf.cjs [guide|map|scrub] [seconds per pass] [1|4|16|64] [passes]
const {runGame}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const assert=require('node:assert/strict');
const [mode='guide',time='12',multiplier='1',rounds='1']=process.argv.slice(2);
const options={mode,seconds:Number(time),speed:Number(multiplier),passes:Number(rounds)};
assert(['guide','map','scrub'].includes(mode));
assert([1,4,16,64].includes(options.speed));
assert(options.seconds>=2&&options.seconds<=240&&[1,2,3].includes(options.passes));
const extra=['meter','game-meter'].map(n=>'tests/life-slice-1/'+n+'.mjs');
runGame(async page=>{
  const result=await page.evaluate(async opts=>{
    const {run}=await import('./tests/life-slice-1/game-meter.mjs');
    return run(opts);
  },options);
  if(result.gpu)verifyGPU(result.gpu);
  for(const r of result.route){
    assert(r.completed>0&&r.frames>0&&r.sim.n>0,'no simulation work');
    assert.equal(r.speed,options.speed);
    if(mode==='map')continue;
    if(mode==='scrub'){
      assert(r.scrub.events>=4*(r.frames-4),'held input missing');
      assert(r.scrub.requests<=r.frames+1,'more than one build requested per animation frame');
      assert(r.scrub.distinct>=Math.min(18,Math.floor(r.frames/6)),'no intermediate scrub result');
    }
    assert(r.draws>=r.frames*.98&&r.combinedUI.n>=r.frames*.98,'incomplete frame accounting');
    assert(r.pixels<=900000&&r.calls<=120&&r.triangles<=240000,'scene cap');
  }
  if(mode!=='map'){
    assert.equal(result.teardown.buffers.bytes,0);
    assert.equal(result.teardown.memory.geometries+result.teardown.memory.textures,0);
  }
  return result;
},{extra}).then(result=>console.log(JSON.stringify(result,null,2))).catch(err=>{console.error(err);process.exitCode=1;});
