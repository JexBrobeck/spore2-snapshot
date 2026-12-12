const init=require('./entry.cjs')
module.exports=async(page,log)=>{
  const cdp=await init(page,log)
  await page.addScriptTag({path:__dirname+'/camera.js'})
  const {width:w,height:h}=page.viewportSize()
  let passed=0,failed=0
  const check=(label,value,details)=>{value?passed++:failed++;log(value?'PASS':'FAIL',label,JSON.stringify(details))}
  async function view(n){
    await page.evaluate(n=>document.querySelector('#views [data-v="'+n+'"]').click(),n)
    await page.waitForTimeout(550)
  }
  async function move(a,b){
    const send=(type,xs)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({id,x,y:h*.68}))})
    await send('touchStart',a)
    for(let i=1;i<=5;i++)await send('touchMove',a.map((v,j)=>v+(b[j]-v)*i/5))
    await send('touchEnd',[])
  }
  const read=()=>page.evaluate(()=>{
    const layer=document.querySelector('#w9-camera'),c=document.querySelector('#map')
    const box=c.getBoundingClientRect(),a=__patch?.selected
    const edges=[...layer.querySelectorAll('span')].filter(el=>!el.hidden&&el.getBoundingClientRect().width&&getComputedStyle(el).visibility==='visible').map(el=>el.dataset.edge)
    const back=layer.querySelector('button'),l=layer.querySelector('div'),r=l.getBoundingClientRect()
    const range=document.createRange();range.selectNodeContents(l)
    const fits=[...range.getClientRects()].every(b=>b.left>=0&&b.right<=innerWidth&&b.top>=r.top&&b.bottom<=r.bottom)
    return {edges,button:!back.hidden&&!!back.offsetWidth,id:a?.id,x:a&&box.left+a.x/__patch.W*box.width,
      text:l.innerText,ok:fits&&r.width>0&&r.top>=0&&r.bottom<innerHeight&&l.scrollWidth<=l.clientWidth&&l.scrollHeight<=l.clientHeight&&getComputedStyle(l).transform==='none',width:box.width}
  })
  await view('close')
  const point=await page.evaluate(()=>{
    const P=__patch,r=document.querySelector('#map').getBoundingClientRect()
    const a=P.agents.find(a=>a.id===8)
    return [r.left+a.x/P.W*r.width,r.top+r.height/2+(a.y/P.H-.5)*r.width/2]
  })
  await page.touchscreen.tap(...point)
  await page.evaluate(()=>{
    if(!__patch.selected)throw Error('selection missing')
    __patch.bubbles.push({who:__patch.selected,pair:42,t0:0,ttl:5,text:'Where is the river?',gloss:'Toward the hills'})
    __draw()
  })
  const a=await read()
  check('edges at fit',a.edges.join()==='left,right',a)
  check('speech and gloss',a.ok&&a.text.includes('river')&&a.text.includes('hills'),a)
  await move([w-65],[65])
  const b=await read()
  check('offscreen return offered',b.id===8&&b.x<0&&b.button,b)
  await page.locator('#w9-camera button').tap({timeout:3000})
  const c=await read()
  check('same subject centred',c.id===8&&!c.button&&Math.abs(c.x-w/2)<2,c)
  await move([w/2-40,w/2+40],[w/2-110,w/2+110])
  const d=await read()
  check('zoom labels upright',d.width>a.width*1.95&&d.ok&&d.text===a.text,d)
  check('vertical crop cues',d.edges.includes('top')&&d.edges.includes('bottom'),d)
  for(let i=0;i<6;i++)await move([65],[w-65])
  const e=await read()
  check('edge disappears at boundary',!e.edges.includes('left')&&e.edges.includes('right'),e)
  await view('cells')
  const f=await read()
  check('Cells light label',f.ok&&f.text==='light ↑',f)
  const toggle=page.locator('#w9-toggle')
  await toggle.tap({timeout:3000})
  check('picture fill selectable',await page.evaluate(()=>!document.querySelector('#w9-camera')&&!document.querySelector('#map').style.transform),'fill')
  await toggle.tap({timeout:3000})
  check('crop restored',(await read()).width>w*3,'crop')
  await page.waitForTimeout(300)
  await view('surface')
  check('removed on exit',await page.locator('#w9-camera').count()===0,'surface')
  return {passed,failed}
}
