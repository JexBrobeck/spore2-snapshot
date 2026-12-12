module.exports = async (page,log) => {
  await page.waitForFunction(()=>window.__sys && window.__save && window.__planet)
  await page.evaluate(async()=>{
    if(!document.querySelector('#welcome').hidden) document.querySelector('#welcomeok').click()
    document.querySelector('#views [data-v="surface"]').click()
    Saves.apply(await Saves.open(await (await fetch('/tests/fixtures/living.s2w.txt')).text()),'W9')
    if(playing) document.querySelector('#play').click()
  })
  await page.waitForTimeout(1400)
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.RATE||4)})
  return cdp
}
if(process.argv[2].endsWith('entry.cjs')){
  const init=module.exports
  module.exports=async(page,log)=>{
    await init(page,log)
    for(const name of ['close','cells']){
      const result=await page.evaluate(async name=>{
        const undo=[], times={}, now=()=>performance.now()
        function wrap(o,k){
          const f=o[k]
          if(typeof f!=='function')return
          undo.push(()=>o[k]=f)
          o[k]=function(...args){
            const t=now()
            try{return new.target?Reflect.construct(f,args):f.apply(this,args)}
            finally{const dt=now()-t,r=times[k] ||= [0,0];r[0]++;r[1]+=dt}
          }
        }
        for(const k of ['openPatch','openCells','draw','drawView','drawPatch','drawCells','patchCard','cellsCard','drawMind','legendCard','drawTrans','drawScale','crumbsBar'])wrap(window,k)
        for(const k of Object.keys(Art))wrap(Art,k)
        wrap(CloseUp,'Patch')

        for(const k of ['addFood','spawn','describe','variants','canEdit'])wrap(Cells.Stage.prototype,k)
        wrap(Cells,'Stage')
        const t=now()
        document.querySelector('#views [data-v="'+name+'"]').click()
        const handler=now()-t
        await new Promise(requestAnimationFrame)
        const raf=now()-t, c=document.querySelector('#map'),g=c.getContext('2d')
        const P=name==='close'?__patch:__stage, a=name==='close'?P.agents.find(a=>a.alive):P.me
        const s=c.width/P.W, y=a.y*s+(c.height-s*P.H)/2
        const start=now(), pixel=[...g.getImageData(a.x*s,y,1,1).data],read=now()-start
        undo.forEach(f=>f())
        for(const pair of Object.values(times))pair[1]=+pair[1].toFixed(2)
        return {name,handler,raf,read,pixel,times,alive:(P.agents||P.cells).filter(a=>a.alive).length,food:P.food.length}
      },name)
      log(JSON.stringify(result))
      await page.waitForTimeout(700)
    }
    return {passed:2,failed:0}
  }
}
