const { artifactPath } = require('./browser-artifacts');
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));await s(6000);
 await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click();});
 await page.screenshot({path:artifactPath('f1.png')});
 log(await page.evaluate(()=>({cw:map.width,ch:map.height,view:__sys().view,scroll:document.documentElement.scrollWidth<=innerWidth})));
 await page.click('.fr-icon[data-tab="planet"]'); await s(500); await page.screenshot({path:artifactPath('f2.png')});
 await page.click('.fr-close'); await s(300);
 await page.click('.fr-laybtn'); await s(300); await page.screenshot({path:artifactPath('f3.png')});
};
