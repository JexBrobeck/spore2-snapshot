module.exports = async (page,log) => {
  let passed=0,failed=0;
  const check=(name,ok,detail='')=>{if(ok)passed++;else failed++;log(ok?'PASS':'FAIL',name,JSON.stringify(detail));};
  const ready=()=>page.waitForFunction(()=>window.__planet&&window.__startScreen&&window.__lsShell&&window.__save&&window.Saves);
  await ready();
  await page.waitForFunction(()=>!Saves.holding());
  await page.evaluate(()=>__startScreen.open());
  const act=k=>page.locator('.fr-start [data-act="'+k+'"]');
  check('empty store shows setup without a save claim',await act('start').isVisible() && !(await act('saves').isVisible()));
  await act('start').click({timeout:5000});
  check('normal Start closes setup',await page.locator('.fr-start').isHidden());
  await page.evaluate(async()=>{
    await __save.idb('readwrite',s=>s.put({v:1,bytes:new Uint8Array([1,2,3]),meta:{name:'Autosave',planet:'Ixlo',year:777,when:Date.now()}},'auto'));
  });
  await page.reload();await ready();
  await page.waitForFunction(()=>Saves.holding() && document.querySelector('#savemsg')?.textContent.includes('kept but could not open'));
  await page.evaluate(()=>__startScreen.open());
  await page.waitForFunction(()=>document.querySelector('.fr-resume small').textContent.includes('Ixlo'));
  const state=()=>page.evaluate(async()=>{
    const rec=await __save.idb('readonly',s=>s.get('auto'));
    return {hold:Saves.holding(),bytes:Array.from(rec.bytes),when:rec.meta.when,year:rec.meta.year};
  });
  const before=await state();
  for(const [width,height] of [[430,932],[932,430]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(350);
    const box=await act('saves').boundingBox();
    check('held recovery visible '+width,box && box.y>=0 && box.y+box.height<=height,box);
  }
  await act('start').click({timeout:5000});
  check('confirmation defaults to cancel',await act('cancel').evaluate(b=>b===document.activeElement));
  await act('cancel').click({timeout:5000});
  await page.evaluate(()=>Saves.autosave(''));
  const after=await state();
  check('cancel retains held bytes and timestamp',before.hold && before.year===777 && JSON.stringify(before)===JSON.stringify(after),after);
  await act('saves').click({timeout:5000});
  check('review reaches existing Load',await page.locator('#svslots [data-sv="load"][data-slot="auto"]').isVisible() && (await state()).hold);
  await page.evaluate(()=>__startScreen.open());
  await act('start').click({timeout:5000});await act('replace').click({timeout:5000});
  check('explicit start releases hold',await page.evaluate(()=>!Saves.holding() && document.querySelector('.fr-start').hidden));
  return {passed,failed};
};
