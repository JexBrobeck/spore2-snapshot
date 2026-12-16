'use strict';
// A disposable browser profile and a strict, ephemeral loopback origin.
// The checked-in page runs its normal boot sequence, including the clock.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {fixture}=require('./local-fixture.cjs');
const root=path.resolve(__dirname,'../..');

function gameFiles(){
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const scripts=Array.from(html.matchAll(/["']([\w-]+\.(?:js|css))["']/g),m=>m[1]);
  return [...new Set(['index.html','vendor/three/three.module.min.js',...scripts,
    ...fs.readdirSync(root).filter(n=>/^vis3d[\w-]*\.js$/.test(n)),
    ...fs.readdirSync(path.join(root,'life')).filter(n=>/^[\w-]+\.(?:m?js|css)$/.test(n)).map(n=>'life/'+n)])];
}
function revision(){
  const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim();
  return {revision:git('rev-parse','HEAD'),changes:git('status','--porcelain').split('\n').filter(Boolean)};
}
function startPaused(){
  localStorage.setItem('pl-welcomed','1');
  localStorage.setItem('spore2.started','1');
  const request=window.requestAnimationFrame;
  // Click Pause before the first simulation callback. After that the
  // original, unmodified scheduler owns every frame.
  window.requestAnimationFrame=function(fn){
    if(fn.name==='tick'&&window.__test){
      const button=document.getElementById('play');
      if(button.getAttribute('aria-pressed')==='true')button.click();
      window.requestAnimationFrame=request;
    }
    return request.call(window,fn);
  };
}
function snapshot(){
  const game=__save.snapshotGame();
  Saves.bindLive(game,__save.livePlanets());
  const p=__planet;
  return {world:Saves.hash(game),rng:Saves.hash({rng:p.rs}),year:p.year,step:p.step_,
    visits:__roamers.get(p)?.visits||0,clock:Clock.steps,view:__sys().view,half:!!p._half};
}
async function load(page,url){
  await page.addInitScript(startPaused);
  await page.goto(url+'/index.html?nostart',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__test&&document.getElementById('splash').hidden&&
    document.getElementById('play').getAttribute('aria-pressed')==='false');
}
async function runGame(run,{width=1400,height=850,touch=false,extra=[],motion='no-preference',setup}={}){
  const {chromium}=require('playwright');
  const {browserConfig}=require('./browser.cjs');
  const {descriptor,options}=browserConfig();
  const host=await fixture([...gameFiles(),...extra]);
  let browser;
  const errors=[];
  try{
    browser=await chromium.launch(options);
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
      reducedMotion:motion,deviceScaleFactor:touch?2:1});
    await page.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|ERR_|Failed to load/.test(m.text()))errors.push(m.text());});
    if(setup)await setup(page);
    await load(page,host.origin);
    const result=await run(page,browser);
    assert.deepEqual(host.missing,[],'unexpected game request');
    assert.deepEqual(errors,[],'browser errors');
    return {...revision(),...descriptor,version:browser.version(),...result};
  }finally{await browser?.close();host.close();}
}
module.exports={gameFiles,revision,startPaused,snapshot,runGame,load};
