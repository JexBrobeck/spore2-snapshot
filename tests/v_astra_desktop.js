module.exports=async(page,log)=>{
  let passed=0, failed=0;
  const check=(name,ok,d='')=>{ok?passed++:failed++;log(ok?'PASS':'FAIL',name,JSON.stringify(d));};
  const wait=ms=>page.waitForTimeout(ms);
  await page.waitForFunction(()=>window.__lsShell&&window.__planet);
  const click=async (sel,trial=false)=>{
    try{await page.locator(sel).first().click({trial,timeout:1800});check(sel,true);await wait(220);}
    catch(e){check(sel,false,e.message.slice(0,140));}
  };
  await click('#welcomeok');
  await page.addStyleTag({content:'#stage #advice.fr-advice #advicetext,#stage #advice.fr-advice button {font-size:21px!important;line-height:1.35!important}'});
  for(const [width,height] of [[1400,850],[1280,800]]){
    await page.setViewportSize({width,height});await wait(700);
    await page.evaluate(w=>__banner('Journal control '+w,'cool',null,true),width);
    const why=page.locator('.fr-advice-why'), journal=page.locator('.desk-notes');
    const text=await page.locator('#advicetext').boundingBox(), b=await why.boundingBox();
    check(width+' separate columns',text&&b&&text.x+text.width<=b.x&&text.height>0,{text,b});
    check(width+' world and planet',await page.evaluate(()=>document.querySelector('.fr-status h1').innerText.includes('World status')&&getComputedStyle(document.querySelector('[data-cr="planet"]'),'::before').content.includes('Planet')));
    check(width+' quiet map',!await page.getByText('Journal control '+width,{exact:true}).first().isVisible());
    await why.focus();await page.keyboard.press('Tab');
    check(width+' Why to Journal',await journal.evaluate(e=>e===document.activeElement));
    await page.keyboard.press('Enter');await wait(200);
    check(width+' retained notice',await page.evaluate(w=>document.querySelector('#desk-history')?.matches(':popover-open')&&document.querySelector('#desk-history').innerText.includes('Journal control '+w),width));
    await page.keyboard.press('Escape');await wait(100);
    check(width+' focus return',await journal.evaluate(e=>e===document.activeElement));
  }
  await page.setViewportSize({width:1400,height:850});
  await page.evaluate(()=>__editor.open());
  await click('.ed-foot [data-act="go"]');
  const prompt=page.locator('.fr-banner.in').filter({hasText:'to set it down'});
  await prompt.waitFor({state:'visible',timeout:9000}).catch(()=>{});
  check('placement armed with visible prompt',await prompt.isVisible()&&await page.locator('#dgo').getAttribute('aria-pressed')==='true');
  return {passed,failed};
};
