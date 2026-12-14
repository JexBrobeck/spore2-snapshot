// T31 sweep, NB2-SWEEP-1: the Next card keeps its whole text (frontdoor.css CL-016 lifts its max-height), so on a wide
// screen it is taller than the 56 px the tool rail leaves for it and the rail is drawn over the card's left edge at
// z-index 5 against the card's 4. The card is the first thing a new player reads ("set Deep time to 1 million") and the
// tool rail hides the first letters of three of its lines. This checks the two surfaces stay apart, that the card's
// text can be read whole, and that every tool is still tappable. Steps: load with Q empty, dismiss the welcome card and
// the New game dialog with Back, then measure.
module.exports=async(page,log)=>{
  const s=ms=>new Promise(r=>setTimeout(r,ms));
  let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
  await page.waitForFunction(()=>window.__lsShell&&window.__planet);
  /* the New game dialog is closed at its own door here (T29 keeps the player-path helper); this probe is about the two
     surfaces under it, so it must not depend on another task's file */
  await page.waitForFunction(()=>!!window.__startScreen,{timeout:8000}).catch(()=>{});
  await page.waitForTimeout(300);
  const hadStart=await page.evaluate(()=>{const o=document.querySelector('#stage .fr-start');const open=!!o&&!o.hidden;
    if(open) __startScreen.close(); return open;});
  log('NOTE start dialog was open: '+hadStart+', closed so the card and the rail can be measured');
  const box=sel=>page.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();
    if(r.width===0||r.height===0)return null;return [Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)];},sel);
  /* 700 wide and 900 wide use the base rule (the wide block starts at 900); phones below 521 use their own band rules. */
  for(const [w,h] of [[1400,850],[1200,800],[900,600],[700,900]]){
    await page.setViewportSize({width:w,height:h}); await s(700);
    const card=await box('.fr-advice'), rail=await box('.fr-tools');
    if(!card||!rail){ log('NOTE '+w+'x'+h+': card '+JSON.stringify(card)+', rail '+JSON.stringify(rail)+' — not both on screen, no check'); continue; }
    const apart=card[3]<=rail[1]||card[2]<=rail[0]||rail[2]<=card[0]||rail[3]<=card[1];
    check(w+'x'+h+': the Next card ends above the tool rail',apart,JSON.stringify({card,rail}));
    // the first characters of each line of the card must answer with the card, not with a tool
    const read=await page.evaluate(()=>{const a=document.querySelector('.fr-advice');const r=a.getBoundingClientRect();
      const hits=[];for(let y=r.top+8;y<r.bottom-2;y+=8){const e=document.elementFromPoint(r.left+6,y);
        if(!e)continue;hits.push(e===a||a.contains(e)?'.':(e.id||String(e.className)||e.tagName));}
      const bad=[...new Set(hits.filter(x=>x!=='.'))];return {bad,lines:hits.length};});
    check(w+'x'+h+': every line of the Next card is drawn on the card itself',read.bad.length===0,JSON.stringify(read));
    const tools=await page.evaluate(()=>[...document.querySelectorAll('.fr-tool')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0;})
      .map(b=>{b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        return {t:b.getAttribute('data-ftool'),ok:!!(t&&(t===b||b.contains(t))),top:t?(t.id||String(t.className)||t.tagName):null,y:Math.round(r.top)};}).filter(x=>!x.ok));
    check(w+'x'+h+': every tool is still tappable',tools.length===0,JSON.stringify(tools));
  }
  log(pass+' passed, '+fail+' failed');
};
