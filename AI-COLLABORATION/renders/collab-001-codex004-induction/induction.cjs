'use strict';
const assert=require('node:assert/strict');
const http=require('node:http');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const [root,pin,w,h,scope]=process.argv.slice(2);
const qa=path.resolve(process.env.INDUCTION_QA,'tests');
const Env=require(path.join(qa,'page-environment'));
const {staticHandler}=require(path.join(qa,'static-page-handler'));
const git=args=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const log=(...args)=>console.log(...args);
async function main(){
  assert.equal(git(['rev-parse','HEAD']),pin);
  assert.equal(git(['status','--porcelain']),'');
  const cfg=Env.config({PAGE_PROFILE:'native',W:w,H:h,DPR:Number(w)<700?'2':'1',CHROME_PATH:process.env.CHROME_PATH});
  const srv=http.createServer(await staticHandler(root));
  await new Promise(resolve=>srv.listen(0,'127.0.0.1',resolve));
  let browser, context, throttle;
  try {
    browser=await chromium.launch(cfg.launch);
    context=await browser.newContext({viewport:{width:cfg.width,height:cfg.height},deviceScaleFactor:cfg.dpr,isMobile:cfg.width<700,hasTouch:cfg.width<700});
    const page=await context.newPage();
    const errors=[], consoleErrors=[], requestFailures=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
    page.on('requestfailed',r=>requestFailures.push([r.url(),r.failure()?.errorText]));
    await page.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
    try {
      throttle=await Env.prepare(browser,page,cfg);
      const url='http://127.0.0.1:'+srv.address().port+'/index.html?nostart';
      log('CONFIG',JSON.stringify({pin,url,profile:[w,h,cfg.dpr],rate:throttle.applied,browser:browser.version(),node:process.version,playwright:require('playwright/package.json').version,scope,headed:false}));
      const response=await page.goto(url);
      assert.equal(response.status(),200);
      const startup=await require(path.join(root,'tests','v_boot_order.js'))(page,log);
      log('STARTUP',JSON.stringify(startup));
      assert.equal(startup.failed,0);
      const identity=await Env.identify(browser,page,cfg);
      log('ENV',JSON.stringify(identity));
      Env.verify(identity,cfg);
      if(scope==='save') {
        const fp=require(path.join(root,'tests','fp.js'));
        const readiness=()=>page.waitForFunction(()=>window.Saves&&window.__planet&&document.getElementById('splash')?.hidden,{}, {timeout:30000});
        const pause=()=>page.evaluate(()=>{
          if(document.getElementById('play').getAttribute('aria-pressed')==='true')document.getElementById('play').click();
        });
        await pause();
        const saved=await page.evaluate(async src=>{
          const empty=!(await Saves.loadFrom('slot3'));
          __restart({...PlanetSim.DEFAULTS,seed:4242});
          __runSteps(20);
          const fingerprint=eval(src);
          const written=await Saves.saveTo('slot3');
          return {empty,fingerprint,written,roundTrip:window.__lastRoundTrip};
        },fp);
        log('SAVE',JSON.stringify(saved));
        assert.ok(saved.empty&&saved.written&&saved.roundTrip?.ok);
        await page.reload();
        await readiness();
        await pause();
        const restored=await page.evaluate(async src=>{
          const loaded=await Saves.loadFrom('slot3');
          return {loaded,fingerprint:eval(src)};
        },fp);
        log('RESTORE',JSON.stringify(restored));
        assert.ok(restored.loaded);
        assert.deepEqual(restored.fingerprint,saved.fingerprint);
        const advanced=await page.evaluate(src=>{__runSteps(2);return eval(src);},fp);
        log('RESUME',JSON.stringify(advanced));
        assert.notEqual(advanced.hash,restored.fingerprint.hash);
      }
      assert.deepEqual(errors,[]);
      log('VERDICT PASS');
    } finally {
      log('BROWSER_EVENTS',JSON.stringify({errors,consoleErrors,requestFailures}));
      if(throttle)await throttle.reset();
    }
  } finally {
    if(context)await context.close();
    if(browser)await browser.close();
    await new Promise(resolve=>srv.close(resolve));
    assert.equal(git(['rev-parse','HEAD']),pin);
    assert.equal(git(['status','--porcelain']),'');
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
