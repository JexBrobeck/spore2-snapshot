'use strict';
// Offline smoke test only. Software WebGL timings are not hardware results.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path');
function checkRelease(baseline,samples){
  assert.equal(samples.length,20);
  assert(samples.slice(-5).every(n=>n<=baseline*1.05),'unreleased geometries');
}
const files=['tests/life-slice-1/study.html','tests/life-slice-1/fixture.mjs','tests/life-slice-1/meter.mjs','life/body.mjs','life/shape.mjs','life/crowd.mjs','life-growth.js','vendor/three/three.module.min.js'];
(async()=>{
  const {browserConfig,verifyGPU,identity}=require('./browser.cjs');
  const edge=process.argv[2]==='--edge-profile',profile=edge||process.argv[2]==='--profile';
  const {options,descriptor}=profile?browserConfig(edge?'edge':undefined):{};
  const browser=await chromium.launch(profile?options:{args:['--enable-unsafe-swiftshader']});
  try{
    for(const [width,height] of [[1400,850],[400,800],[800,400]]){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===1400?1:2});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',route=>{
        const file=new URL(route.request().url()).pathname.slice(1);
        return files.includes(file)?route.fulfill({path:path.resolve(__dirname,'../..',file),
          contentType:file.endsWith('.html')?'text/html':'text/javascript'}):route.abort();
      });
      await page.goto('http://localhost/'+files[0]+(profile?'?profile':''));
      if(profile){
        const crowd=process.argv[3]==='--crowd';
        const context={...identity(),...descriptor,version:browser.version(),start:new Date().toISOString()};
        const result=await page.evaluate(([crowd,seconds])=>window.profile(seconds,crowd),
          [crowd,process.argv[4]==='--diagnostic'?3:120]);
        assert.deepEqual(errors,[]);
        console.log(JSON.stringify({...context,...result},null,2));
        verifyGPU(result.gpu);
        assert.equal(result.teardown.resident,3);
        assert.equal(result.buffers.bytes-result.teardown.bytes,result.geometryBytes-204264);
        assert(result.pixels<=900000);
        if(crowd){
          assert.equal(result.minCalls,42);
          assert.equal(result.maxCalls,42);
          assert.equal(result.triangles,30684);
          assert.equal(result.geometryBytes,263016);
          assert.deepEqual(result.stages.map(x=>x.bodies),[8,40]);
          assert.deepEqual(result.stages.map(x=>x.resident),[4,5]);
          assert.equal(await page.locator('canvas').getAttribute('data-resident'),'3');
        }
        break;
      }
      assert.deepEqual(errors,[]);
      const canvas=page.locator('canvas'),age=page.locator('#age'),counts=page.locator('#counts');
      await page.waitForFunction(()=>document.querySelector('canvas').dataset.calls>0,null,{timeout:5000});
      const stats=await canvas.evaluate(c=>({pixels:c.width*c.height,calls:+c.dataset.calls,triangles:+c.dataset.triangles}));
      assert(stats.pixels<=(width===1400?900000:360000));
      assert(stats.calls===3 && stats.triangles<=90000 && stats.triangles>7776);
      assert.match(await counts.innerText(),/^23 zones/);
      if(process.argv[2])await page.screenshot({path:path.join(process.argv[2],'study-'+width+'.png')});
      const full=await canvas.screenshot();
      await page.locator('#cut').click();
      assert(+await canvas.getAttribute('data-triangles')<stats.triangles);
      assert(!full.equals(await canvas.screenshot()));
      await page.locator('#cut').click();
      assert(full.equals(await canvas.screenshot()));
      await canvas.press('ArrowRight');
      assert(!full.equals(await canvas.screenshot()));
      await age.press('Home');assert.match(await counts.innerText(),/^1 zone /);
      await age.press('End');assert.match(await counts.innerText(),/^23 zones/);
      const resident=async()=>+await canvas.getAttribute('data-resident');
      const baseline=await resident(),samples=[];
      for(let i=0;i<20;i++){
        await age.press('Home');await age.press('End');
        samples.push(await resident());
      }
      checkRelease(baseline,samples);
      if(width===1400){
        // Remove disposal in a throwaway served copy. Require real renderer counts to catch it.
        await page.route('**/study.html',async route=>{
          const source=require('node:fs').readFileSync(path.resolve(__dirname,'study.html'),'utf8');
          await route.fulfill({contentType:'text/html',body:source.replace('animal.geometry.dispose();','')});
        });
        await page.reload();
        await page.waitForFunction(()=>document.querySelector('canvas').dataset.calls>0);
        const leaked=[];
        for(let i=0;i<20;i++){
          await age.press('Home');await age.press('End');
          leaked.push(await resident());
        }
        assert.throws(()=>checkRelease(baseline,leaked),/unreleased geometries/);
        console.log('Rejected deliberate leak',leaked.at(-1));
      }
      stats.residentAfter20=samples.at(-1);
      assert.deepEqual(errors,[]);
      console.log('PASS',width,height,stats);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
