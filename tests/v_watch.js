// build 52: watching changes nothing — the same 10 years with and without looking around end identical
const FP=require('./fp.js');
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 await s(6000); await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click(); play.click();});
 const run=async(look)=>{await page.evaluate(()=>{document.querySelector('#views [data-v="surface"]').click(); __restart(Object.assign({},PlanetSim.DEFAULTS,{seed:4242}));}); await s(300);
  for(let c=0;c<10;c++){await page.evaluate(()=>__runSteps(48));
   if(look){const v=['close','globe','system','surface','close','surface','globe','surface','system','surface'][c]; await page.evaluate(v=>document.querySelector(`#views [data-v="${v}"]`).click(),v); await s(250);
    if(c===3){await page.evaluate(()=>{const p=__planet;let k=0;for(;k<p.N;k++)if(p.elev[k]>0)break;__ground(k);}); await s(300);}
    if(c===5){await page.evaluate(()=>__sheet('planet')); await s(200); await page.evaluate(()=>__sheet(null));}
    if(c===6){await page.evaluate(()=>__editor.open()); await s(300); await page.evaluate(()=>__editor.close());}
    await page.evaluate(()=>document.querySelector('#views [data-v="surface"]').click()); await s(200);}}
  return page.evaluate(FP);};
 const A=await run(false), B=await run(true), C=await run(false);
 check('The same seed run twice gives the same 10 years',A.hash===C.hash,JSON.stringify(A)+' vs '+JSON.stringify(C));
 check('Looking around (close-up, globe, system, ground, panels, editor) changes nothing',A.hash===B.hash,JSON.stringify(A)+' vs '+JSON.stringify(B));
 log(pass+' passed, '+fail+' failed');};
