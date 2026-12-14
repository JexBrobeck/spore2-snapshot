'use strict';
// node tests/life-slice-1/first-frame.cjs [cold] [warm]
// Reads the first-frame record the field page already writes to #view dataset.first
// (wallMs, buildMs, submitMs, compileMs) on the mixed scene at 1400 x 850.
// Cold: a fresh browser process per run, so the profile and its shader cache are empty.
// Warm: one browser process, one discarded warm-up load, then one reload per run.
// Offline only: local-fixture.cjs serves the allowlist on loopback. No live game, saves or network.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {browserConfig,identity}=require('./browser.cjs');
const {fixture}=require('./local-fixture.cjs');
const [coldArg='3',warmArg='3']=process.argv.slice(2);
const coldRuns=Number(coldArg),warmRuns=Number(warmArg);
assert(Number.isInteger(coldRuns)&&coldRuns>0&&Number.isInteger(warmRuns)&&warmRuns>0,'expected two positive counts');
const files=[
  "tests/life-slice-1/field.html",
  "tests/life-slice-1/field.mjs",
  "tests/life-slice-1/habitat.mjs",
  "tests/life-slice-1/fixture.mjs",
  "tests/life-slice-1/field-ui.mjs",
  "tests/life-slice-1/field-driver.mjs",
  "tests/life-slice-1/field-worker.mjs",
  "life-growth.js",
  "life/body.mjs",
  "life/shape.mjs",
  "life/skin.mjs","life/pack.mjs","life/coat.mjs","life/stream.mjs","life/skin-worker.mjs",
  "life/origins.mjs","life/programs.mjs","tests/life-slice-1/descent.mjs","tests/life-slice-1/school.mjs",
  "life/crowd.mjs",
  "vis3d-models.js",
  "vendor/three/three.module.min.js"
];
async function page(browser,origin){
  const view=await browser.newPage({viewport:{width:1400,height:850},deviceScaleFactor:1,reducedMotion:'reduce'});
  await view.goto(origin+'/'+files[0]);
  await view.waitForFunction(()=>document.querySelector('#view')?.dataset.first,null,{timeout:15000});
  const state=await view.evaluate(()=>{
    const d=document.querySelector('#view').dataset;
    return {gpu:d.gpu,backend:d.backend,contextMs:+d.contextMs,first:JSON.parse(d.first)};
  });
  await view.close();
  return state;
}
const median=a=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
(async()=>{
  const {options,descriptor}=browserConfig();
  const local=await fixture(files);
  const out={...identity(),...descriptor,viewport:[1400,850],cold:[],warm:[],note:'cold is a fresh browser process; warm is a reload in one process after one discarded load'};
  try{
    for(let n=1;n<=coldRuns;++n){
      const browser=await chromium.launch(options);
      try{out.cold.push({run:n,...await page(browser,local.origin)});}
      finally{await browser.close();}
    }
    const browser=await chromium.launch(options);
    try{
      await page(browser,local.origin);
      for(let n=1;n<=warmRuns;++n)out.warm.push({run:n,...await page(browser,local.origin)});
    }finally{await browser.close();}
    assert.equal(local.missing.length,0,'fixture served every file: '+local.missing.join(' '));
    for(const r of [...out.cold,...out.warm]){
      assert(r.first.wallMs>0&&r.first.compileMs>=0&&r.first.submitMs>=0&&r.first.buildMs>=0,'first-frame record present');
      assert.equal(r.backend,'worker','worker backend');
    }
    out.medians={};
    for(const key of ['wallMs','buildMs','submitMs','compileMs'])
      out.medians[key]={cold:median(out.cold.map(r=>r.first[key])),warm:median(out.warm.map(r=>r.first[key]))};
  }catch(e){out.failed=e.stack;process.exitCode=1;}
  finally{local.close();console.log(JSON.stringify(out,null,2));}
})().catch(e=>{console.error(e);process.exitCode=1;});
