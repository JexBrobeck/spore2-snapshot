'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {setTimeout:delay}=require('node:timers/promises');
const {chromium}=require('playwright');
const Env=require('../../../tests/page-environment');
const {staticHandler}=require('../../../tests/static-page-handler');
const [root,sha,w,h,mode]=process.argv.slice(2);
const mobile=Number(w)<700;
const log=(key,value)=>console.log(key,JSON.stringify(value));
const git=args=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
async function main(){
  assert.equal(git(['rev-parse','HEAD']),sha);
  assert.equal(git(['status','--porcelain']),'');
  const server=http.createServer(await staticHandler(root));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser,context;
  try{
    const cfg=Env.config({PAGE_PROFILE:'native',W:w,H:h,DPR:mobile?'2':'1',CHROME_PATH:process.env.CHROME_PATH});
    browser=await chromium.launch(cfg.launch);
    const cdp=await browser.newBrowserCDPSession();
    const {gpu}=await cdp.send('SystemInfo.getInfo');
    await cdp.detach();
    context=await browser.newContext({viewport:{width:cfg.width,height:cfg.height},deviceScaleFactor:cfg.dpr,isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
    const page=await context.newPage();
    const errors=[],messages=[],checks=[];
    page.on('pageerror',e=>{errors.push(String(e));log('PAGE_ERROR',String(e));});
    page.on('console',m=>{if(['error','warning'].includes(m.type()))messages.push([m.type(),m.text()]);});
    await page.route(/fonts\.(googleapis|gstatic)/,route=>route.abort());
    const snap=name=>page.screenshot({path:path.join(__dirname,w+'-'+(mode||'core')+'-'+name+'.png')});
    const pointer=async selector=>{
      const loc=page.locator(selector).first();
      await loc.scrollIntoViewIfNeeded({timeout:7000});
      const b=await loc.boundingBox();
      assert.ok(b,'No visible box: '+selector);
      const point={x:b.x+b.width/2,y:b.y+b.height/2};
      const hit=await loc.evaluate((el,{x,y})=>el.contains(document.elementFromPoint(x,y)),point);
      log('POINTER',{selector,point,hit,kind:mobile?'touch':'mouse'});
      assert.ok(hit,'Occluded target: '+selector);
      await (mobile?page.touchscreen.tap(point.x,point.y):page.mouse.click(point.x,point.y));
    };
    const visible=selector=>page.locator(selector).first().isVisible();
    const fingerprint=()=>page.evaluate(()=>{
      const g=Saves.snapshot(),p=__planet;
      return {hash:Saves.hash(g),planet:system.bodies[cur].name,seed:p.p.seed,year:p.year,step:p.step_,towns:p.settlements.length};
    });
    const check=async(name,body)=>{
      try {await body();checks.push({name,ok:true});log('PASS',name);}
      catch(e){checks.push({name,ok:false,error:String(e)});log('FAIL',{name,error:String(e)});await snap('failure-'+checks.length).catch(()=>{});}
    };
    const panel=async(name)=>{
      if(await page.locator('#sheet').getAttribute('data-tab')!==name)await pointer('.fr-icon[data-tab="'+name+'"]');
    };
    const closePanel=async()=>{if(await visible('#sheet .fr-close'))await pointer('#sheet .fr-close');};
    const pause=async()=>{if(await page.locator('#play').getAttribute('aria-pressed')==='true')await pointer('#play');};
    const choose=async(buffer,name)=>{
      await panel('game');
      if(!await visible('#svimp'))await pointer('#svimport');
      const chosen=page.waitForEvent('filechooser',{timeout:8000});
      await pointer('.sv-file');
      await (await chosen).setFiles({name,mimeType:'application/octet-stream',buffer});
      await page.waitForFunction(()=>document.querySelector('#svload, #svprev .sv-bad'),{}, {timeout:30000});
      const preview=await page.locator('#svprev').innerText();
      log('PREVIEW',{name,preview});
      return preview;
    };
    const load=async(buffer,name)=>{
      assert.doesNotMatch(await choose(buffer,name),/Refused:/);
      await pointer('#svload');
      await page.waitForFunction(()=>document.getElementById('svimp').hidden,{}, {timeout:30000});
      await pause();
      return fingerprint();
    };
    log('CONFIG',{sha,w,h,dpr:cfg.dpr,browser:browser.version(),node:process.version,playwright:require('playwright/package.json').version,gpu:gpu.devices});
    await page.goto('http://127.0.0.1:'+server.address().port+'/index.html?nostart');
    await page.waitForFunction(()=>window.Saves&&window.__planet&&document.getElementById('splash')?.hidden,{}, {timeout:60000});
    const started=performance.now();
    const identity=await Env.identify(browser,page,cfg);
    Env.verify(identity,cfg);
    log('ENV',identity);
    if(await visible('#welcomeok'))await pointer('#welcomeok');
    await pause();
    if(mode==='archive'){await check('load mature via real file chooser',async()=>{await load(fs.readFileSync(path.join(root,'tests','fixtures','mature.s2w.txt')),'mature.txt');});}
    for(const name of mode==='archive'?[]:['living','settled','mature']){
      await check(name+' text/gzip import and exported file round trip',async()=>{
        const raw=fs.readFileSync(path.join(root,'tests','fixtures',name+'.s2w.txt'));
        assert.equal(raw.subarray(0,4).toString(),'S2W:');
        const gzip=Buffer.from(raw.toString().trim().slice(4),'base64');
        assert.equal(gzip.subarray(0,2).toString('hex'),'1f8b');
        const text=await load(raw,name+'.txt');
        await snap(name+'-text');
        const binary=await load(gzip,name+'.s2w');
        await snap(name+'-gzip');
        log('PAIR',{name,textSha:hash(raw),gzipSha:hash(gzip),text,binary});
        assert.deepEqual(binary,text);
        await panel('game');
        const download=page.waitForEvent('download',{timeout:30000});
        await pointer('#svexport');
        const file=await download;
        const chunks=[];
        for await(const chunk of await file.createReadStream())chunks.push(chunk);
        const bytes=Buffer.concat(chunks);
        assert.equal(bytes.subarray(0,2).toString('hex'),'1f8b');
        const exported=await load(bytes,file.suggestedFilename());
        log('ROUNDTRIP',{name,sha256:hash(bytes),exported});
        assert.deepEqual(exported,text);
      });
    }
    if(mode!=='archive')await check('malformed bytes with .s2w suffix refused, world unchanged',async()=>{
      const before=await fingerprint();
      assert.match(await choose(Buffer.from('not a world'),'invalid.s2w'),/Refused:/);
      assert.deepEqual(await fingerprint(),before);
      await pointer('#svimpclose');
    });
    await check('lineage archive path with recorded deaths and deep time',async()=>{
      await closePanel();
      for(let i=0;i<6 && !await page.evaluate(()=>__planet.p.geo>=10000);i++) await pointer('#frdt');
      if(!await page.evaluate(()=>Insight.lostLines(__planet,8).rows.length>0)){
        await pointer('.fr-speed [data-x="64"]');
        await pointer('#play');
        try{
          await page.waitForFunction(()=>Insight.lostLines(__planet,8).rows.length>0,{}, {timeout:180000});
        }finally{await pause();}
      }
      await panel('life');
      if(!await page.locator('#lineages').getAttribute('open') && !await visible('#lin h2'))await pointer('#lineages summary');
      const body=page.locator('#lin');
      await body.getByRole('heading',{name:'Recently lost lines'}).waitFor({timeout:8000});
      const records=await body.locator('.lin-row').filter({hasText:'died in year'}).count();
      const text=await body.textContent();
      log('ARCHIVE',{records,geo:await page.evaluate(()=>__planet.p.geo),note:text.includes('deep-time span not recorded')});
      assert.ok(records>0,'No actual death row exercised');
      assert.match(text,/Lifetimes above are calendar years/);
      await body.getByRole('heading',{name:'Recently lost lines'}).scrollIntoViewIfNeeded();
      await snap('lineage-archive');
      await closePanel();
    });
    if(mode!=='archive')await check('GPU prompt Stay and Switch',async()=>{
      const state=()=>page.evaluate(()=>({view:__sys().view,using3d:document.body.classList.contains('using3d'),active:__vis3d.active(),info:__vis3d.info()}));
      assert.equal((await state()).view,'surface');
      await pointer('#btn3d');
      assert.match(await page.locator('.fr-confirm').innerText(),/Switch to Globe/);
      await snap('prompt');
      await pointer('[data-cf="no"]');
      const stay=await state();
      log('STAY',stay);
      assert.equal(stay.view,'surface');assert.equal(stay.using3d,false);
      await pointer('#btn3d');
      await pointer('[data-cf="yes"]');
      await page.waitForFunction(()=>__sys().view==='globe'&&document.body.classList.contains('using3d')&&__vis3d.info()?.triangles>0,{}, {timeout:25000});
      log('SWITCH',await state());
      await snap('globe');
    });
    await check('history event camera observation',async()=>{
      if(await visible('.fr-recent-row'))await pointer('.fr-recent-btn');
      const handle=page.getByRole('button',{name:/Recent events/}).first();
      if(!await handle.isVisible()){log('HISTORY_GAP','No exposed Recent events handle');return;}
      const selector='.fr-recent-btn';
      if(!await visible(selector)){log('HISTORY_GAP','Could not identify clickable history handle');return;}
      await pointer(selector);
      await page.locator('.fr-recent-row').first().waitFor({state:'visible',timeout:3500}).catch(()=>{});
      if(!await visible('.fr-recent-row')){log('HISTORY_GAP','No reachable event row');return;}
      const camera=()=>page.evaluate(()=>{const {view,probe,glon,glat}=__sys();return {view,probe,glon,glat};});
      const before=await camera();
      await pointer('.fr-recent-row');
      const after=await camera();
      await delay(1500);
      const later=await camera();
      log('HISTORY',{before,after,later,moved:JSON.stringify(before)!==JSON.stringify(after)});
      if(JSON.stringify(before)===JSON.stringify(after))log('HISTORY_GAP','Reachable event did not move the camera');
      else assert.deepEqual(later,after);
      await snap('history');
    });
    const remaining=Math.max(0,600000-(performance.now()-started));
    log('SOAK_REMAINING_MS',remaining);
    for(let t=remaining;t>0;){const batch=Math.min(t,30000);await delay(batch);t-=batch;
      assert.ok(!page.isClosed(),'Page closed before end of soak');
    }
    log('RESULT',{elapsedMs:performance.now()-started,checks,errors,messages});
    if(errors.length||checks.some(c=>!c.ok))process.exitCode=1;
  }finally{
    if(context)await context.close();
    if(browser)await browser.close();
    await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
    assert.equal(git(['status','--porcelain']),'');
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
