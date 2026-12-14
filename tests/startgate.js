/* T29: a first visit with no saved profile opens the New game dialog (#stage .fr-start) over the whole stage, and it
   swallows every real click meant for the game behind it. A player closes it with Back, which keeps the world the boot
   gave and leaves a ?nostart run as the control it always was. A probe that runs with Q empty calls this first, then
   clicks the game as it always has. */
module.exports=async function clearStart(page,log){
  await page.waitForFunction(()=>!!window.__startScreen,{timeout:8000}).catch(()=>{});
  await page.waitForTimeout(250);
  const open=await page.evaluate(()=>{const o=document.querySelector('#stage .fr-start');return !!o&&!o.hidden;});
  if(!open){ if(log) log('NOTE start dialog: not open, nothing to dismiss'); return true; }
  let how='', err=null;
  try{ await page.click('.fr-startcard [data-act="back"]',{timeout:4000}); how='Back clicked'; }
  catch(e){ err=String((e&&e.message)||e).split('\n')[0]; }
  if(!how){
    /* a click a player could not make still must not stop the run: close() is the same door the Back button uses */
    await page.evaluate(()=>{ if(window.__startScreen&&!document.querySelector('#stage .fr-start').hidden) __startScreen.close(); });
    how='Back not clickable ('+err+'), closed with __startScreen.close()';
  }
  const now=await page.evaluate(()=>{const o=document.querySelector('#stage .fr-start');return !o||!!o.hidden;});
  if(log) log('NOTE start dialog: was open; '+how+'; closed='+now);
  return now;
};
