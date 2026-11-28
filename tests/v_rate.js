// build 52: years per minute the same at any frame rate and CPU speed (run with RAF=30 / RAF=120 / CPU=4)
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));await s(9000);
 await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click();});
 const out={};
 for(const x of [1,4,16]){await page.evaluate(x=>__setSpeed(x),x); await s(2000); const a=await page.evaluate(()=>__planet.step_); await s(10000); const b=await page.evaluate(()=>__planet.step_); const r=await page.evaluate(()=>({behind:Clock.reached().behind,txt:document.querySelector('.fr-rate').textContent})); out['x'+x]={stepsPerSec:+((b-a)/10).toFixed(2),target:4*x,behind:r.behind};}
 log('RAF',process.env.RAF||'60','CPU',process.env.CPU||'1',JSON.stringify(out));};
