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

  await page.evaluate(()=>window.originalLegend=document.querySelector('#legend'));
  for(const v of ['close','surface','cells','surface','close','cells']){
    const home=await page.evaluate(async v=>{
      const start=performance.now();
      document.querySelector('#views [data-v="'+v+'"]').click();
      await new Promise(resolve=>setTimeout(resolve,0));
      const l=document.querySelector('#legend');
      return {ms:performance.now()-start,same:l===window.originalLegend,parent:l.parentElement.id,view:__sys().view};
    },v);
    check('post-hook legend home '+v,home.ms<700&&home.same&&home.view===v&&(home.parent==='ls-field-panel')===(v!=='surface'),home);
    await page.waitForTimeout(700);
    if(v==='surface')continue;
    if(v==='close'){
      const full='Windrunner of the northern marsh';
      await page.evaluate(name=>{
        const p=__sys().patch,a=p.agents.find(a=>a.alive);
        a.sp={...a.sp,name};p.selected=a;
      },full);
      await page.waitForTimeout(950);
      const b=await page.locator('.ls-field-button').evaluate(e=>({
        text:e.textContent,title:e.title,aria:e.getAttribute('aria-label'),w:e.clientWidth,scroll:e.scrollWidth,h:e.getBoundingClientRect().height
      }));
      check('readable name at 390',b.title===full&&b.aria.includes(full)&&b.text==='Windrun…'&&b.w>=132&&b.scroll<=b.w&&b.h>=44,b);
    }
    try{
      await page.locator('.ls-field-button').click({timeout:3000});
      const panel=page.locator('#ls-field-panel');
      check('details opens '+v,await panel.isVisible());
      await page.evaluate(()=>__lsShell.setTray('place'));
      const back=page.locator('.ls-return-details');
      check('place offers return '+v,await panel.isHidden()&&await back.isVisible());
      await back.click({timeout:3000});
      check('returned '+v,await panel.isVisible()&&await page.evaluate(()=>!__lsShell.openName()&&document.activeElement.id==='ls-field-panel'));
    }catch(e){check('interaction '+v,false,e.message.slice(0,300));}
  }
  await page.setViewportSize({width:1280,height:800});
  await page.waitForTimeout(800);
  check('desktop restores original',await page.evaluate(()=>window.originalLegend.parentElement.id==='stage'));
  return {passed,failed};
};
