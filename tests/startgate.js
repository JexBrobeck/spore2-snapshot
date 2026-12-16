/* T29: a first visit with no saved profile opens the New game dialog (#stage .fr-start) over the whole stage, and it
   swallows every real click meant for the game behind it. A player closes it with Back, which keeps the world the boot
   gave and leaves a ?nostart run as the control it always was. A probe that runs with Q empty calls this first, then
   clicks the game as it always has.

   Returns true when the dialog is closed, and false when a player could not close it. duet-R66 finding T29-GATE-F1:
   the run still goes on after a scripted close, so everything behind the dialog reports, but the caller turns a false
   into a failed check. A probe must never pass because the helper opened a door the player could not. */
module.exports=async function clearStart(page,log){
  await page.waitForFunction(()=>!!window.__startScreen,{timeout:8000}).catch(()=>{});
  await page.waitForTimeout(250);
  const open=await page.evaluate(()=>{const o=document.querySelector('#stage .fr-start');return !!o&&!o.hidden;});
  if(!open){ if(log) log('NOTE start dialog: not open, nothing to dismiss'); return true; }
  let err=null;
  try{ await page.click('.fr-startcard [data-act="back"]',{timeout:4000}); }
  catch(e){ err=String((e&&e.message)||e).split('\n')[0]; }
  const hidden=await page.evaluate(()=>{const o=document.querySelector('#stage .fr-start');return !o||!!o.hidden;});
  if(err){
    /* the rest of the run still reports, on the same world a player would see, but this is said out loud */
    await page.evaluate(()=>{ if(window.__startScreen&&!document.querySelector('#stage .fr-start').hidden) __startScreen.close(); });
    const closedNow=await page.evaluate(()=>{const o=document.querySelector('#stage .fr-start');return !o||!!o.hidden;});
    if(log) log('NOTE start dialog: Back could not be clicked ('+err+'); closed by script='+closedNow+' so the run still reports, and the caller must fail this');
    return false;
  }
  if(log) log('NOTE start dialog: was open; Back clicked; closed='+hidden);
  return hidden;
};
