'use strict';
// Standalone developer diagnostics. No live game, saves or external network requests.
const {chromium}=require('playwright');
const {browserConfig,verifyGPU,offline,identity}=require('./browser.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
const files=[
  "tests/life-slice-1/field.html",
  "tests/life-slice-1/field.mjs",
  "tests/life-slice-1/habitat.mjs",
  "tests/life-slice-1/fixture.mjs",
  "tests/life-slice-1/field-ui.mjs",
  "tests/life-slice-1/field-driver.mjs",
  "tests/life-slice-1/field-worker.mjs",
  "tests/life-slice-1/field-probe.mjs",
  "tests/life-slice-1/probe-worker.mjs",
  "tests/life-slice-1/meter.mjs",
  "life-growth.js",
  "life/body.mjs",
  "life/shape.mjs",
  "life/skin.mjs","life/pack.mjs","life/coat.mjs","life/stream.mjs","life/skin-worker.mjs",
  "life/origins.mjs","life/programs.mjs","tests/life-slice-1/descent.mjs","tests/life-slice-1/school.mjs",
  "life/crowd.mjs",
  "vis3d-models.js",
  "vendor/three/three.module.min.js"
];
const [mode='smoke',amount='40',duration='120',routes='2',profile,speed='1']=process.argv.slice(2);
const url='http://localhost/'+files[0];
const capture=process.env.T36_CAPTURE;
const failIfErrors=errors=>assert.deepEqual(errors,[]);
async function visual(browser,width,height,smoke){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===1400?1:2,reducedMotion:'reduce'});
  const errors=await offline(page,files);
  await page.goto(url+(mode==='inline'?'?inline':''));
  await page.waitForFunction(()=>document.querySelector('#message').hidden||document.querySelector('#message').innerText.includes('Could not'),null,{timeout:12000});
  failIfErrors(errors);
  const canvas=page.locator('#view'),age=page.locator('#age');
  const settle=()=>page.evaluate(()=>new Promise(resolve=>{
    let n=13;function frame(){if(--n)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);
  }));
  async function snap(label){
    await settle();
    if(capture)await page.screenshot({path:path.join(capture,'field-'+width+'-'+label+'.png')});
    failIfErrors(errors);
  }
  await page.waitForFunction(()=>document.querySelector('#view').dataset.complete==='true',null,{timeout:8000});
  await snap('subject');
  const state=await page.evaluate(()=>{
    const canvas=document.querySelector('#view'),data=canvas.dataset;
    return {width:innerWidth,height:innerHeight,pixels:+data.pixels,gpu:data.gpu,backend:data.backend,
      contextMs:+data.contextMs,first:JSON.parse(data.first),
      overflow:document.documentElement.scrollWidth-innerWidth,
      clipped:[...document.querySelectorAll('button,input')].filter(b=>{
        if(!b.offsetWidth)return false;
        const r=b.getBoundingClientRect();
        return r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1;
      }).map(b=>b.id)};
  });
  verifyGPU(state.gpu);
  if(smoke){
    assert(state.pixels<=(width===1400?900000:360000));
    assert(!state.overflow&&!state.clipped.length,JSON.stringify(state));
    assert.match(await page.innerText('#counts'),/23 sites .*539/);
    await canvas.press('Enter');await snap('site');
    assert((await page.locator('#inspect').isVisible())&&await page.locator('#marker').isVisible());
    await page.keyboard.press('Escape');
    assert(!await page.locator('#inspect').isVisible());
    await page.click('#cut');await settle();assert(!/539/.test(await page.innerText('#counts')));
    await page.click('#cut');await settle();assert(/539/.test(await page.innerText('#counts')));
    await age.press('Home');await settle();assert.match(await page.innerText('#counts'),/^1 site /);
    await age.press('End');await page.click('#play');
    await page.waitForFunction(()=>+document.querySelector('#age').value>=2&&+document.querySelector('#age').value<32);
    await page.click('#play');await age.press('End');
    await canvas.press('ArrowRight');await page.click('#reset');await settle();
    await page.mouse.click(width/2,height/2);
    await settle();
    assert(await page.locator('#inspect').isVisible(),'central site pick');
    await page.keyboard.press('Escape');
  }
  await page.click('#wide');await snap('wide');
  if(smoke){
    assert.equal(await page.getAttribute('#wide','aria-pressed'),'true');
    // Hit the first near resident through the actual rendered camera,
    // then ensure scrubbing this individual keeps its identity.
    const half=Math.max(154,127*height/width);
    const k=height/(2*half);
    await page.mouse.click(width/2+56*Math.sin(.2-.12)*k,
      height*.425+(56*Math.cos(.2-.12)*Math.sin(1.14)-5*Math.cos(1.14))*k);
    await page.waitForFunction(()=>document.querySelector('#name').textContent==='Specimen 02',null,{timeout:3000});
    await settle();
    await age.press('Home');await settle();
    assert.match(await page.innerText('#counts'),/^1 site /);
    assert.equal(await page.innerText('#name'),'Specimen 02');
    await age.press('End');await settle();
    await page.click('#single');await settle();
    assert.equal(await page.getAttribute('#single','aria-pressed'),'true');
  }
  failIfErrors(errors);await page.close();
  return state;
}
(async()=>{
  const {options,descriptor}=browserConfig();
  const browser=await chromium.launch(options);
  let fixture;
  const result={...identity(),...descriptor,version:browser.version(),start:new Date().toISOString(),mode};
  try{
    if(['smoke','visual','inline'].includes(mode)){
      result.views=[];
      for(const [width,height] of [[1400,850],[400,850],[850,400],[360,740]]){
        result.views.push(await visual(browser,width,height,mode!=='visual'));
      }
    }else{
      assert(['measure','worker','cycles','leak'].includes(mode),'unknown probe');
      const count=Number(amount),phone=count===16,seconds=Number(duration),passes=Number(routes);
      assert([1,16,40,50,75].includes(count)&&seconds>0&&Number.isInteger(passes)&&passes>0);
      const page=await browser.newPage({viewport:{width:phone?400:1400,height:850},deviceScaleFactor:phone?2:1});
      let route=url;
      if(profile){
        fixture=await require('./local-fixture.cjs').fixture(files);
        route=fixture.origin+'/'+files[0];
        result.errors=fixture.missing;
        page.on('pageerror',e=>result.errors.push(e.message));
        page.on('console',m=>{if(m.type()==='error')result.errors.push(m.text());});
        await page.route('**/*',r=>r.request().url().startsWith(fixture.origin+'/')?r.continue():r.abort());
      }else result.errors=await offline(page,files);
      await page.goto(route+'?probe');
      await page.waitForFunction(()=>typeof globalThis.probe==='function',null,{timeout:12000});
      const data=await page.evaluate(args=>globalThis.probe(args),{
        count,seconds,phone,passes,cycles:['cycles','leak'].includes(mode),leak:mode==='leak',worker:mode==='worker',
        compile:process.env.T36_COMPILE!=='0',profile,speed:Number(speed)
      });
      Object.assign(result,data);
      verifyGPU(result.gpu);failIfErrors(result.errors);
    }
  }catch(e){
    result.failed=e.stack;process.exitCode=1;
  }finally{
    console.log(JSON.stringify(result,null,2));
    fixture?.close();await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
