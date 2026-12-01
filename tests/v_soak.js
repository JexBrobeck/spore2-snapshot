const { artifactPath } = require('./browser-artifacts');
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));await s(6000);
 await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click(); document.getElementById('fast').click(); document.querySelector('#geoRow [data-g="10000"]').click();});
 const y0=await page.evaluate(()=>__planet.geoYears||0);
 const fps=await page.evaluate(()=>new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++; if(performance.now()-t0<5000) requestAnimationFrame(f); else r(n/5);};requestAnimationFrame(f);}));
 await s(25000); const st=await page.evaluate(()=>({geo:__planet.geoYears,year:__planet.year,T:__planet.stats.meanT,anim:__planet.animals.length}));
 log('fps during fast-forward',fps.toFixed(1),'| after 30 s:',JSON.stringify(st),'from geo',y0); await page.screenshot({path:artifactPath('soak.png')});};
