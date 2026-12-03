'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const [root,pin,w,h,mode]=process.argv.slice(2);
const Env=require('../../../tests/page-environment');
const {staticHandler}=require('../../../tests/static-page-handler');
const out=path.resolve(process.env.FRONTDOOR_OUTPUT);
const git=args=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const log=(key,value)=>console.log(key,JSON.stringify(value));
const mobile=Number(w)<700;
async function closeBounded(pending,label){
  let timer;
  try{
    await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' cleanup timed out')),12000);})]);
  }catch(error){log('CLEANUP_ERROR',String(error));process.exitCode=1;}
  finally{clearTimeout(timer);}
}
async function main(){
  assert.equal(git(['rev-parse','HEAD']),pin);
  assert.equal(git(['status','--porcelain']),'');
  const server=http.createServer(await staticHandler(root));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  const cfg=Env.config({PAGE_PROFILE:'native',W:w,H:h,DPR:mobile?'2':'1',CHROME_PATH:process.env.CHROME_PATH});
  try {
    browser=await chromium.launch(cfg.launch);
    for(const task of mode==='before'?['before']:mode==='detail'?['detail']:['living','settled','mature']){
      if(fs.existsSync(path.join(out,'PAUSE')))break;
      const context=await browser.newContext({viewport:{width:cfg.width,height:cfg.height},deviceScaleFactor:cfg.dpr,locale:'en-US',isMobile:mobile,hasTouch:mobile});
      const page=await context.newPage();
      const errors=[],consoleMessages=[];
      page.on('pageerror',e=>errors.push(String(e)));
      page.on('console',m=>{if(['warning','error'].includes(m.type()))consoleMessages.push([m.type(),m.text()]);});
      await page.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
      const snap=label=>page.screenshot({path:path.join(out,task+'-'+w+'-'+label+'.png')});
      const pointer=async selector=>{
        const el=page.locator(selector).first();
        await el.scrollIntoViewIfNeeded({timeout:4000});
        const b=await el.boundingBox();
        assert.ok(b,'Missing box '+selector);
        const x=b.x+b.width/2,y=b.y+b.height/2;
        const hit=await el.evaluate((node,{x,y})=>node.contains(document.elementFromPoint(x,y)),{x,y});
        log('POINTER',{selector,x,y,hit,kind:mobile?'touch':'mouse'});
        if(!hit)throw Error('Pointer occluded: '+selector);
        await (mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y));
      };
      const pause=async()=>{if(await page.locator('#play').getAttribute('aria-pressed')==='true')await pointer('#play');};
      const game=async()=>{
        if(await page.locator('.fr-icon[data-tab="game"]').isVisible())await pointer('.fr-icon[data-tab="game"]');
        else await pointer('#tabs [data-tab="game"]');
      };
      const world=()=>page.evaluate(()=>({year:__planet.year,step:__planet.step_,seed:__planet.p.seed,planet:system.bodies[cur].name,
        view:__sys().view,clock:system.t,rng:Saves.hash({rs:__planet.rs}),lineages:['species','fungi','animals'].map(k=>__planet[k].length),
        towns:__planet.settlements.length,speed:__speed(),geo:__planet.p.geo,playing:document.querySelector('#play').getAttribute('aria-pressed')}));
      const observe=async (id, fn)=>{
        try{log('ITEM',{id,...await fn()});}
        catch(e){log('ITEM',{id,incomplete:String(e)});}
      };
      try {
        log('RUN',{task,pin,viewport:[w,h,cfg.dpr],browser:browser.version(),locale:'en-US'});
        await page.goto('http://127.0.0.1:'+server.address().port+'/index.html?nostart');
        await page.waitForFunction(()=>window.Saves&&window.__planet&&document.getElementById('splash')?.hidden,{}, {timeout:30000});
        const identity=await Env.identify(browser,page,cfg);
        Env.verify(identity,cfg);
        log('ENV',identity);
        if(task==='before'){
          await pause();
          await snap('01-first-entry');
          await observe(2,async()=>({welcome:await page.locator('#welcome').innerText(),next:await page.locator('#advicetext').innerText()}));
          if(await page.locator('#welcomeok').isVisible())await pointer('#welcomeok');
          await observe(3,()=>page.evaluate(()=>({viewsParent:document.querySelector('#views')?.parentElement?.innerText,zoomParent:document.getElementById('camctl')?.innerText,
            rail:[...document.querySelectorAll('.fr-tools button,.fr-rail button')].map(e=>[e.textContent,e.title,e.getAttribute('aria-label')])})));
          await observe(19,()=>page.evaluate(()=>({locale:navigator.language,unit:document.body.innerText.match(/°[CF]/)?.[0]||null})));
          await observe(15,async()=>({world:await world(),image:'01-first-entry'}));
          await observe(10,()=>page.evaluate(()=>({display:document.querySelector('#advicetext')?.getBoundingClientRect().toJSON(),text:document.querySelector('#advicetext')?.innerText})));
          await observe(16,async()=>{await pointer('#play');await snap('16-playing');await pause();return {record:'playing screenshot',phone:mobile};});
          await observe(17,async()=>{
            const boxes=()=>page.locator('.fr-speed button').evaluateAll(ns=>ns.map(n=>({label:n.innerText,...n.getBoundingClientRect().toJSON()})));
            const before=await boxes(), after=[];
            for(let i=0;i<4;i++){await pointer('#frdt');await page.waitForTimeout(80);after.push({deep:await page.locator('#frdt').innerText(),boxes:await boxes()});}
            await snap('17-speed');return {before,after};
          });
          await observe(5,async()=>({time:await page.locator('.fr-time').innerText(),clockMessage:await page.locator('#clockmsg').textContent()}));
          await observe(14,async()=>{await pointer('#btn3d');await page.waitForTimeout(1500);await snap('14-map-3d');
            return page.evaluate(()=>({view:__sys().view,active:__vis3d.active(),using3d:document.body.classList.contains('using3d')}));});
          await observe(6,()=>page.evaluate(()=>({headings:[...document.querySelectorAll('h2,h3,summary')].map(e=>e.innerText).filter(s=>/event|chronicle/i.test(s))})));
          await observe(7,()=>page.evaluate(()=>({designer:document.getElementById('dparts')?.innerText||null})));
          await observe(8,()=>page.evaluate(()=>({visibleSkillText:document.body.innerText.match(/within reach|needs [^\n]*/gi)?.slice(0,5)||[]})));
          await observe(9,()=>page.evaluate(()=>({advice:document.querySelector('#advicetext')?.innerText,clock:document.getElementById('clockmsg')?.textContent})));
          await observe(11,()=>page.evaluate(()=>({controls:[...document.querySelectorAll('#wipe,#newp,#earth,#barren,#newsys')].map(e=>({id:e.id,text:e.innerText,confirm:e.dataset.confirm||null}))})));
          await observe(1,()=>page.evaluate(()=>({nav:[...document.querySelectorAll('nav')].map(e=>[e.getAttribute('aria-label'),e.innerText]),view:__sys().view})));
          await observe(18,async()=>{
            await game();
            if(!await page.locator('.fr-start [data-star="find"]').isVisible())await pointer('#newgame');
            const read=()=>page.locator('.fr-builder').evaluate(el=>({shown:!!el.getClientRects().length,disabled:el.getAttribute('aria-disabled'),height:el.getBoundingClientRect().height}));
            const find=await read();await snap('18-find');
            await pointer('.fr-start [data-star="custom"]');
            const custom=await read();await snap('18-custom');
            return {find,custom};
          });
        }else{
          if(await page.locator('#welcomeok').isVisible())await pointer('#welcomeok');
          await pause();
          await game();
          if(await page.locator('.fr-start [data-act="loadworld"]').isVisible())await pointer('.fr-start [data-act="loadworld"]');
          if(!await page.locator('#svpaste').isVisible())await pointer('#svimport');
          const file=path.join(root,'tests','fixtures',(task==='detail'?'mature':task)+'.s2w.txt');
          if(task==='detail'){
            await observe(13,async()=>{
              await page.locator('#svfile').setInputFiles({name:'mature.s2w',mimeType:'application/octet-stream',buffer:fs.readFileSync(file)});
              await page.locator('#svprev .sv-bad').waitFor({timeout:15000});
              await snap('13-file-refusal');
              return {fileText:await page.locator('#svprev').innerText()};
            });
          }
          await page.locator('#svpaste').fill(fs.readFileSync(file,'utf8'));
          await pointer('#svcheck');
          await page.locator('#svload').waitFor({state:'visible',timeout:30000});
          log('PREVIEW',await page.locator('#svprev').innerText());
          await snap('preview');
          await pointer('#svload');
          await page.waitForFunction(()=>document.getElementById('svimp').hidden,{}, {timeout:30000});
          if(task==='detail'){
            await observe(19,async()=>{
              const selected=()=>page.locator('[data-unit][aria-pressed="true"]').first().getAttribute('data-unit');
              const before=await selected();
              await pointer('[data-unit="F"]');
              const fahrenheit=await selected();
              await pointer('[data-unit="C"]');
              return {before,fahrenheit,restored:await selected()};
            });
            await observe(11,async()=>{
              await pointer('#wipe');
              await snap('11-confirm');
              return {confirmation:await page.locator('#wipe').innerText(),world:await world()};
            });
            await observe(4,async()=>{
              await pointer('#views [data-v="close"]');
              if(await page.locator('#sheet .fr-close').isVisible())await pointer('#sheet .fr-close');
              const patch=()=>page.evaluate(()=>({view:__sys().view,year:__planet.year,step:__planet.step_,patchTime:window.__patch?.t,
                active:document.getElementById('play').getAttribute('aria-pressed'),badge:document.querySelector('.fr-pausebadge')?.innerText}));
              const before=await patch();
              await snap('04-close-open');
              await page.waitForTimeout(1500);
              return {before,after:await patch()};
            });
            assert.deepEqual(errors,[]);
            continue;
          }
          if(await page.locator('#sheet .fr-close').isVisible())await pointer('#sheet .fr-close');
          await pause();
          await pointer('.fr-speed [data-x="64"]');
          await page.waitForFunction(()=>!window.__saveHold,{}, {timeout:30000});
          const before=await world();
          if(before.geo!==0) {
            for(let i=0;i<4&&(await world()).geo!==0;i++)await pointer('#frdt');
          }
          const start=await world();
          assert.equal(start.geo,0,'deep time must be off for this check');
          assert.equal(before.view,'surface','continuation requires world map');
          await snap('loaded');
          await pointer('#play');
          assert.equal(await page.locator('#play').getAttribute('aria-pressed'),'true');
          await page.waitForFunction(({year,step})=>__planet.year>=year+2&&__planet.step_>=step+96,start,{timeout:90000});
          await pause();
          const after=await world();
          log('CONTINUATION',{mode:'real-time Play',imported:before,before:start,after});
          assert.equal(after.seed,before.seed);
          assert.equal(after.planet,before.planet);
          assert.ok(after.step>=start.step+96);
          await snap('after-two-years');
        }
        assert.deepEqual(errors,[]);
      }catch(error){process.exitCode=1;log('RUN_ERROR',{task,error:String(error)});await snap('error').catch(()=>{});}
      finally{log('EVENTS',{task,errors,consoleMessages});await closeBounded(context.close(),'context');}
    }
  }finally{
    if(browser)await closeBounded(browser.close(),'browser');
    await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
    assert.equal(git(['status','--porcelain']),'');
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
