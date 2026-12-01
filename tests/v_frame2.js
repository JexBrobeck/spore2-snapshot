const { artifactPath } = require('./browser-artifacts');
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));await s(6000);
 await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click(); document.getElementById('play').click();});
 const box=await page.evaluate(()=>{const r=map.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};});
 await page.mouse.click(box.x+box.w*0.55,box.y+box.h*0.5); await s(600);
 await page.screenshot({path:(process.env.P||artifactPath('g'))+'1.png'}); log('probe',await page.evaluate(()=>probe.innerText.slice(0,80)));
 const sh=async(v,f)=>{await page.evaluate(v=>document.querySelector(`#views [data-v="${v}"]`).click(),v); await s(1200); await page.screenshot({path:f}); log(v, await page.evaluate(()=>({view:__sys().view,cw:map.width,ch:map.height})));};
 await sh('globe',(process.env.P||artifactPath('g'))+'2.png'); await sh('system',(process.env.P||artifactPath('g'))+'3.png'); await sh('close',(process.env.P||artifactPath('g'))+'4.png'); await sh('surface',(process.env.P||artifactPath('g'))+'5.png');
};
