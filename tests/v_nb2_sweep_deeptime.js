// T31 sweep, NB2-SWEEP-2: the first trip into deep time, as the Next card tells a player to take it. Load with Q empty
// (a first visit), dismiss the welcome card, start the game from the New game dialog, press play, then tap Deep time
// until it reads 1 million and let it run. The phone keeps the clock in the Time tray, so the tray is opened first, as
// the hint says. Checks: four settings with no dead step, 1 million reached, the world year moves, the geological total
// climbs, the per-minute readout is filled, and nothing that is on screen is covered by something else.
module.exports=async(page,log)=>{
  const s=ms=>new Promise(r=>setTimeout(r,ms));
  let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
  await page.waitForFunction(()=>window.__lsShell&&window.__planet);
  await s(700);
  const wok=await page.evaluate(()=>{const w=document.getElementById('welcomeok');return !!w&&!document.getElementById('welcome').hidden;});
  if(wok){ try{ await page.click('#welcomeok',{timeout:3000}); }catch(e){ await page.evaluate(()=>document.getElementById('welcomeok').click()); } await s(250); }
  const startOpen=await page.evaluate(()=>{const o=document.querySelector('#stage .fr-start');return !!o&&!o.hidden;});
  if(startOpen){ await page.click('.fr-startcard [data-act="start"]',{timeout:4000}); await s(2500); }
  else await require('./startgate.js')(page,log);
  const read=()=>page.evaluate(()=>({year:Math.round(__planet.year),geo:Math.round(__planet.geoYears||0),
    playing:document.getElementById('play').getAttribute('aria-pressed'),
    dt:document.getElementById('frdt').textContent.replace(/\s+/g,' ').trim(),
    rate:(document.querySelector('.fr-rate')||{}).textContent||'',
    totals:((document.querySelector('.ls-clock-totals')||{}).textContent||'').replace(/\s+/g,' ')||''}));
  const visible=sel=>page.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0;},sel);
  const reach=sel=>page.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return {sel,found:false};const r=e.getBoundingClientRect();
    if(!r.width||!r.height)return {sel,found:true,zero:true};const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return {sel,found:true,ok:!!(t&&(t===e||e.contains(t))),top:t?(t.id||String(t.className)||t.tagName):null};},sel);
  check('The New game dialog is gone and the game is up',!(await page.evaluate(()=>{const o=document.querySelector('#stage .fr-start');return !!o&&!o.hidden;})));

  let st=await read(); log('STATE at the start '+JSON.stringify(st));
  if(st.playing!=='true'){ try{ await page.click('#play',{timeout:3000}); }catch(e){ await page.evaluate(()=>document.getElementById('play').click()); } await s(800); }
  if(!(await visible('#frdt'))){ log('NOTE the clock is folded and Deep time is not on screen; opening the Time tray'); await page.click('[data-dock="time"]',{timeout:3000}); await s(600); }
  const labels=[];
  for(let i=0;i<4;i++){
    const r=await reach('#frdt'); log('NOTE deep-time tap '+(i+1)+' '+JSON.stringify(r));
    if(!r.ok){ check('Deep time is tappable on tap '+(i+1),false,JSON.stringify(r)); break; }
    await page.click('#frdt',{timeout:3000}); await s(700);
    labels.push((await read()).dt); log('NOTE deep time now: '+labels[labels.length-1]);
  }
  check('Deep time walks four settings with no dead step',new Set(labels).size===4,JSON.stringify(labels));
  check('Deep time reaches 1 million years a step',/1 million/.test(labels[labels.length-1]||''),labels[labels.length-1]);
  if(await visible('[data-x="64"]')){ await page.click('[data-x="64"]',{timeout:3000}); log('NOTE speed set to x64 with the button'); }
  else { await page.evaluate(()=>window.__setSpeed&&__setSpeed(64)); log('NOTE speed set to x64 with __setSpeed (the menu is behind the tray)'); }
  const y0=(await read()).year, g0=(await read()).geo;
  await s(20000);
  st=await read(); log('STATE after 20 s at 1 million, x64 '+JSON.stringify(st));
  check('The world year moves under deep time',st.year>y0,`${y0} → ${st.year}`);
  check('The geological total climbs under deep time',st.geo>g0,`${g0} → ${st.geo}`);
  check('The clock readout shows the rate reached',st.rate.length>0,st.rate);
  if(await visible('.ls-clock-totals')) check('The clock totals line shows the elapsed geological time',/Geological time elapsed/.test(st.totals),st.totals);
  for(const sel of ['#play','#frdt']){ const r=await reach(sel); check(sel+' stays on screen and uncovered',r.ok===true,JSON.stringify(r)); }
  log(pass+' passed, '+fail+' failed');
};
