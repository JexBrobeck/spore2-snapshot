const pw=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const allowed=['open-002.html','lineages.js','wild.js','resources.json','atlas.json','vendor/three/three.module.min.js','grow-world.js','ledger.js','names.js','sim.js','culture.js','language.js','memory.js','tellings.js','wealth.js','works.js','persons.js','disease.js','diplomacy.js','campaign.js','design.js','tools.js','wonders.js','insight.js','omens.js','boats.js','buildings.js','society.js','thought.js']
const server=require('http').createServer((q,r)=>{
 const p=q.url.slice(1)
 if(!allowed.includes(p))return r.writeHead(404).end()
 r.setHeader('Content-Type',p.endsWith('js')?'text/javascript':p.endsWith('json')?'application/json':'text/html')
 r.end(fs.readFileSync(p))
}).listen(0,'127.0.0.1')
async function check(engine,width,height,grow){
 const b=await pw[engine].launch({args:engine==='chromium'?['--enable-unsafe-swiftshader']:[]})
 try{
  const p=await b.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('Stall'))console.log(m.text().slice(0,160))})
  const url=process.argv[2]||'http://127.0.0.1:'+server.address().port+'/open-002.html'
  await p.goto(url)
  if(new URL(url).hostname==='raw.githack.com'&&(await p.title()).startsWith('External Content Notice'))await p.getByText('Open the page',{exact:true}).click()
  await p.waitForSelector('canvas[data-calls]',{timeout:20000})
  assert.equal(await p.textContent('h1'),'Stalek')
  const tap=k=>width<500?p.tap(k):p.click(k)
  await p.waitForTimeout(700)
  const result=await p.evaluate(async()=>{
    window.frameTrace=[]
    await new Promise(resolve=>setTimeout(resolve,4000))
    const data=window.frameTrace;delete window.frameTrace
    function summary(a){a.sort((x,y)=>x-y);return [.5,.95].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(2))}
    return {n:data.length,gap:summary(data.slice(1).map(([t],i)=>t-data[i][0])),submit:summary(data.map(x=>x[1])),calls:data[0][2]}
  })
  console.log(engine,width,result)
  await tap('#details');await tap('[data-k="117"]');assert.equal(await p.textContent('h1'),'Kreamard')
  await tap('#planet')
  await tap('canvas')
  assert((await p.textContent('#climate')).startsWith('Cell '))
  if(process.env.CAPTURE)await p.screenshot({path:'../frameplanet'+width+'.png'})
  await tap('#towns');await tap('#details');assert((await p.textContent('#notes')).includes('stone hoe'));await tap('form button')
  await tap('#next');await tap('#next');await p.selectOption('select','5')
  assert((await p.textContent('#story')).includes('disappears'))
  await tap('#young');await tap('#next');await tap('#info');await tap('form button')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  if(grow){
    await tap('#grow')
    await p.waitForFunction(()=>!document.querySelector('#grow').disabled,null,{timeout:180000})
    console.log(await p.textContent('#seed'),await p.textContent('#year'))
    assert((await p.textContent('#seed')).includes('New world'))
    await p.selectOption('select','148')
    assert.equal(await p.textContent('h1'),'Stalek')
  }
  assert.deepEqual(errors,[]);console.log('PASS',engine,width)
 }finally{await b.close()}
}
;(async()=>{
 for(const args of [['chromium',400,820,false],['chromium',1400,850,!process.env.QUICK],['webkit',390,844,false]]){
  try{await check(...args)}catch(e){console.log(args,e.message.slice(0,350));process.exitCode=1}
 }
})().finally(()=>server.close())


