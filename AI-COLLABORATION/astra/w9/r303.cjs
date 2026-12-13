const init=require('./entry.cjs')
module.exports=async(page,log)=>{
  const cdp=await init(page,log),{width:w,height:h}=page.viewportSize()
  let passed=0,failed=0
  const check=(key,value,details)=>{value?passed++:failed++;log(value?'PASS':'FAIL',key,JSON.stringify(details))}
  async function view(n){
    await page.evaluate(n=>document.querySelector('#views [data-v="'+n+'"]').click(),n)
    await page.waitForFunction(v=>document.querySelector('#stage').dataset.view===v,n)
    await page.waitForTimeout(450)
  }
  async function touch(from,to){
    const send=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({id,x,y}))})
    await send('touchStart',from)
    for(let i=1;i<=6;i++)await send('touchMove',from.map((p,j)=>p.map((v,k)=>v+(to[j][k]-v)*i/6)))
    await send('touchEnd',[])
  }
  const toggle=()=>page.locator('#w9-toggle').click({timeout:4000})
  async function layout(label){
    const data=await page.evaluate(()=>{
      const t=document.querySelector('#w9-toggle'),r=t.getBoundingClientRect()
      const clashes=[...document.querySelectorAll('#stage button,#stage input,#stage select,#stage summary,#stage [role=button]')].filter(e=>{
        if(e===t||!e.offsetWidth||getComputedStyle(e).visibility==='hidden')return false
        const b=e.getBoundingClientRect(),x=(Math.max(b.left,r.left)+Math.min(b.right,r.right))/2,y=(Math.max(b.top,r.top)+Math.min(b.bottom,r.bottom))/2
        return x>b.left&&x<b.right&&x>r.left&&x<r.right&&y>b.top&&y<b.bottom&&y>r.top&&y<r.bottom&&document.elementsFromPoint(x,y).includes(e)
      }).map(e=>e.id||e.textContent.slice(0,30))
      return {clashes,reachable:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===t&&r.height>=44&&r.bottom<=innerHeight}
    })
    check(label,data.reachable&&!data.clashes.length,data)
  }
  await view('close')
  await layout('toggle fill')
  await page.evaluate(()=>{
    const c=document.querySelector('#map'),g=c.getContext('2d')
    const old=window.drawPatch,oldCells=window.drawCells
    window.calls={late:0,lateCells:0,canvas:[],pick:0,cancel:0,lift:0}
    window.lateClose=window.drawPatch=function(){calls.late++;return old()}
    window.lateCells=window.drawCells=function(){calls.lateCells++;return oldCells()}
    const pk=window.pick
    window.pick=function(e){calls.pick++;return pk(e)}
    document.addEventListener('pointercancel',()=>calls.cancel++,true)
    c.addEventListener('pointerup',()=>calls.lift++)
    const text=g.fillText
    g.fillText=function(t,...args){if(String(t).startsWith('canary'))calls.canvas.push(t);return text.call(this,t,...args)}
    for(const name of ['drawTrans','drawScale']){
      const original=window[name]
      window[name]=function(){original();g.fillText('canary-'+name,10,10)}
    }
    const p=__patch,a=p.agents.find(a=>a.id===8)
    p.selected=a
    p.bubbles.push({who:a,pair:101,t0:0,ttl:10,text:'river',gloss:'hills'})
    window.inspectCrop=()=>{
      const r=c.getBoundingClientRect(),v=__sys().view,p=v==='close'?__patch:__stage
      const fh=r.height*c.width/c.height*p.H/p.W,top=r.top+(r.height-fh)/2
      return {v,x:r.x,y:top,right:r.right,bottom:top+fh,inside:r.left<=.1&&r.right>=innerWidth-.1&&top<=.1&&top+fh>=innerHeight-.1,
        picked:p.selected?.id,count:window.__activations?.count,cam:[cam.cx,cam.cy,cam.tcx,cam.tcy],calls:{...calls,canvas:undefined},
        edges:[...document.querySelectorAll('#w9-camera span:not([hidden])')].map(e=>e.dataset.edge)}
    }
  })
  await toggle()
  await layout('toggle crop')
  const read=()=>page.evaluate(()=>inspectCrop())
  const labels=await page.evaluate(()=>{
    calls.canvas=[];__draw()
    return {canvas:calls.canvas,caption:document.querySelector('#w9-camera div').innerText,scale:document.querySelector('#scalebar').textContent,late:calls.late}
  })
  check('late draw hook',labels.late>0,labels.late)
  check('F12 caption isolation',labels.canvas.join()==='canary-drawTrans,canary-drawScale'&&labels.caption.includes('river')&&labels.caption.includes('hills')&&!labels.caption.includes('canary')&&!!labels.scale,labels)
  const start=await read(),y=h*.64
  const mouse=async(x2,y2)=>{await page.mouse.move(w/2,y);await page.mouse.down();await page.mouse.move(x2,y2,{steps:4});await page.mouse.up()}
  await mouse(w/2+60,y)
  const m=await read()
  check('F11 mouse pan',Math.abs(m.x-start.x-60)<1&&String(m.cam)===String(start.cam)&&m.calls.pick===0&&m.picked===8,m)
  await touch([[w/2,y]],[[w/2-80,y]])
  const t=await read()
  check('F16 travel cancellation',t.v==='close'&&t.picked===8&&t.count===start.count&&!t.calls.pick&&!t.calls.lift&&t.calls.cancel>0&&Math.abs(t.x-m.x+80)<1,t)
  await touch([[w/2-32,y],[w/2+32,y]],[[w/2-100,y],[w/2+100,y]])
  const z=await read()
  check('F15 zoom field',z.inside&&z.right-z.x>7*w,z)
  for(const [sx,sy] of [[-1,-1],[1,1],[1,-1],[-1,1]]){
    await mouse(sx*6000,sy*6000)
    const q=await read()
    check('F15 corner '+sx+','+sy,q.inside&&Math.abs(sx<0?q.right-w:q.x)<1&&Math.abs(sy<0?q.bottom-h:q.y)<1&&q.edges.sort().join()===[sx<0?'left':'right',sy<0?'top':'bottom'].sort().join(),q)
  }
  const back=page.locator('#w9-camera button')
  await back.click({timeout:3000})
  const pos=await page.evaluate(()=>{
    const p=__patch,a=p.selected,r=document.querySelector('#map').getBoundingClientRect(),c=document.querySelector('#map')
    const s=c.width/p.W,oy=(c.height-p.H*s)/2
    return [r.left+a.x*s*r.width/c.width,r.top+(a.y*s+oy)*r.height/c.height,p.W,p.H]
  })
  check('F13 Patch centre',Math.hypot(pos[0]-w/2,pos[1]-h/2)<1&&pos[2]===600&&pos[3]===300,pos)
  await toggle()
  check('uninstall hooks',await page.evaluate(()=>drawPatch===lateClose&&drawCells===lateCells),'both')
  await view('cells')
  await toggle()
  await layout('toggle Cells')
  await page.evaluate(()=>{
    const p=__stage,steer=p.steer.bind(p)
    window.targets=[]
    p.steer=(x,y)=>{targets.push([x,y]);steer(x,y)}
  })
  await touch([[w/2,y]],[[w/2+96,y]])
  const cells=await page.evaluate(()=>{
    const p=__stage,c=document.querySelector('#map'),r=c.getBoundingClientRect(),s=c.width/p.W,oy=(c.height-p.H*s)/2
    return {n:targets.length,tx:r.left+p.me.tx*s*r.width/c.width,ty:r.top+(p.me.ty*s+oy)*r.height/c.height,W:p.W,H:p.H,late:calls.lateCells}
  })
  check('Cells steering moves',cells.n===6&&cells.late>0,cells)
  check('F13 Cells coordinates',cells.W===400&&cells.H===200&&Math.hypot(cells.tx-w/2-96,cells.ty-y)<2,cells)
  return {passed,failed}
}
