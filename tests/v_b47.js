// build 47: artifact rings and buttons, add-life strip, docked organism card
module.exports=async(page,log)=>{const {openTools}=require('./toolrail.js');const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 /* DIR-D331: a hosted phone run of this suite stopped at a click that waited 30 s and reached zero assertions. A click waits for a
    control that exists but cannot be reached — hidden in a closed tray, covered by a surface, or off-screen at this viewport. Each
    checkpoint below records what the page looked like at the moment of the click, so the next timeout names its cause. Read-only:
    it inspects the page and never moves it. */
 const shape=async(sel)=>page.evaluate(sel=>{const e=sel?document.querySelector(sel):null,o={sel:sel||null,found:!!e};
   if(e){const r=e.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,top=document.elementFromPoint(cx,cy);
     o.box=[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)];o.hidden=!!e.hidden;o.disabled=!!e.disabled;
     o.top=top?(top.id||String(top.className)||top.tagName):null;o.onTop=!!(top&&(top===e||e.contains(top)));}
   o.w=innerWidth;o.h=innerHeight;o.dpr=devicePixelRatio;
   const vv=window.visualViewport;o.vv=vv?{w:Math.round(vv.width),h:Math.round(vv.height),scale:+vv.scale.toFixed(3),ox:Math.round(vv.offsetLeft),oy:Math.round(vv.offsetTop)}:null;
   const v=document.querySelector('#views [aria-pressed="true"]');o.view=v&&v.dataset?v.dataset.v:null;
   o.trays=[...document.querySelectorAll('[data-tray]')].filter(t=>!t.hidden).map(t=>t.dataset.tray);
   o.tools=[...document.querySelectorAll('.fr-tool')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0;}).length;
   o.held=!!window.__saveHold;o.welcome=!!document.getElementById('welcome')&&!document.getElementById('welcome').hidden;return o;},sel);
 const click=async(sel,why)=>{log('CHECKPOINT '+(why||'click')+' '+JSON.stringify(await shape(sel)));
   try{await page.click(sel);}catch(e){log('CLICK FAILED '+sel+' — after: '+JSON.stringify(await shape(sel))+' :: '+String(e&&e.message||e).split('\n')[0]);throw e;}};
 /* coordinate clicks have no selector to inspect, so the checkpoint reports the viewport, the scroll offset and the element the
    point actually answers with: a tap that lands on an overlay is named by what it hit, not by what was meant. */
 const tap=async(x,y,why)=>{log('CHECKPOINT TAP '+(why||'')+' at '+Math.round(x)+','+Math.round(y)+' '+JSON.stringify(await shape(null))+' hit='+JSON.stringify(await page.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return e?(e.id||String(e.className)||e.tagName):null;},[x,y])));await page.mouse.click(x,y);};
 await s(6000);
 /* T29: with Q empty a first visit opens the New game dialog over the stage; a real click on any control timed out
    against it. Dismiss it the way a player does, then carry on with the same steps. */
 const gate = await require('./startgate.js')(page,log);
 check('A player can close the New game card with Back',gate===true,gate===true?undefined:'the Back button could not be clicked');
 await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click(); play.click();});
 log('CHECKPOINT start '+JSON.stringify(await shape(null)));
 // place a heater by the tool, at the middle of the screen (zoom in a bit first so the ring is drawn)
 await page.evaluate(()=>{__zoomStep(2.2);}); await s(900);
 await page.evaluate(()=>{arttype.value='heat';}); await openTools(page,log); await click('.fr-tool[data-ftool="artifact"]','the artifact tool, before the first placement'); await s(150);
 const r=await page.evaluate(()=>{const r=map.getBoundingClientRect();return {x:r.left+r.width*.5,y:r.top+r.height*.45};});
 await tap(r.x,r.y,'place the heater on the map'); await s(400);
 const a1=await page.evaluate(()=>({n:__planet.artifacts.length,sel:!!window.__artSel,box:!document.querySelector('.fr-artbox').hidden,type:window.__artSel&&__artSel.type}));
 check('Setting one down selects it and shows its buttons',a1.n===1&&a1.sel&&a1.box&&a1.type==='heat',JSON.stringify(a1));
 await page.screenshot({path:'/tmp/b47a.png'});
 const h0=await page.evaluate(()=>{const p=__planet,a=p.artifacts[0];return p.artHeat[a.k];});
 await click('.fr-artbox [data-a="dn"]','the down button on the selected artifact'); await s(200);
 const a2=await page.evaluate(()=>{const p=__planet,a=p.artifacts[0];return {type:a.type,h:p.artHeat[a.k]};});
 check('▼ turns the heater into a cooler, and its effect flips',a2.type==='cool'&&h0>0&&a2.h<0,`${h0.toFixed(1)} → ${a2.h.toFixed(1)}`);
 await openTools(page,log); await click('.fr-tool[data-ftool="inspect"]','the inspect tool after the flip');
 /* on a phone the rail and the tool card take the left of the screen (PH-03), so "elsewhere" is found, not assumed:
    a point the map itself answers at, on the far side of the tile from those two surfaces */
 const away=await page.evaluate(()=>{const b=map.getBoundingClientRect();for(const [fx,fy] of [[.78,.72],[.85,.3],[.2,.85]]){const x=b.left+b.width*fx,y=b.top+b.height*fy;const e=document.elementFromPoint(x,y);if(e===map||map.contains(e))return {x,y};}return null;});
 await tap(away?away.x:r.x-70,away?away.y:r.y+120,'tap elsewhere to let go'); await s(300);
 check('Tapping elsewhere lets go',await page.evaluate(()=>!window.__artSel&&document.querySelector('.fr-artbox').hidden));
 await tap(r.x+4,r.y+3,'tap near the artifact with Inspect'); await s(300);
 check('Tapping near it with Inspect selects it again',await page.evaluate(()=>!!window.__artSel));
 await click('.fr-artbox [data-a="rm"]','the bin on the selected artifact'); await s(200);
 check('The bin removes it',await page.evaluate(()=>__planet.artifacts.length===0&&!window.__artSel));
 // add life
 await openTools(page,log); await click('.fr-add','Add life'); await s(200);
 check('Add life opens four cards',await page.evaluate(()=>!document.querySelector('.fr-addstrip').hidden&&document.querySelectorAll('.fr-addcards button').length===4));
 await page.screenshot({path:'/tmp/b47b.png'});
 await click('[data-life="plant"]','the Basic plant card'); await s(400); check('Basic plant opens the editor',await page.evaluate(()=>!document.querySelector('.ed').hidden)); await click('.ed [data-act="go"]','the editor go button'); await s(300);
 const d=await page.evaluate(()=>({k:dking.value,p:dparent.value,go:dgo.getAttribute('aria-pressed'),strip:document.querySelector('.fr-addstrip').hidden}));
 check('Basic plant arms the designer with the most basic plant',d.k==='plant'&&d.p==='0'&&d.go==='true'&&d.strip,JSON.stringify(d));
 const n0=await page.evaluate(()=>__planet.species.length);
 // find a wet shore cell and tap it
 const ok=await page.evaluate(()=>{const p=__planet;let best=-1,bs=0;for(let k=0;k<p.N;k++)if(p.elev[k]>0&&p.elev[k]<300&&p.Tmean[k]>8&&p.rain[k]>bs){bs=p.rain[k];best=k;} __camFly(best,2.2,true); return best;});
 await s(400); const c=await page.evaluate(k=>{const q=__pos(k%__planet.W,(k/__planet.W)|0),r=map.getBoundingClientRect();return {x:r.left+q.x/map.width*r.width,y:r.top+q.y/map.height*r.height};},ok);
 await tap(c.x,c.y,'tap the wet shore to set the plant down'); await s(500);
 check('Tapping a wet shore sets it down',await page.evaluate(n0=>__planet.species.length>n0||/designed|set down|placed/i.test(probe.innerText),n0),await page.evaluate(()=>probe.innerText.slice(0,100)));
 await openTools(page,log); await click('.fr-add','Add life, second time'); await click('[data-life="cells"]','the From cells card'); await s(800);
 check('From cells opens the cell stage',await page.evaluate(()=>__sys().view==='cells'));
 await page.evaluate(()=>document.querySelector('#views [data-v="surface"]').click()); await s(800);
 // organism card docks
 await page.evaluate(()=>{const p=__planet,sp=p.species[0];let k=0,b=0;for(let i=0;i<p.N;i++)if(sp.cover[i]>b){b=sp.cover[i];k=i;} __camFly(k,2.2,true); window.__kk=k;}); await s(300);
 const c2=await page.evaluate(()=>{const k=__kk,q=__pos(k%__planet.W,(k/__planet.W)|0),r=map.getBoundingClientRect();return {x:r.left+q.x/map.width*r.width,y:r.top+q.y/map.height*r.height};});
 await openTools(page,log); await click('.fr-tool[data-ftool="inspect"]','the inspect tool before the organism tap'); await tap(c2.x,c2.y,'tap the organism'); await s(600);
 const chip=await page.$('#probe [data-org]'); log('CHECKPOINT the organism chip '+JSON.stringify(await shape('#probe [data-org]'))); if(chip){await chip.click(); await s(700);}
 /* LAYOUT-SHELL-001 (SPEC-PHONE-LAYOUT-003 A2): on a phone the organism card is the Place tray's content, not a
    card docked at the top right; on a wide screen it still docks exactly where it did. */
 const dock=await page.evaluate(()=>{const o=orgcard,r=o.getBoundingClientRect();return {shown:!o.hidden,inStage:o.parentElement.id==='stage',inPlace:!!o.closest('[data-tray="place"]'),right:innerWidth-r.right,top:r.top,txt:o.innerText.slice(0,60)};});
 check('The organism card shows, docked at the top right or in the Place tray',dock.shown&&(dock.inStage?dock.right<20&&dock.top<260:dock.inPlace)&&dock.txt.length>10,JSON.stringify(dock));
 await page.screenshot({path:'/tmp/b47c.png'});
 log(pass+' passed, '+fail+' failed');};
