// build 53 gate: a world survives export → clear site data → reload → import
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 const pause=()=>page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click(); const pl=document.getElementById('play'); if(pl.getAttribute('aria-pressed')==='true') pl.click();});
 await s(6000); await pause(); await s(300);
 const a=await page.evaluate(async()=>{__restart(Object.assign({},PlanetSim.DEFAULTS,{seed:31337}));__runSteps(48*25+9);await Saves.saveTo('slot1');await Saves.exportWorld();return {text:__lastExport.text,hash:Saves.hash(Saves.snapshot()),sum:Saves.summary(Saves.snapshot())};});
 await page.evaluate(()=>new Promise(r=>{localStorage.clear();const q=indexedDB.deleteDatabase('spore2');q.onsuccess=q.onerror=q.onblocked=()=>r();}));
 await page.reload(); await s(6000); await pause(); await s(300);
 const empty=await page.evaluate(async()=>{await Saves.refresh();return [...document.querySelectorAll('#svslots small')].every(x=>x.textContent==='Empty');});
 check('Site data cleared: every slot is empty',empty);
 const b=await page.evaluate(async t=>{const o=await Saves.open(t);Saves.apply(o,'file');return {hash:Saves.hash(Saves.snapshot()),sum:Saves.summary(Saves.snapshot())};},a.text);
 check('The world comes back identical from the exported text',a.hash===b.hash,a.hash+' vs '+b.hash+' · '+JSON.stringify(b.sum));
 log(pass+' passed, '+fail+' failed');};
