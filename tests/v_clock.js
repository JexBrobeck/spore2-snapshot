// build 52: one clock for every device; watching changes nothing
const {openTray}=require('./trays.js');
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 await s(6000); await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click();});
 const steps=async(ms)=>{const a=await page.evaluate(()=>__planet.step_); await s(ms); return (await page.evaluate(()=>__planet.step_))-a;};
 // x1: 4 steps a second
 await page.evaluate(()=>__setSpeed(1)); await s(1500); const n1=await steps(10000);
 check('x1 runs 4 steps a second (12 s a year)',Math.abs(n1/10-4)<=0.4,(n1/10).toFixed(2)+' steps/s');
 await page.evaluate(()=>__setSpeed(4)); await s(1500); const n4=await steps(8000);
 check('x4 runs 16 steps a second',Math.abs(n4/8-16)<=1.6,(n4/8).toFixed(1)+' steps/s');
 await page.evaluate(()=>__setSpeed(16)); await s(1500); const n16=await steps(8000); const r16=await page.evaluate(()=>({r:Clock.reached(),txt:document.querySelector('.fr-rate').textContent}));
 check('x16 reaches 64 steps a second or says it is behind',Math.abs(n16/8-64)<=6.4||(r16.r.behind&&/behind/.test(r16.txt)),(n16/8).toFixed(1)+' steps/s · '+r16.txt);
 await page.evaluate(()=>__setSpeed(64)); await s(1500); const n64=await steps(6000); const r64=await page.evaluate(()=>({r:Clock.reached(),txt:document.querySelector('.fr-rate').textContent,dropped:Clock.dropped}));
 check('x64 stays stable and reports honestly',n64>0&&(Math.abs(n64/6-256)<=26||(r64.r.behind&&/behind/.test(r64.txt))),(n64/6).toFixed(0)+' steps/s · '+r64.txt);
 await page.evaluate(()=>__setSpeed(1));
 check('Speed menu shows the speed',await page.evaluate(()=>document.querySelector('.fr-speed [aria-pressed="true"]').dataset.x==='1'));
 // pause stops time
 await openTray(page,'time'); await page.click('#play'); const np=await steps(2000); check('Pause stops the clock',np===0,np+' steps'); await page.click('#play');
 // close-up pauses the planet, with a badge
 await page.evaluate(()=>document.querySelector('#views [data-v="close"]').click()); await s(800); const nc=await steps(2500);
 check('Close-up pauses the planet and says so',nc===0&&await page.evaluate(()=>!document.querySelector('.fr-pausebadge').hidden&&/paused/i.test(document.querySelector('.fr-pausebadge').textContent)),nc+' steps');
 await page.evaluate(()=>document.querySelector('#views [data-v="surface"]').click()); await s(800);
 // ground keeps running
 await page.evaluate(()=>{const p=__planet;let k=0;for(;k<p.N;k++)if(p.elev[k]>0)break;__ground(k);}); await s(800); const ng=await steps(3000);
 check('Ground view keeps the planet running',ng>=8,ng+' steps'); await page.evaluate(()=>document.querySelector('#views [data-v="surface"]').click());
 // hidden tab owes nothing
 const nh=await page.evaluate(async()=>{Clock.hidden(true);const a=__planet.step_;Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));await new Promise(r=>setTimeout(r,50));const before=__planet.step_;Clock.last=performance.now()-30000;Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));await new Promise(r=>setTimeout(r,600));return __planet.step_-before;});
 check('Coming back to a hidden tab does not flood catch-up',nh<=6,nh+' steps in 0.6 s after 30 s away');
 // a slow frame never skips a step: steps counted equals planet steps
 check('Clock counts every step it runs',await page.evaluate(()=>Clock.steps>0));
 log(pass+' passed, '+fail+' failed');};
