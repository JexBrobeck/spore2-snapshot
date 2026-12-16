// Verify the exported file under a clean browser profile, without a server.
'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const file=path.resolve(process.argv[2]);
const folder=process.env.T36_CAPTURE;
if(folder)fs.mkdirSync(folder,{recursive:true});
const opts=process.env.T36_BROWSER==='chrome'?{channel:'chrome'}:{executablePath:chromium.executablePath()};
const log={sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex'),trials:[]};
const wait=async(page,n=5)=>page.evaluate(k=>new Promise(resolve=>{
  function frame(){if(--k)requestAnimationFrame(frame);else resolve();}
  requestAnimationFrame(frame);
}),n);
async function test(browser,inline){
  const context=await browser.newContext({viewport:{width:1400,height:850},deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await context.newPage();
  const run={inline,errors:[],network:[]};
  log.trials.push(run);
  page.on('console',m=>{if(m.type()==='error')run.errors.push(m.text());});
  page.on('pageerror',e=>run.errors.push(e.message));
  await page.route(/^https?:\/\//,r=>{run.network.push(new URL(r.request().url()).origin);return r.abort();});
  await page.addInitScript(()=>{
    globalThis.events=[];
    document.addEventListener('visibilitychange',()=>globalThis.events.push(document.visibilityState));
    document.addEventListener('freeze',()=>globalThis.events.push('freeze'));
    document.addEventListener('resume',()=>globalThis.events.push('resume'));
    globalThis.long=[];
    if(PerformanceObserver.supportedEntryTypes.includes('longtask')){
      new PerformanceObserver(list=>{for(const e of list.getEntries())globalThis.long.push(e.duration);}).observe({type:'longtask',buffered:true});
    }
  });
  await page.goto(pathToFileURL(file).href+(inline?'?inline':''));
  const canvas=page.locator('#view');
  await page.waitForFunction(()=>document.querySelector('#view').dataset.complete==='true'||document.querySelector('#message').innerText.startsWith('Could not'),null,{timeout:12000});
  await wait(page);assert.deepEqual(run.errors,[]);
  const mode=inline?'canvas':'worker';
  run.backend=await canvas.getAttribute('data-backend');
  run.adapter=await canvas.getAttribute('data-gpu');
  run.first=JSON.parse(await canvas.getAttribute('data-first'));
  run.longTasksAtStartup=await page.evaluate(()=>globalThis.long);
  assert.equal(run.backend,mode);
  const shot=async id=>{
    await wait(page);
    return page.screenshot(folder?{path:path.join(folder,mode+'-'+id+'.png')}:{});
  };
  const initial=await shot('subject');
  assert.match(await page.innerText('#counts'),/^23 sites .*539/);
  await page.mouse.click(700,425);await wait(page);
  assert(await page.isVisible('#inspect'));
  run.site=await page.innerText('#site');
  const mass=parseInt(await page.innerText('#mass'),10);
  const sum=await page.locator('.row b').evaluateAll(list=>list.reduce((s,v)=>s+Number(v.innerText),0));
  assert.equal(mass,sum);run.mass=sum;
  await shot('site');
  await page.keyboard.press('Escape');
  await page.mouse.move(560,438);await page.mouse.down();await page.mouse.move(721,418,{steps:8});await page.mouse.up();
  const rotated=await shot('orbit');
  assert(!initial.equals(rotated));
  await page.click('#reset');
  await wait(page);
  for(let i=0;i<20;i++){
    await page.click('#cut');await wait(page,3);
    assert(!/539/.test(await page.innerText('#counts')));
    await page.click('#cut');await wait(page,3);
    assert.match(await page.innerText('#counts'),/539/);
  }
  run.reversibleCycles=20;
  await page.click('#wide');await shot('group');
  await page.mouse.click(712,494);
  await page.waitForFunction(()=>document.querySelector('#name').textContent==='Specimen 02',null,{timeout:3500});
  await wait(page,18);
  await page.locator('#age').press('Home');await wait(page);
  assert.match(await page.innerText('#counts'),/^1 site /);
  await page.locator('#age').press('End');await wait(page);
  run.neighbor=await page.innerText('#counts');
  await shot('neighbor');
  const side=await page.context().newPage();
  await side.bringToFront();await wait(side);
  await page.bringToFront();await wait(page);
  await side.close();
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Page.setWebLifecycleState',{state:'frozen'});
  await cdp.send('Page.setWebLifecycleState',{state:'active'});
  await cdp.detach();await page.bringToFront();
  await wait(page,10);
  run.lifecycle=await page.evaluate(()=>globalThis.events);
  run.dimensions=[];
  for(const [width,height] of [[400,850],[850,400],[1400,850]]){
    await page.setViewportSize({width,height});await wait(page,22);
    assert.equal(await page.innerText('#name'),'Specimen 02');
    assert.equal(await page.innerText('#counts'),run.neighbor);
    assert(await page.isHidden('#message'));
    const pixels=Number(await canvas.getAttribute('data-pixels'));
    assert(pixels<=(width===1400?900000:360000));
    run.dimensions.push({width,height,pixels});
  }
  await page.click('#play');
  await page.waitForFunction(()=>document.querySelector('#play').title==='Replay growth'&&document.querySelector('#age').value==='32',null,{timeout:16000});
  assert.equal(await page.innerText('#counts'),run.neighbor);
  run.growthReplay=true;

  // Pick a real outer resident, beyond the compact view's 16 slots.
  // Position the ray above the sand at the mature body's root.
  await page.click('#wide');await wait(page,12);
  const theta=Math.PI+.05-.12,k=850/(2*154);
  await page.mouse.click(700+92*Math.sin(theta)*k,
    850*.425+(92*Math.cos(theta)*Math.sin(1.14)-3*Math.cos(1.14))*k);
  const name=()=>page.innerText('#name');
  await wait(page,25);
  assert.equal(await name(),'Specimen 25');
  const age=page.locator('#age');
  await age.press('ArrowLeft');await page.click('#cut');await wait(page,16);
  await canvas.press('Enter');await wait(page,8);
  async function selected(){
    return {name:await name(),age:await age.inputValue(),counts:await page.innerText('#counts'),
      removed:await page.getAttribute('#cut','aria-pressed'),site:await page.innerText('#site'),
      mass:await page.innerText('#mass'),tissues:await page.innerText('#tissues')};
  }
  const pinned=await selected();
  assert.equal(pinned.age,'31');assert.equal(pinned.removed,'true');
  for(const [width,height] of [[400,850],[850,400],[1400,850]]){
    await page.setViewportSize({width,height});await wait(page,26);
    assert.equal(await canvas.getAttribute('data-complete'),'true');
    assert(await page.isVisible('#inspect')&&await page.isVisible('#marker'));
    assert.deepEqual(await selected(),pinned);
    assert(await page.isHidden('#message'));
  }
  run.pinned=pinned;
  await shot('pinned');
  assert.deepEqual(run.network,[]);assert.deepEqual(run.errors,[]);
  await context.close();
}
(async()=>{
  const browser=await chromium.launch(opts);
  try{
    log.version=browser.version();
    for(const inline of [false,true]){
      let timeout;
      try{
        await Promise.race([test(browser,inline),new Promise((_,reject)=>{
          timeout=setTimeout(()=>reject(Error('preview check timed out')),65000);
        })]);
      }finally{clearTimeout(timeout);}
    }
  }catch(e){log.failure=e.message;process.exitCode=1;}
  finally{console.log(JSON.stringify(log,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
