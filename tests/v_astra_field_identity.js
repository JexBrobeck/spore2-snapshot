module.exports = async (page,log) => {
  let passed=0,failed=0;
  const check=(name,ok,detail='')=>{if(ok)passed++;else failed++;log(ok?'PASS':'FAIL',name,JSON.stringify(detail));};
  const ready=()=>page.waitForFunction(()=>window.__planet&&window.__startScreen&&window.__lsShell&&window.__save&&window.Saves);
  await ready();
  await page.evaluate(async()=>{
    __startScreen.close();
    if(!document.querySelector('#welcome').hidden)document.querySelector('#welcomeok').click();
    Saves.apply(await Saves.open(await (await fetch('/tests/fixtures/mature.s2w.txt')).text()),'Design probe');
    if(playing)document.querySelector('#play').click();
    __lsShell.setTray(null);
  });
  await page.waitForTimeout(1000);
  const parent=()=>page.evaluate(()=>document.querySelector('#legend').parentElement.id);
  check('desktop boot',await parent()==='stage');
  await page.evaluate(()=>document.querySelector('#views [data-v="close"]').click());
  for(const [width,height] of [[390,844],[844,390]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(900);
    const target=await page.evaluate(()=>{
      const c=document.querySelector('#map'),r=c.getBoundingClientRect(),p=__sys().patch;
      const s=c.width/p.W,oy=Math.max(0,(c.height-p.H*s)/2);
      for(const a of p.agents.filter(a=>a.alive)){
        const x=Math.round(r.left+a.x*s*r.width/c.width),y=Math.round(r.top+(a.y*s+oy)*r.height/c.height);
        if(document.elementFromPoint(x,y)===c && a!==p.selected)return {id:a.id,x,y};
      }
    });
    check('exposed animal '+width,!!target,target);
    if(!target)continue;
    await page.touchscreen.tap(target.x,target.y);await page.waitForTimeout(850);
    const result=await page.evaluate(()=>({id:__sys().patch.selected?.id,tray:__lsShell.openName(),label:document.querySelector('.ls-field-button').textContent}));
    check('selection by id '+width,result.id===target.id && !result.tray,result);
    await page.locator('.ls-field-button').click({timeout:3000});
    check('selected animal card '+width,await page.evaluate(()=>document.querySelector('#ls-field-panel #agent').innerText.includes('Age ')));
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(800);
  const end=await parent();
  check('desktop with Close-up still active',end==='stage',end);
  return {passed,failed};
};
