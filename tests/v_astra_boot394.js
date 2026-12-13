module.exports=async(page,log)=>{
  let passed=0, failed=0;
  const check=(name,ok,d='')=>{ok?passed++:failed++;log(ok?'PASS':'FAIL',name,JSON.stringify(d));};
  const wait=ms=>page.waitForTimeout(ms);
  await page.waitForFunction(()=>window.__lsShell&&window.__planet);
  const click=async (sel,trial=false)=>{
    try{await page.locator(sel).first().click({trial,timeout:1800});check(sel,true);await wait(220);}
    catch(e){check(sel,false,e.message.slice(0,140));}
  };
  const ctx=await page.context().browser().newContext({viewport:{width:1400,height:850}});
  const p=await ctx.newPage();
  await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
  await p.addInitScript(()=>{
    const state=window.audit={shown:false,lost:false,started:false,events:0};
    function sample(){
      const form=document.querySelector('.fr-start:not([hidden])');
      if(!form)return;
      state.started=true;
      if(form.querySelector('.fr-resume:not([hidden])'))state.shown=true;
      if(!form.contains(document.activeElement)||document.activeElement.closest('[hidden]'))state.lost=true;
    }
    document.addEventListener('focusin',()=>{state.events++;sample()});
    new MutationObserver(sample).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
    setInterval(sample,16);
  });
  await p.goto(new URL('/',page.url()).href);
  await p.waitForSelector('.fr-start:not([hidden])');
  await p.waitForTimeout(2050);
  const a=await p.evaluate(()=>({...audit,focus:document.activeElement.id,flag:typeof Saves.scanned,held:Saves.holding(),query:location.search}));
  check('fresh form, no nostart',a.started&&!a.query,a);
  check('no recovery flash',!a.shown);
  check('focus in visible form throughout',!a.lost&&a.focus==='stname');
  check('empty store released',!a.held);
  // Isolated UI contract double after the real fresh-context observations.
  await p.evaluate(()=>{
    __startScreen.close();
    window.Saves={...Saves,holding:()=>true,scanned:()=>window.finished===true};
    __startScreen.open();
  });
  check('contract pending',await p.locator('.fr-resume').isHidden());
  await p.evaluate(()=>window.finished=true);await p.waitForTimeout(500);
  check('contract recovery takes focus',await p.evaluate(()=>document.activeElement.dataset.act==='saves'));
  await p.locator('#stname').focus();await p.waitForTimeout(650);
  check('contract no repeated focus',await p.evaluate(()=>document.activeElement.id==='stname'));
  await ctx.close();
  return {passed,failed};
};
