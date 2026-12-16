module.exports=async(page,log)=>{
  let passed=0, failed=0;
  const check=(name,ok,d='')=>{ok?passed++:failed++;log(ok?'PASS':'FAIL',name,JSON.stringify(d));};
  const wait=ms=>page.waitForTimeout(ms);
  await page.waitForFunction(()=>window.__lsShell&&window.__planet);
  /* T29: with Q empty a first visit opens the New game dialog over the stage, so every click landed on the dialog.
     Dismiss it the way a player does, then run the same checks on the same world. */
  const gate=await require('./startgate.js')(page,log);
  /* duet-R66 finding T29-GATE-F1: the helper must earn its result, never hide a door a player could not use */
  check('A player can close the New game dialog with Back',gate===true,gate===true?undefined:String(gate));
  const click=async (sel,trial=false)=>{
    try{await page.locator(sel).first().click({trial,timeout:1800});check(sel,true);await wait(220);}
    catch(e){check(sel,false,e.message.slice(0,140));}
  };
  for(const [width,height] of [[430,932],[932,430],[1400,850]]){
    await page.setViewportSize({width,height});await wait(600);
    const phone=width<1000;
    const hint=await page.evaluate(()=>firstHint('Life is still in the sea.'));
    check(width+' sea-only hint',hint.includes('Deep time to 1 million')&&hint.includes('Open Time')===phone,hint);
    if(width===430)await click('#welcomeok');
    await page.evaluate(()=>{__lsShell.setTray(null);if(playing)document.querySelector('#play').click()});
    if(phone)for(const n of ['journal','experiment','time']){
      await click('[data-dock="'+n+'"]');
      check(width+' '+n,await page.evaluate(n=>__lsShell.openName()===n,n));
      if(n!=='time')await page.evaluate(()=>__lsShell.setTray(null));
    }
    await click('#play');
    check(width+' play',await page.evaluate(()=>playing));
    await click('#frdt',true);
    await page.evaluate(()=>__lsShell.setTray(null));
    await click(phone?'[data-dock="atlas"]':'.fr-icon[data-tab="game"]');
    await click('#views [data-v="close"]',true);
    await page.evaluate(()=>__lsShell.setTray(null));
  }
  return {passed,failed};
};
