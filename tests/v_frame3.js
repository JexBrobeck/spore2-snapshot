// build 45 checks: frame pieces, panels, tools, old hooks, banners, no sideways scroll
module.exports=async(page,log)=>{const {openTools}=require('./toolrail.js');const {openTray,closeTray}=require('./trays.js');const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 await s(6000); await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click();});
 const st=await page.evaluate(()=>({framed:document.body.classList.contains('framed'),stage:!!document.getElementById('stage'),cw:map.width,ch:map.height,vw:innerWidth,vh:innerHeight,mini:!!document.getElementById('minimap'),tools:document.querySelectorAll('.fr-tool').length,icons:document.querySelectorAll('.fr-icon').length}));
 check('Frame is on, map fills the screen',st.framed&&st.stage&&Math.abs(st.cw/st.ch-st.vw/st.vh)<0.02,JSON.stringify(st));
 check('Tool column and panel icons',st.tools>=14&&st.icons===6);
 const rect=await page.evaluate(()=>{const r=map.getBoundingClientRect();return [r.width,r.height];}); check('Canvas rect = the screen in map views',Math.abs(rect[0]-st.vw)<2&&Math.abs(rect[1]-st.vh)<2,rect.join('x'));
 await openTools(page); await page.click('.fr-tool[data-ftool="raise"]'); await s(200);
 check('A tool icon picks the tool',await page.evaluate(()=>document.querySelector('#tools [data-tool="raise"]').getAttribute('aria-pressed')==='true'));
 check('Its card shows',await page.evaluate(()=>!document.querySelector('.fr-toolcard').hidden&&/Raise land/.test(document.querySelector('.fr-toolcard').innerText)));
 await openTools(page); await page.click('.fr-tool[data-ftool="inspect"]');
 await openTray(page,'world'); /* the panel strip is the World tray's (A2) */
 for(const t of ['tools','life','planet','peoples','powers','game']){await page.click(`.fr-icon[data-tab="${t}"]`);await s(250);const ok=await page.evaluate(t=>!sheet.hidden&&!document.querySelector(`[data-tabpanel="${t}"]`).hidden&&document.querySelector(`[data-tabpanel="${t}"]`).getBoundingClientRect().height>40,t);check('Panel '+t+' opens in the sheet',ok);}
 const sh=await page.evaluate(()=>[sheet.getBoundingClientRect().height/innerHeight,innerWidth]); check('A tray opens at 36 % of the screen or less on a phone (a side panel on wide screens)',sh[1]>=900||(sh[0]>0.2&&sh[0]<=0.37),sh[0].toFixed(2));
 await page.click('.fr-close'); await s(200); check('The × closes it',await page.evaluate(()=>sheet.hidden));
 await page.evaluate(()=>window.__openTabFor('#designer')); await s(200); check('Old hook opens the right panel',await page.evaluate(()=>!sheet.hidden&&sheet.dataset.tab==='life'));
 await page.click('.fr-icon[data-tab="life"]'); await s(150); check('Tapping its icon again closes it',await page.evaluate(()=>sheet.hidden));
 await openTray(page,'world'); await page.click('#hud'); await s(200); check('Energy opens Powers',await page.evaluate(()=>sheet.dataset.tab==='powers')); await page.click('.fr-close');
 // deep time
 await openTray(page,'time'); await page.click('#frdt'); await s(150); check('Deep time button steps to 10 (the history pace, build 77)',await page.evaluate(()=>document.querySelector('#geoRow [data-g="10"]').getAttribute('aria-pressed')==='true'&&/10/.test(frdt.innerText)));
 for(let i=0;i<4;i++){await page.click('#frdt');await s(100);} check('…and back round to Off',await page.evaluate(()=>document.querySelector('#geoRow [data-g="0"]').getAttribute('aria-pressed')==='true'));
 // layers
 await openTray(page,'atlas'); await page.click('.fr-laybtn'); await s(150); await page.evaluate(()=>{const b=[...document.querySelectorAll('#layergroups button')].find(b=>/Weather/.test(b.textContent)); b&&b.click();}); await s(150);
 await page.evaluate(()=>{const b=document.querySelector('#layers [data-l="temp"]'); b&&b.click();}); await s(400);
 check('Layer picked from the right column',await page.evaluate(()=>/Temperature/.test(document.querySelector('.fr-laybtn').innerText)));
 // tap the map (with nothing open over it)
 await closeTray(page);
 const r=await page.evaluate(()=>{const r=map.getBoundingClientRect();return {x:r.left+r.width*.5,y:r.top+r.height*.55};}); await page.mouse.click(r.x,r.y); await s(500);
 check('A tap fills the tile card',await page.evaluate(()=>!document.querySelector('.fr-bottom').classList.contains('empty')&&/°/.test(probe.innerText)));
 // zoom out to globe and system with the wheel (the tap opened the place tray: nothing over the planet)
 await closeTray(page); await s(150);
 for(let i=0;i<30&&await page.evaluate(()=>__sys().view)!=='system';i++){await page.mouse.move(r.x,r.y);await page.mouse.wheel(0,240);await s(250);}
 check('Wheel zooms out to the solar system',await page.evaluate(()=>__sys().view==='system'));
 await openTray(page,'atlas'); await s(200); /* A-5: the planet card is the Atlas tray's in the solar system */
 check('Planet card shown in system view',await page.evaluate(()=>getComputedStyle(document.getElementById('legend')).display!=='none'&&/planet/i.test(legend.innerText)));
 await closeTray(page); await s(150);
 for(let i=0;i<40&&await page.evaluate(()=>__sys().view)!=='surface';i++){await page.mouse.wheel(0,-240);await s(250);}
 check('Wheel zooms back to the map',await page.evaluate(()=>__sys().view==='surface'));
 // banners
 /* duet-R76 (CLAUDE-R485): since DESIGN-002 desktop (386ab9c0, merged at feb4711f) a passive world update at desktop size goes
    straight to the Journal and raises no banner; the phone still shows the banner. Each size is held to its own rule. */
 const deskB=await page.evaluate(()=>!matchMedia('(max-width: 520px), (max-height: 520px)').matches&&innerWidth>=900);
 await page.evaluate(()=>__planet.impact(5000,{size:1,speed:1,icy:true})); let seenB=false; for(let i=0;i<20&&!seenB;i++){await s(500); seenB=await page.evaluate(d=>d?(window.__journal().entries.some(e=>/comet/.test(e.text))&&![...document.querySelectorAll('.fr-banner')].some(b=>/comet/.test(b.textContent))):[...document.querySelectorAll('.fr-banner')].some(b=>/comet/.test(b.textContent)),deskB);}
 check(deskB?'An impact goes to the Journal, not a banner (desktop)':'An impact shows a banner',seenB);
 check('No sideways scroll',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&scrollY===0));
 await page.screenshot({path:'/tmp/b45.png'}); log(pass+' passed, '+fail+' failed');};
