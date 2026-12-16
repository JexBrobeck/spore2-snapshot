// build 48: the start screen with a custom star system, and the restyled planet card in the system view
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 await s(6500);
 /* The first-run welcome overlay sits above the start screen and swallows its taps, so on a fresh profile the start
    screen's buttons were never clickable. Dismiss the welcome first (every other page test does), then test the start
    screen it was hiding. */
 await page.evaluate(()=>{const w=document.getElementById('welcomeok');if(w&&!document.getElementById('welcome').hidden)w.click();});
 /* duet-R77 (CLAUDE-R486): the fixed 6.5 s wait above is no longer enough on the qualified runtime: the check failed
    while the very next line, page.fill('#stname'), found the dialog open (Playwright waits for it), so on first launch it
    did open, only later. Same oracle: it must open by itself on the first launch. The probe now waits for it up to 30 s,
    like the fill, and logs when it was seen, so a slow boot stays visible in the log. */
 let firstOk=true; try{ await page.waitForFunction(()=>{const o=document.querySelector('.fr-start');return o&&!o.hidden&&/NEW GAME/.test(o.innerText);},null,{timeout:30000}); }catch(e){ firstOk=false; }
 const firstAt=await page.evaluate(()=>({ms:Math.round(performance.now()),api:!!window.__startScreen,started:localStorage.getItem('spore2.started')}));
 log('NOTE start screen check at '+JSON.stringify(firstAt));
 await page.evaluate(()=>{const w=document.getElementById('welcomeok');if(w&&document.getElementById('welcome')&&!document.getElementById('welcome').hidden)w.click();});
 check('First launch shows the start screen',firstOk,JSON.stringify(firstAt));
 await page.screenshot({path:'/tmp/b48a.png'});
 await page.fill('#stname','Brendan'); await page.click('[data-mode="normal"]'); await page.click('[data-star="custom"]'); await s(100);
 await page.click('[data-slots="1"]'); await s(100);
 await page.selectOption('[data-slot="3"] [data-k="type"]','water'); await page.selectOption('[data-slot="3"] [data-k="size"]','big'); await page.selectOption('[data-slot="1"] [data-k="moons"]','2'); await s(100);
 check('Four orbits, a performance note for a big planet',await page.evaluate(()=>document.querySelectorAll('.fr-slot').length===4&&!!document.querySelector('.fr-perf')));
 await page.screenshot({path:'/tmp/b48b.png'});
 await page.click('[data-act="start"]'); await s(4000);
 const st=await page.evaluate(()=>{const S=__sys();return {n:S.system.bodies.length,home:S.system.home,cur:S.cur,creative:S.creative,homeWater:S.system.bodies[S.system.home].spec.type,moons:S.system.bodies[1].moons.length,big:S.system.bodies[3].size,start:document.querySelector('.fr-start').hidden,player:localStorage.getItem('spore2.player')};});
 check('Start makes the custom system: 4 planets, home is orbit 2 (balanced, water) with 2 moons, orbit 4 big',st.n===4&&st.home===1&&st.cur===1&&st.homeWater==='water'&&st.moons===2&&st.big>1.5&&st.start,JSON.stringify(st));
 check('Normal mode chosen (energy is counted)',st.creative===false&&await page.evaluate(()=>!/∞/.test(hudamt.textContent)),await page.evaluate(()=>hudamt.textContent));
 check('Name kept',st.player==='Brendan');
 // the system view and its card
 await page.evaluate(()=>document.querySelector('#views [data-v="system"]').click()); await s(900);
 const c=await page.evaluate(()=>legend.innerText);
 check('Card: Owned, numbers, life by kingdom',/Owned/.test(c)&&/Axial tilt/.test(c)&&/Coverage of water/.test(c)&&/Nitrogen/.test(c)&&/Creatures/.test(c)&&/Plants/.test(c)&&/Fungi/.test(c),c.replace(/\n/g,' | ').slice(0,200));
 await page.evaluate(() => document.querySelector('[data-sys="next"]').click()); await s(700);
 const c2=await page.evaluate(()=>legend.innerText);
 /* duet-R76 (CLAUDE-R485): since M1-L02 (10378bff, duet-R66) an unclaimed body's card is a preview from its own data. Its
    balance is a climate reading of a built world, so the preview says Not surveyed where the Unbalanced box stood. */
 check('Next planet: Not owned, Not surveyed, claim price under the button',/Not owned/.test(c2)&&/Not surveyed/.test(c2)&&/Claim this planet\s*1,500 energy/.test(c2),c2.replace(/\n/g,' | ').slice(0,160));
 await page.screenshot({path:'/tmp/b48c.png'});
 // a water world from the builder starts wet
 /* duet-R78 (FREEBUFF-R85, T39-F6): Next wraps, so two clicks from orbit 3 land on orbit 1. The probe clicks Next until
    the card shows orbit 4 (bodies[3]), at most once round the system, and says where it is before the claim. */
 const at4=await page.evaluate(()=>{const n=__sys().system.bodies.length;for(let i=0;i<n&&__sys().sel!==3;i++)document.querySelector('[data-sys="next"]').click();return __sys().sel;}); await s(900);
 /* duet-R76 (CLAUDE-R485): browsing no longer builds a world (M1-L02), so the builder is reached the one way a player reaches it, by the claim. */
 const o4=await page.evaluate(async()=>{const S=__sys(),b=S.system.bodies[3],r={sel:S.sel,builtBefore:!!b.planet};if(S.sel!==3||b.planet)return r;window.__grant(1000000);document.querySelector('[data-sys="claim"]').click();await new Promise(z=>setTimeout(z,600));r.claimed=b.claimed===true;r.ocean=b.planet?b.planet.p.ocean:null;return r;});
 check('Orbit 4 (water, unbalanced), once claimed, starts with some sea',at4===3&&o4.sel===3&&!o4.builtBefore&&o4.claimed===true&&o4.ocean>0.2,JSON.stringify(o4));
 // reopening from Game
 await page.evaluate(()=>__sheet('game')); await s(200); await page.click('#newgame'); await s(300);
 check('New game… reopens it',await page.evaluate(()=>!document.querySelector('.fr-start').hidden)); await page.click('[data-act="back"]'); await s(200);
 check('Back closes it',await page.evaluate(()=>document.querySelector('.fr-start').hidden));
 log(pass+' passed, '+fail+' failed');};
