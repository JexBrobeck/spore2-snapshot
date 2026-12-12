const init=require('./entry.cjs')
module.exports=async(page,log)=>{
  const cdp=await init(page,log), camera=process.env.CAM==='1'
  let passed=0,failed=0
  function check(ok,label,data){ok?passed++:failed++;log(ok?'PASS':'FAIL',label,JSON.stringify(data))}
  const {width:w,height:h}=page.viewportSize(), phone=w<600
  const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([dx,dy],id)=>({id,x:w/2+dx,y:h/2-130+dy}))})
  async function gesture(a,b){
    await touch('touchStart',a)
    for(let i=1;i<=5;i++)await touch('touchMove',a.map((p,j)=>p.map((v,k)=>v+(b[j][k]-v)*i/5)))
    await touch('touchEnd',[])
  }
  for(const name of ['close','cells']){
    await page.evaluate(n=>document.querySelector('#views [data-v="'+n+'"]').click(),name)
    await page.waitForTimeout(800)
    if(camera && phone && name==='close')
      await page.locator('#w9-toggle').click({timeout:5000})
    const stats=await page.evaluate(async n=>{
      const cv=document.querySelector('#map'), P=n==='close'?__patch:__stage
      const g=cv.getContext('2d'),s=cv.width/P.W,oy=(cv.height-s*P.H)/2
      window.rect=()=>{const r=cv.getBoundingClientRect();return [cv.width,cv.height,r.x,r.y,r.width,r.height].map(Math.round)}
      window.project=a=>{const r=cv.getBoundingClientRect();return [r.left+a.x/P.W*r.width,r.top+(oy+s*a.y)*r.height/cv.height]}
      const ms=[],gaps=[]
      let last=0
      for(let i=0;i<32;i++){
        await new Promise(requestAnimationFrame)
        const t=performance.now()
        if(i>1)gaps.push(t-last)
        last=t
        __draw()
        if(i>1) ms.push(performance.now()-t)
      }
      const summary=a=>a.sort((a,b)=>a-b).filter((_,i)=>i===14||i===28).map(x=>+x.toFixed(1))
      const actors=(P.agents||P.cells).filter(a=>a.alive&&!a.mine)
      const span=list=>{
        const ys=list.map(project).filter(([x,y])=>x>=0&&x<innerWidth&&y>=0&&y<innerHeight).map(p=>p[1])
        return ys.length<2?0:+((Math.max(...ys)-Math.min(...ys))/innerHeight).toFixed(3)
      }
      const natural=[span(actors),span([...actors,...P.food,...P.fungi||[]])]
      // Standardised two-subject control, restored before any real input.
      const pair=actors.slice(0,2),saved=pair.map(a=>[a.x,a.y])
      const sample=a=>g.getImageData(Math.round(a.x*s)-6,Math.round(a.y*s+oy)-6,13,13).data
      const base=pair.map((a,i)=>sample({x:P.W/2,y:(i?.94:.06)*P.H}))
      let diff,coverage
      try{
        pair.forEach((a,i)=>{a.x=P.W/2;a.y=(i?.94:.06)*P.H})
        __draw()
        diff=pair.map((a,i)=>sample(a).filter((v,j)=>Math.abs(v-base[i][j])>30).length)
        coverage=span(pair)
      }finally{
        pair.forEach((a,i)=>{[a.x,a.y]=saved[i]})
        __draw()
      }
      return {rect:rect(),natural,diff,coverage,draw:summary(ms),frame:summary(gaps)}
    },name)
    log(name,JSON.stringify(stats))
    if(!phone){
      check(stats.rect.join()==='864,432,0,80,1280,640',name+' desktop',stats.rect)
      continue
    }
    check(stats.natural[1]>=.8,name+' natural scene span',stats.natural)
    check(stats.coverage>=.8&&Math.min(...stats.diff)>10,name+' subject span',stats.coverage)
    if(name==='close'){
      async function tap(label){
        await page.evaluate(()=>{__patch.selected=null;__draw()})
        const a=await page.evaluate(()=>{
          const P=__patch,c=document.querySelector('#map'),g=c.getContext('2d'),s=c.width/P.W,oy=(c.height-P.H*s)/2
          const white=(x,y)=>{
            const d=g.getImageData(Math.round(x)-3,Math.round(y)-3,7,7).data
            let count=0
            for(let i=0;i<d.length;i+=4)if(Math.min(d[i],d[i+1],d[i+2])>190)count++
            return count
          }
          return P.agents.filter(a=>a.alive).map(a=>{
            const [x,y]=project(a), bar=a.y*s-a.r*s*.9-6
            return {id:a.id,x,y,hit:document.elementFromPoint(x,y)===c,yes:white(a.x*s,bar+oy),no:white(a.x*s,bar)}
          })
        })
        const target=a.sort((a,b)=>Math.abs(a.x-w/2)-Math.abs(b.x-w/2)).find(t=>t.hit&&t.yes>=4&&t.no<4)
        if(!target){check(false,label,a);return}
        await page.touchscreen.tap(target.x,target.y)
        const id=await page.evaluate(()=>__patch.selected?.id)
        check(id===target.id,label,{target,id})
      }
      await tap('F3')
      const before=await page.evaluate(()=>[rect(),__patch.selected?.id])
      await gesture([[0,0]],[[45,0]])
      const pan=await page.evaluate(()=>[rect(),__patch.selected?.id])
      check(pan[0][2]>before[0][2]+30&&pan[1]===before[1],'pan holds selection',pan)
      await tap('F3 after pan')
      const id=await page.evaluate(()=>__patch.selected?.id)
      await gesture([[-45,0],[45,0]],[[-55,0],[55,0]])
      const pinch=await page.evaluate(()=>[rect(),__patch.selected?.id])
      check(pinch[0][4]>pan[0][4]*1.15&&pinch[1]===id,'pinch holds selection',pinch)
      await tap('F3 after pinch')
    }else{
      await gesture([[-45,0],[45,0]],[[-36,0],[76,0]])
      await page.touchscreen.tap(w/2+30,h/2+20)
      const dest=await page.evaluate(()=>project({x:__stage.me.tx,y:__stage.me.ty}))
      check(Math.hypot(dest[0]-w/2-30,dest[1]-h/2-20)<2,'cells steering',dest)
    }
  }
  return {passed,failed}
}
