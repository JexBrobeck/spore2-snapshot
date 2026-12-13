module.exports=async(page,log)=>{
  let passed=0, failed=0;
  const check=(name,ok,d='')=>{ok?passed++:failed++;log(ok?'PASS':'FAIL',name,JSON.stringify(d));};
  const wait=ms=>page.waitForTimeout(ms);
  await page.waitForFunction(()=>window.__lsShell&&window.__planet);
  const click=async (sel,trial=false)=>{
    try{await page.locator(sel).first().click({trial,timeout:1800});check(sel,true);await wait(220);}
    catch(e){check(sel,false,e.message.slice(0,140));}
  };
  await page.evaluate(async()=>{
    __startScreen.close();
    if(!document.querySelector('#welcome').hidden)document.querySelector('#welcomeok').click();
    Saves.apply(await Saves.open(await (await fetch('/tests/fixtures/mature.s2w.txt')).text()),'Design probe');
    if(playing)document.querySelector('#play').click();
    __lsShell.setTray(null);
  });
  await page.waitForTimeout(1000);
  for(const [width,height] of [[430,932],[932,430]]){
    await page.setViewportSize({width,height});await wait(600);
    const view=async v=>{await page.evaluate(v=>document.querySelector('#views [data-v="'+v+'"]').click(),v);await wait(900)};
    await page.evaluate(()=>{if(playing)document.querySelector('#play').click()});
    await view('close');
    await click('.fr-closeplay button');
    check(width+' resumed',await page.evaluate(()=>playing));
    await wait(600);
    const target=await page.evaluate(()=>{
      const c=document.querySelector('#map'),r=c.getBoundingClientRect(),p=__sys().patch;
      const s=c.width/p.W,oy=Math.max(0,(c.height-p.H*s)/2);
      for(const a of p.agents.filter(a=>a.alive)){
        const x=Math.round(r.left+a.x*s*r.width/c.width),y=Math.round(r.top+(a.y*s+oy)*r.height/c.height);
        if(document.elementFromPoint(x,y)===c && a!==p.selected)return {id:a.id,x,y};
      }
    });
    check('exposed animal '+width,!!target,target);
    if(target){
    await page.touchscreen.tap(target.x,target.y);await page.waitForTimeout(850);
    const result=await page.evaluate(()=>({id:__sys().patch.selected?.id,tray:__lsShell.openName(),label:document.querySelector('.ls-field-button').textContent}));
    check('selection by id '+width,result.id===target.id && !result.tray,result);

    }
    await view('cells');
    for(const frac of [.36,.64]){
      const r=await page.locator('#map').boundingBox();
      await page.touchscreen.tap(Math.round(r.x+r.width*frac),Math.round(r.y+r.height/2));await wait(300);
      const m=await page.evaluate(()=>({x:__stage.mark?.x/__stage.W,tray:__lsShell.openName()}));
      check(width+' steer '+frac,Math.abs(m.x-frac)<.02&&!m.tray,m);
    }
    await click('.ls-field-button');
    const energy=page.locator('#ls-field-panel #cellcard .ebar');
    check(width+' one tap energy',await energy.isVisible()&&await energy.evaluate(e=>{
      const r=e.getBoundingClientRect();return /Energy/.test(e.innerText)&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }));
  }
  return {passed,failed};
};
