// temporary negative control for duet-R66 T29-GATE-F1: with the Back button gone, the helper must report false
module.exports=async(page,log)=>{
  await page.waitForFunction(()=>!!window.__startScreen,{timeout:8000}).catch(()=>{});
  await page.waitForTimeout(300);
  const had=await page.evaluate(()=>{const b=document.querySelector('.fr-startcard [data-act="back"]'); if(!b) return false; b.remove(); return true;});
  log('NOTE the Back button was on the card before removal: '+had);
  const r=await require('./startgate.js')(page,log);
  const ok=r===false;
  log((ok?'PASS':'FAIL')+' the helper returns false when a player cannot click Back — '+String(r));
  const closed=await page.evaluate(()=>{const o=document.querySelector('#stage .fr-start');return !o||!!o.hidden;});
  log((closed?'PASS':'FAIL')+' the run still got past the dialog by script — closed='+closed);
  return {passed:(ok?1:0)+(closed?1:0), failed:(ok?0:1)+(closed?0:1)};
};
