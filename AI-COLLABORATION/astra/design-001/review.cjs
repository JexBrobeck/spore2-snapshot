const fs=require('node:fs'),path=require('node:path')
module.exports=async(page,log)=>{
 const {width:w,height:h}=page.viewportSize()
 const dir=path.join(__dirname,String(w))
 fs.mkdirSync(dir,{recursive:true})
 await page.emulateMedia({colorScheme:'dark'})
 await page.waitForFunction(()=>window.__startScreen&&window.__sys&&window.__lsShell)
 const rows=[]
 async function shot(name){
   await capture(name)
   if(!['start','experiment','time','game','close','atlas','surface','why'].includes(name))return
   const css=await page.addStyleTag({path:path.join(__dirname,'study.css')})
   await capture(name+'-study')
   await css.evaluate(el=>el.remove())
 }
 async function capture(name){
   await page.waitForTimeout(500)
   const row=await page.evaluate(()=>{
     const q=k=>document.querySelector(k),stage=q('#stage')
     const box=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)}
     const children=[...stage.children].filter(e=>e.offsetWidth&&e.offsetHeight).map(e=>[e.id||e.className,...box(e)])
     const area=[]
     for(let y=5;y<innerHeight;y+=10)for(let x=5;x<innerWidth;x+=10)area.push(document.elementFromPoint(x,y)?.id==='map')
     const active=[...stage.querySelectorAll('button')].filter(e=>{const [x,y,w,h]=box(e);return w&&h&&e.contains(document.elementFromPoint(x+w/2,y+h/2))})
     return {view:__sys().view,children,mapPct:+(100*area.filter(Boolean).length/area.length).toFixed(1),buttons:active.length,
       tray:window.__lsTray,tool:__sys().tool,time:q('.ls-topl-t')?.innerText,why:q('.st-why:not([hidden])')?.innerText?.slice(0,250)}
   })
   rows.push({name,...row})
   log(name,row.mapPct,row.buttons,row.view)
   await page.screenshot({path:path.join(dir,name+'.png'),scale:'css'})
 }
 await page.evaluate(()=>__startScreen.open())
 await shot('start')
 await page.evaluate(async()=>{
   __startScreen.close()
   if(!document.querySelector('#welcome').hidden)document.querySelector('#welcomeok').click()
   document.querySelector('#views [data-v="surface"]').click()
   Saves.apply(await Saves.open(await (await fetch('/tests/fixtures/living.s2w.txt')).text()),'Design review')
   if(playing)document.querySelector('#play').click()
 })
 await page.waitForTimeout(1300)
 const tray=n=>page.evaluate(n=>__lsShell.setTray(n),n)
 const view=n=>page.evaluate(n=>document.querySelector('#views [data-v="'+n+'"]').click(),n)
 await shot('surface')
 if(w<1000){
   for(const name of ['experiment','atlas','time']){await tray(name);await shot(name)}
   await tray(null)
 }
 await page.evaluate(()=>__sheet('game',true))
 await shot('game')
 await page.evaluate(()=>{__sheet(null);Story.showUnrecorded('Goal reached · First life')})
 await shot('why')
 await page.evaluate(()=>document.querySelector('.st-close')?.click())
 for(const v of ['close','cells']){await view(v);await shot(v)}
 await view('surface')
 if(w<1000){
   await tray('experiment')
   await page.evaluate(()=>document.querySelector('[data-ftool="raise"]').click())
   await tray('time')
   await shot('armed')
   await page.evaluate(()=>document.querySelector('[data-ftool="inspect"]').click())
 }
 await page.evaluate(()=>{if(!playing)document.querySelector('#play').click()})
 for(let i=0;i<4;i++){
   if(await page.evaluate(()=>/1 million/.test(document.querySelector('#frdt').textContent)))break
   await page.evaluate(()=>document.querySelector('#frdt').click())
   await page.waitForTimeout(350)
 }
 await page.waitForFunction(()=>__planet.geoYears>=2e6,null,{timeout:15000}).catch(()=>{})
 await shot('deep')
 log('deep',await page.evaluate(()=>[__planet.geoYears, document.querySelector('.ls-topl-t')?.innerText]))
 fs.writeFileSync(path.join(dir,'observations.json'),JSON.stringify(rows,null,2)+'\n')
 return {passed:rows.length,failed:0}
}
