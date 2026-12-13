const {chromium}=require('playwright'),url=require('node:url')
;(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage({viewport:{width:620,height:850}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message.slice(0,120)))
 const check=(key,v)=>{console.log(v?'PASS':'FAIL',key);if(!v)process.exitCode=1}
 if(!process.env.STUDIO_ONLY){
 await page.goto(url.pathToFileURL(process.argv[2]).href)
 await page.waitForSelector('fieldset',{timeout:5000})
 const report=await page.evaluate(async()=>{
   const q=s=>document.querySelector(s),pixels=[]
   for(let n=0;n<36;n++){
     const canvas=q('canvas'),c=document.createElement('canvas')
     c.width=canvas.width;c.height=canvas.height
     const ctx=c.getContext('2d');ctx.drawImage(canvas,0,0)
     pixels.push(ctx.getImageData(0,0,c.width,c.height).data.filter((v,i)=>i%4===3&&v>0).length)
     for(const f of document.querySelectorAll('fieldset'))f.querySelector('input[value=Unsure]').click()
     q('form').requestSubmit()
   }
   const rows=await (await fetch(q('a').href)).json()
   return {coverage:new Set(rows.map(r=>[r.i,r.side,r.size].join('/'))).size,min:Math.min(...pixels),unknown:rows.flatMap(r=>r.score).filter(s=>s==='unsure').length}
 })
 console.log('Synthetic only',report)
 check('36 distinct trials',report.coverage===36)
 check('nonempty renders',report.min>20)
 check('uncertainty export',report.unknown===108)
 }
 await page.goto(url.pathToFileURL(process.argv[3]).href)
 await page.waitForSelector('select',{timeout:5000})
 for(const i of [0,1]){
   await page.selectOption('select',{index:i})
   const r=await page.evaluate(async i=>{
     const {models,pose}=await import('specimens'),m=models[i+2],a=m.geometry.attributes.position.array
     pose(m,0);const start=a.slice();pose(m,.1)
     const motion=a.some((v,i)=>v!==start[i])
     const foot=i===0?m.userData.legs.find(l=>l.phase===0).start:0
     const contact=i===0?Math.abs(a[foot]+.1-start[foot])<1e-5:Math.abs(a[2]-start[2])>.01
     pose(m,0)
     return {motion,contact,stable:a.every((v,i)=>v===start[i]&&Number.isFinite(v)),triangles:a.length/9}
   },i)
   console.log(i,r)
   check('pose '+i,r.motion&&r.contact&&r.stable)
   await page.locator('figure').screenshot({path:__dirname+'/'+(i?'swimmer':'walker')+'.png'})
 }
 console.log(errors);check('no page errors',!errors.length)
 }finally{await browser.close()}
})()
