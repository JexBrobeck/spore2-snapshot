'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {setTimeout:wait}=require('node:timers/promises');
const [root,sha,w,h,scope]=process.argv.slice(2);
const qa=path.resolve(__dirname,'../../../tests');
const Env=require(path.join(qa,'page-environment'));
const {staticHandler}=require(path.join(qa,'static-page-handler'));
const fixture=fs.readFileSync(process.env.GPU_FIXTURE,'utf8');
const git=args=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const log=(name,data)=>console.log(name,JSON.stringify(data));
async function main(){
  assert.equal(git(['rev-parse','HEAD']),sha);
  assert.equal(git(['status','--porcelain']),'');
  const mobile=Number(w)<700;
  const cfg=Env.config({PAGE_PROFILE:'native',W:w,H:h,DPR:mobile?'2':'1',CHROME_PATH:process.env.CHROME_PATH});
  const server=http.createServer(await staticHandler(root));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    browser=await chromium.launch(cfg.launch);
    const cdp=await browser.newBrowserCDPSession();
    const {gpu}=await cdp.send('SystemInfo.getInfo');
    await cdp.detach();
    log('ENV',{sha,scope,node:process.version,playwright:require('playwright/package.json').version,browser:browser.version(),
      viewport:[w,h,cfg.dpr],pointer:mobile?'Playwright touchscreen tap':'Playwright mouse click',gpu:gpu.devices});
    for(const test of scope==='canonical'&&mobile?['map-paused','map-playing','follow-paused','follow-playing','globe']:['globe']){
      const ctx=await browser.newContext({viewport:{width:cfg.width,height:cfg.height},deviceScaleFactor:cfg.dpr,hasTouch:mobile,isMobile:mobile});
      const page=await ctx.newPage();
      const events=[];
      page.on('pageerror',err=>events.push(['pageerror',String(err)]));
      page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')events.push([m.type(),m.text()]);});
      await page.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
      const snap=label=>page.screenshot({path:path.join(__dirname,'clear-'+scope+'-'+w+'-'+test+'-'+label+'.png')});
      const point=async selector=>{
        const loc=page.locator(selector);
        await loc.scrollIntoViewIfNeeded({timeout:5000});
        const b=await loc.boundingBox();
        if(!b)throw Error('No box for '+selector);
        const x=b.x+b.width/2,y=b.y+b.height/2;
        const hit=await page.evaluate(({x,y})=>{
          const el=document.elementFromPoint(x,y);
          return {id:el?.id,button:el?.closest('button')?.id,text:el?.textContent?.trim().slice(0,80)};
        },{x,y});
        return {x,y,hit};
      };
      const tap=({x,y})=>mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y);
      const state=()=>page.evaluate(()=>{
        const s=__sys();
        return {view:s.view,using3d:document.body.classList.contains('using3d'),armed:document.getElementById('btn3d').getAttribute('aria-pressed'),
          active:__vis3d.active(),playing:document.getElementById('play').getAttribute('aria-pressed'),
          frame:s.frame,probe:s.probe,layer:s.layer,glon:s.glon,glat:s.glat,cur:s.cur,year:__planet.year,step:__planet.step_,
          clock:system.t,message:document.querySelector('#toast, #banner, .fr-banner')?.innerText||null,
          info:__vis3d.info?.(),presentation:__vis3d.presentation?.()};
      });
      try{
        log('CASE',test);
        await page.goto('http://127.0.0.1:'+server.address().port+'/index.html?nostart');
        await page.waitForFunction(()=>window.Saves&&window.__planet&&window.__vis3d&&document.getElementById('splash')?.hidden,{}, {timeout:30000});
        if(await page.locator('#welcomeok').isVisible()) await tap(await point('#welcomeok'));
        await page.waitForFunction(()=>document.getElementById('welcome')?.hidden!==false,{}, {timeout:5000});
        const identity=await Env.identify(browser,page,cfg);
        Env.verify(identity,cfg);
        log('RENDERER',{renderer:identity.renderer,backend:identity.backend,screen:identity.screenViewport,dpr:identity.dpr});
        await page.evaluate(async text=>{
          if(document.getElementById('play').getAttribute('aria-pressed')==='true')document.getElementById('play').click();
          Saves.apply(await Saves.open(text),'GPU-QUAL fixture');
          if(document.getElementById('play').getAttribute('aria-pressed')==='true')document.getElementById('play').click();
          const tile=__planet.settlements[0].k;
          probeAt={i:tile%__planet.W,j:(tile/__planet.W)|0};
          glon=0;glat=0;
        },fixture);
        if(test.endsWith('playing')) await tap(await point('#play'));
        if(test.startsWith('map')){
          let b=await point('#btn3d');
          if(b.hit.button!=='btn3d'){
            log('OCCLUDED',b);
            await page.waitForFunction(({x,y})=>document.elementFromPoint(x,y)?.closest('button')?.id==='btn3d',b,{timeout:20000});
            b=await point('#btn3d');
          }
          await snap('before');
          log('BEFORE',await state());
          log('POINT',b);
          await tap(b);
          await wait(2500);
          log('AFTER',await state());
          await snap('after');
        }else if(test.startsWith('follow')){
          await page.evaluate(()=>{diveExact=true;setView('close');});
          await page.waitForFunction(()=>__sys().view==='close'&&__patch?.agents.some(a=>a.alive),{}, {timeout:15000});
          await snap('before');
          log('BEFORE',await state());
          for(let i=0;i<3;i++){
            const p=await page.evaluate(index=>{
              const cv=document.getElementById('map'),b=cv.getBoundingClientRect(),scale=cv.width/__patch.W;
              const candidates=__patch.agents.filter(a=>a.alive).map(a=>({
                id:a.id,x:b.left+a.x*scale*b.width/cv.width,y:b.top+a.y*scale*b.height/cv.height,
                name:a.pname||a.sp?.name
              })).filter(p=>document.elementFromPoint(p.x,p.y)===cv);
              const unselected=candidates.filter(a=>a.id!==__patch.selected?.id); return {target:unselected[index]||unselected[0]||null,available:candidates.length,before:__patch.selected?.id??null};
            },i);
            log('TARGET',p);
            if(!p.target)break;
            await tap(p.target);
            log('SELECTION',await page.evaluate(()=>({id:__patch.selected?.id??null,name:__patch.selected?.pname||__patch.selected?.sp?.name||null,t:__patch.t})));
            await snap('tap-'+i);
          }
        }else{
          await page.evaluate(()=>setView('globe'));
          let b=await point('#btn3d');
          if(b.hit.button!=='btn3d'){
            log('OCCLUDED',b);
            await page.waitForFunction(({x,y})=>document.elementFromPoint(x,y)?.closest('button')?.id==='btn3d',b,{timeout:20000});
            b=await point('#btn3d');
          }
          log('POINT',b);
          await tap(b);
          await page.waitForFunction(()=>document.body.classList.contains('using3d')&&__vis3d.info()?.triangles>0,{}, {timeout:20000});
          log('GLOBE',await state());
          await snap('globe');
        }
      }catch(error){process.exitCode=1;log('CASE_ERROR',{test,error:String(error)});}
      finally{log('EVENTS',{test,events});await ctx.close();}
    }
  }finally{
    if(browser)await browser.close();
    await new Promise(resolve=>server.close(resolve));
    assert.equal(git(['status','--porcelain']),'');
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
