const {openTray}=require('./trays.js');
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));await s(6000);
 await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click();});
 await page.screenshot({path:'/tmp/f1.png'});
 log(await page.evaluate(()=>({cw:map.width,ch:map.height,view:__sys().view,scroll:document.documentElement.scrollWidth<=innerWidth})));
 await openTray(page,'world'); await page.click('.fr-icon[data-tab="planet"]'); await s(500); await page.screenshot({path:'/tmp/f2.png'});
 await page.click('.fr-close'); await s(300);
 await openTray(page,'atlas'); await page.click('.fr-laybtn'); await s(300); await page.screenshot({path:'/tmp/f3.png'});
};
