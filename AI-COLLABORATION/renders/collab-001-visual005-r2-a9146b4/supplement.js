const path=require('node:path');
const {waitForBootstrap}=require(path.join(process.env.V5_BOOT,'bootstrap-readiness'));
async function read(page){
  return page.evaluate(()=>{
    const s=Saves.snapshot();
    return {hash:Saves.hash(s),bank:s.bank,mode:s.creative,year:s.year,speed:__speed(),steps:Clock.steps,
      species:__planet.species.length,carry:typeof carry!=='undefined'&&carry!==null,tool,view:__sys().view,probe:document.querySelector('#probe').innerText};
  });
}
async function mapPoint(page){
  return page.evaluate(()=>{
    const c=document.querySelector('#map'),r=c.getBoundingClientRect();
    for(let y=0.52;y<0.85;y+=.04)for(let x=0.25;x<.8;x+=.05){
      const p={clientX:Math.round(r.left+r.width*x),clientY:Math.round(r.top+r.height*y)};
      if(document.elementFromPoint(p.clientX,p.clientY)!==c)continue;
      const k=cellAt(p);if(k>=0&&__planet.elev[k]>0)return [p.clientX,p.clientY];
    }
    return null;
  });
}
module.exports=async(page,log)=>{
 let passed=0,failed=0;
 const check=(name,ok,data)=>{ok?passed++:failed++;log((ok?'PASS ':'FAIL ')+name+' '+JSON.stringify(data));};
 const group=async(name,action)=>{try{await action();}catch(error){check(name,false,{error:String(error)});}};
 await waitForBootstrap(page);
 await page.evaluate(()=>{
   const w=document.querySelector('#welcomeok');if(w&&!document.querySelector('#welcome').hidden)w.click();
   if(playing)document.querySelector('#play').click();
 });
 await group('desktop geometry and breadcrumb',async()=>{
   const details=await page.evaluate(()=>{
     const a=document.querySelector('.fr-atlas-state').getBoundingClientRect(),b=document.querySelector('.fr-time').getBoundingClientRect();
     const c=document.querySelector('#crumbs'),travel=c.querySelector('[data-cr="system"]');
     return {tag:c.tagName,role:c.getAttribute('role'),button:travel.tagName,label:travel.getAttribute('aria-label'),
       overlapX:Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left)),overlapY:Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))};
   });
   check('Atlas and clock rectangles do not intersect',details.overlapX===0||details.overlapY===0,details);
   check('Breadcrumb container exposes a navigation landmark',details.tag==='NAV'||details.role==='navigation',details);
   await page.evaluate(()=>document.activeElement.blur());
   let tabCount=0, focused=false;
   while(tabCount++<140){
     await page.keyboard.press('Tab');
     focused=await page.evaluate(()=>document.activeElement.dataset.cr==='system');
     if(focused)break;
   }
   if(focused)await page.keyboard.press('Enter');
   const state=await page.evaluate(()=>({view:__sys().view,focus:document.activeElement.dataset.cr}));
   check('Tab then Enter travels to Solar system',focused&&state.view==='system'&&!!state.focus,{tabCount,focused,state});
 });
 await group('nonmodal focus',async()=>{
   await page.locator('.fr-icon[data-tab="game"]').click();
   const open=await page.evaluate(()=>({focused:document.activeElement===sheet,modal:sheet.getAttribute('aria-modal'),role:sheet.getAttribute('role')}));
   await page.keyboard.press('Escape');
   const closed=await page.evaluate(()=>({hidden:sheet.hidden,focus:document.activeElement.dataset.tab}));
   check('Game panel is nonmodal and Escape restores icon focus',open.focused&&open.role==='dialog'&&open.modal==='false'&&closed.hidden&&closed.focus==='game',{open,closed});
 });
 await group('normal cancellation and two-stage application',async()=>{
   await page.evaluate(()=>{setView('surface');if(creativeMode)document.querySelector('#creative').click();});
   await page.evaluate(()=>{document.querySelector('[data-p="raise"]').click();document.querySelector('#pbuy').click();});
   const before=await read(page);
   await page.evaluate(()=>document.querySelector('#tools [data-tool=raise]').click());
   await page.waitForFunction(()=>window.__atlasArm?.tool==='raise',null,{timeout:5000});
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>window.__atlasArm===null,null,{timeout:5000});
   const after=await read(page);
   check('Normal mode cancels before application without energy or world change',!before.mode&&Number.isFinite(before.bank)&&
     before.bank===after.bank&&before.hash===after.hash&&after.tool==='inspect',{before,after});
   // Exercise the actual map pointer path in a disposable creative-mode world.
   await page.evaluate(()=>{if(!creativeMode)document.querySelector('#creative').click();window.__setTool('design');});
   const start=await read(page),point=await mapPoint(page);
   if(!point)throw Error('No exposed land map point');
   await page.mouse.click(...point);
   const placed=await read(page);
   check('Designer places an actual lineage',placed.species>start.species&&placed.hash!==start.hash,{point,start,placed});
   await page.evaluate(()=>window.__setTool('moveland'));
   const beforeMove=await read(page);
   await page.mouse.click(...point);
   const pickedUp=await read(page);
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>window.__atlasArm===null,null,{timeout:5000});
   const cancelled=await read(page);
   check('Two-stage move clears its carry on Escape',pickedUp.carry&&!cancelled.carry&&cancelled.tool==='inspect',{beforeMove,pickedUp,cancelled,
     rolledBack:cancelled.hash===beforeMove.hash,noSecondChange:cancelled.hash===pickedUp.hash});
 });
 await group('save and resume',async()=>{
   await page.evaluate(()=>{if(playing)document.querySelector('#play').click();document.querySelector('#frdt').click();});
   await page.waitForFunction(()=>window.__atlasState?.deepTime===10);
   const saved=await read(page);
   const capture=await page.evaluate(async()=>{
     const pending=Saves.saveTo('slot1');
     const during=window.__saveHold;
     const states=[];
     const timer=setInterval(()=>{if(__atlasState?.saveHold)states.push(__atlasState.reasons);},30);
     try{return {ok:await pending,during,states:states.slice(0,4),released:!window.__saveHold,roundTrip:window.__lastRoundTrip};}
     finally{clearInterval(timer);}
   });
   check('Real save hold and exact stored-byte readback',capture.ok&&capture.during>0&&capture.released&&capture.roundTrip?.ok,{capture});
   await page.evaluate(()=>{__setSpeed(64);document.querySelector('#play').click();});
   const behind=await page.waitForFunction(()=>window.__atlasState?.behind,null,{timeout:9000}).then(()=>true,()=>false);
   const rail=await page.evaluate(()=>({clock:Clock.reached(),state:__atlasState,meta:document.querySelector('.fr-atlas-mm').textContent}));
   check('Measured behind-speed is shown alongside deep time',behind&&rail.clock.behind&&/behind/.test(rail.meta)&&/deep time/.test(rail.meta),rail);
   await page.evaluate(()=>{if(playing)document.querySelector('#play').click();});
   const changed=await read(page);
   const ok=await page.evaluate(()=>Saves.loadFrom('slot1'));
   const loaded=await read(page);
   check('Load restores saved world, energy and speed after simulated advancement',ok&&changed.hash!==saved.hash&&loaded.hash===saved.hash&&
      loaded.bank===saved.bank&&loaded.speed===saved.speed,{saved,changed,loaded,ok});
   await page.evaluate(()=>document.querySelector('#play').click());
   await page.waitForFunction(steps=>Clock.steps>steps,loaded.steps,{timeout:6000});
   check('Resume advances the clock again',true,await read(page));
 });
 await page.screenshot({path:path.join(__dirname,'followup-'+process.env.W+'x'+process.env.H+'.png')});
 return {passed,failed};
};

