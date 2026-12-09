// build 46 page checks: planet panel layout, tabs, tips, live answer (albedo -> colder -> ice -> sea falls), sliders follow
const {openTray}=require('./trays.js');
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 await s(6000); await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click();});
 await openTray(page,'world'); await page.click('.fr-icon[data-tab="planet"]'); await s(900);
 const L=await page.evaluate(()=>({pic:ppic.getBoundingClientRect().height>60,reads:document.querySelectorAll('#ppread > div').length,tabs:document.querySelectorAll('.pptabs button').length,geo:document.querySelectorAll('#g-geo .slider').length,atmo:document.querySelectorAll('#g-atmo .slider').length,bio:document.querySelectorAll('#g-bio .slider').length,sky:document.querySelectorAll('#g-sky .slider').length,half:sheet.getBoundingClientRect().height/innerHeight}));
 check('Panel: picture, six readouts, four tabs',L.pic&&L.reads===6&&L.tabs===4,JSON.stringify(L));
 check('Sliders in their tabs (Geosphere 6, Atmosphere 8, Biosphere 2, Sky 4)',L.geo===6&&L.atmo===8&&L.bio===2&&L.sky===4);
 check('Half the screen on a phone',L.half<0.53||(await page.evaluate(()=>innerWidth))>=900,L.half.toFixed(2));
 await page.click('.pptabs [data-pt="atmo"]'); await s(200); check('Atmosphere tab shows its sliders',await page.evaluate(()=>!document.getElementById('g-atmo').hidden&&document.getElementById('g-geo').hidden));
 log('seed',await page.evaluate(()=>__planet.p.seed)); const before=await page.evaluate(()=>({T:__planet.stats.meanT,sea:__planet.seaLevelM||0,ocean:__planet.p.ocean,ice:__planet.stats.ice,y:__planet.year}));
 // drag surface albedo up: set the range and fire input as a finger would
 await page.evaluate(()=>{const r=document.getElementById('s-surfaceAlbedo');r.focus();r.value=String((1.35-0.6)/0.8);r.dispatchEvent(new Event('input',{bubbles:true}));});
 await s(300); const tp=await page.evaluate(()=>pptip.textContent); check('Its tip shows while it moves',/Surface albedo/.test(tp)&&/sea falls/.test(tp),tp.slice(0,90));
 check('The clock runs fast for a few seconds',await page.evaluate(()=>fast.getAttribute('aria-pressed')==='true'&&!ppsettle.hidden));
 check('The planet takes the new value',await page.evaluate(()=>Math.abs(__planet.p.surfaceAlbedo-1.35)<0.01));
 await s(10500); check('…then the clock goes back to normal',await page.evaluate(()=>fast.getAttribute('aria-pressed')==='false'));
 // let it run on fast to watch the answer
 await page.evaluate(()=>fast.click()); await s(45000);
 const after=await page.evaluate(()=>({T:__planet.stats.meanT,sea:__planet.seaLevelM||0,ocean:__planet.p.ocean,ice:__planet.stats.ice,y:__planet.year,sl:+document.getElementById('s-ocean').value,read:ppread.innerText.replace(/\n/g,' ')}));
 check('Colder',after.T<before.T-0.8,`${before.T.toFixed(1)} → ${after.T.toFixed(1)} °C over ${after.y-before.y} years`);
 check('Ice spreads and the sea falls',after.ice>before.ice&&after.sea<before.sea-10&&after.ocean<=before.ocean,`ice ${(before.ice*100).toFixed(0)}→${(after.ice*100).toFixed(0)}%, sea ${before.sea}→${after.sea} m, ocean ${(before.ocean*100).toFixed(1)}→${(after.ocean*100).toFixed(1)}%`);
 check('The readouts say so',/Sea level\s*−\d+ m/i.test(after.read),after.read);
 check('The ocean slider follows',Math.abs(after.sl-after.ocean)<0.01,after.sl.toFixed(3)+' vs '+after.ocean.toFixed(3));
 await page.screenshot({path:'/tmp/panel.png'});
 // tidal locking switch
 await page.click('.pptabs [data-pt="geo"]'); await page.evaluate(()=>{const r=document.getElementById('s-locked');r.value='1';r.dispatchEvent(new Event('input',{bubbles:true}));}); await s(300);
 check('Tidal locking switches on',await page.evaluate(()=>__planet.p.locked===1&&/locked/.test(document.getElementById('o-locked').textContent)));
 await page.evaluate(()=>{const r=document.getElementById('s-locked');r.value='0';r.dispatchEvent(new Event('input',{bubbles:true}));});
 log(pass+' passed, '+fail+' failed');};
