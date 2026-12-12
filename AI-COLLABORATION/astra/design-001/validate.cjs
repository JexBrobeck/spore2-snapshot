const fs=require('node:fs'),path=require('node:path')
module.exports=async(page,log)=>{
 const {width:w}=page.viewportSize(),dir=path.join(__dirname,String(w))
 const results=[]
 const check=(key,value)=>{results.push({key,value});log(key,value)}
 await page.emulateMedia({colorScheme:'dark'})
 await page.waitForFunction(()=>window.__startScreen&&window.__sys&&window.__lsShell)
 await page.addStyleTag({path:path.join(__dirname,'study.css')})
 await page.evaluate(async()=>{
   __startScreen.close()
   if(!document.querySelector('#welcome').hidden)document.querySelector('#welcomeok').click()
   document.querySelector('#views [data-v="surface"]').click()
   Saves.apply(await Saves.open(await (await fetch('/tests/fixtures/living.s2w.txt')).text()),'Design review')
   if(playing)document.querySelector('#play').click()
 })
 await page.waitForTimeout(1600)
 const shot=name=>page.screenshot({path:path.join(dir,name+'-verified.png'),scale:'css'})
 if(w===1280){
   await shot('advice')
   check('advice fit',await page.evaluate(()=>{
     const box=document.querySelector('.fr-advice')
     const r=box.getBoundingClientRect(),b=box.querySelector('button').getBoundingClientRect()
     const clear=[r.x+10,r.x+r.width/2,r.right-10].every(x=>[r.y+6,r.bottom-6].every(y=>box.contains(document.elementFromPoint(x,y))))
     return clear&&box.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))&&box.scrollHeight<=box.clientHeight+1&&parseFloat(getComputedStyle(box).paddingRight)>=68
   }))
 }else{
   await page.locator('[data-dock="experiment"]').click()
   const tools=await page.evaluate(()=>{
     const list=[...document.querySelectorAll('.ls-tray .fr-tool')].filter(b=>b.offsetWidth)
     return list.map(b=>{
       b.scrollIntoView({block:'center',behavior:'instant'})
       const r=b.getBoundingClientRect()
       return [b.ariaLabel,r.width>=44&&r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))&&b.scrollWidth<=b.clientWidth+1]
     })
   })
   log('tools',JSON.stringify(tools))
   check('reachable controls',tools.length>0&&tools.every(([k,v])=>k&&v))
   await page.evaluate(()=>__lsShell.setTray(null))
   await page.evaluate(()=>document.querySelector('#views [data-v="close"]').click())
   await page.waitForTimeout(650)
   check(w===430?'pause clears field':'pause visible',await page.evaluate(()=>{
     const r=document.querySelector('#map').getBoundingClientRect(),b=document.querySelector('.fr-closeplay').getBoundingClientRect()
     return b.width>0&&(innerHeight>innerWidth?b.top>=r.top+r.height/2+r.width/4:true)
   }))
 }
 await page.evaluate(()=>{
   Story.showUnrecorded('Goal reached · First life')
   const el=document.querySelector('.st-why')
   el.querySelector('h3').textContent='First life'
   el.querySelector('.st-none').textContent='The world reached this goal. Its record doesn’t say what caused it.'
   el.querySelector('.st-foot').textContent='Open Journal to see which events were recorded around it.'
 })
 await shot('why')
 check('cause stays unknown',await page.evaluate(()=>!__lastWhy.ex.recorded&&__lastWhy.ex.steps.length===0&&!document.querySelector('.st-why').hidden))
 fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(results,null,2)+'\n')
 return {passed:results.filter(r=>r.value).length,failed:results.filter(r=>!r.value).length}
}
