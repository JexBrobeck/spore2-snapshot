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
  const button=page.locator('.ls-field-button');
  for(const [width,height] of [[430,932],[932,430]]){
    await page.setViewportSize({width,height});
    for(const v of ['close','cells']){
      const tag=v+' '+width;
      await page.evaluate(v=>{
        __lsShell.setTray(null);
        document.querySelector('#views [data-v="'+v+'"]').click();
        if(playing)document.querySelector('#play').click();
      },v);
      await page.waitForTimeout(1000);
      const initial=await page.evaluate(()=>{
        const b=document.querySelector('.ls-field-button'),r=b.getBoundingClientRect();
        return {top:r.top,height:r.height,hit:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
          clear:document.elementFromPoint(innerWidth/2,innerHeight/2)?.id==='map',view:__sys().view};
      });
      check(tag+' dock and center',initial.view===v && initial.hit && initial.height>=44 && initial.clear,initial);
      const count=await page.evaluate(()=>__activations.count);
      await page.touchscreen.tap(Math.round(width*.53),Math.round(height*.51));
      await page.waitForTimeout(800);
      const tapped=await page.evaluate(()=>({view:__sys().view,tray:__lsShell.openName(),count:__activations.count,
        mark:!!window.__stage?.mark,closed:document.querySelector('#ls-field-panel').hidden}));
      check(tag+' tap stays clear',tapped.view===v && !tapped.tray && tapped.closed && (v==='cells'?tapped.mark:tapped.count>count),tapped);
      await button.click({timeout:3000});await page.waitForTimeout(400);
      const open=await page.evaluate(v=>{
        const panel=document.querySelector('#ls-field-panel'),r=panel.getBoundingClientRect();
        const child=panel.querySelector(v==='cells'?'#cellcard':'#agent');
        return {top:r.top,bottom:r.bottom,live:!!child?.offsetHeight,expanded:document.querySelector('.ls-field-button').ariaExpanded,
          clear:document.elementFromPoint(innerWidth*.52,innerHeight*.65)?.id==='map'};
      },v);
      check(tag+' live top card',open.live && open.top>=44 && open.bottom<height*.61 && open.clear && open.expanded==='true',open);
      await page.screenshot({path:'AI-COLLABORATION/astra/overnight/'+v+'-'+width+'.png',scale:'css'});
      await page.keyboard.press('Escape');
      check(tag+' dismiss',await page.locator('#ls-field-panel').isHidden());
    }
  }
  await page.evaluate(()=>document.querySelector('#views [data-v="surface"]').click());
  await page.waitForTimeout(650);
  check('Atlas gets legend back',await page.evaluate(()=>__lsShell.TRAY.atlas.body.contains(document.querySelector('#legend'))));
  await page.setViewportSize({width:1400,height:850});await page.waitForTimeout(500);
  check('desktop restores native legend',await page.evaluate(()=>document.querySelector('#legend').parentElement.id==='stage' && !document.querySelector('.ls-field-button').offsetWidth));
  return {passed,failed};
};
