const fs=require('node:fs'), path=require('node:path'), cp=require('node:child_process')
const {chromium}=require('playwright')
const pin='96621343a88f606a15ce3c67a7aba253ddcc6926'
const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error(a);return s.replace(a,b)}
async function run(file,variants,probe){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
  try{
    for(const [name,make] of Object.entries(variants)){
      const code=make(name==='pin'?cp.execSync('git show '+pin+':'+file,{encoding:'utf8'}):fs.readFileSync(file,'utf8'))
      const page=await browser.newPage()
      const errors=[]
      page.on('pageerror',e=>errors.push(String(e)))
      await page.route('**/*',route=>{
        const key=new URL(route.request().url()).pathname.slice(1)
        if(!key)return route.fulfill({contentType:'text/html',body:'<script src="/vis3d-core.js"></script><script src="/vis3d-surface-core.js"></script>'})
        if(!/^(vis3d[-\w]*|vendor\/three\/three.module.min)\.js$/.test(key))return route.abort()
        return route.fulfill({contentType:'text/javascript',body:key===file?code:fs.readFileSync(key)})
      })
      await page.goto('http://localhost/')
      let report
      try{
        report=await page.evaluate(probe)
        if(errors.length)throw Error(errors.join())
        if(report.pictures)for(const [k,v] of Object.entries(report.pictures)){
          fs.writeFileSync(path.join(__dirname,name+'-'+k+'.png'),Buffer.from(v.split(',')[1],'base64'))
        }
        delete report.pictures
        const failed=Object.keys(report.tests).filter(k=>!report.tests[k])
        console.log(name,Object.keys(report.tests).length-failed.length,'passed',failed.length,'failed',failed)
        if((name==='candidate')===!!failed.length)process.exitCode=1
      }catch(e){report={inconclusive:String(e)};console.error(e);process.exitCode=2}
      fs.writeFileSync(path.join(__dirname,name+'.json'),JSON.stringify({pin,browser:browser.version(),name,...report},null,2)+'\n')
      await page.close()
      if(report.inconclusive)break
    }
  }finally{await browser.close()}
}
const expose=s=>replace(s,'  return api;','  api.spy = {spinGroup,globeScene,renderer,sphereGeo,surfaceMat,cloudMat,release:typeof releaseLights==="function"?releaseLights:null}; return api;')
const mutant=v=>s=>expose(replace(s,'lights.material.dispose();',v))
run('vis3d.js',{pin:expose,candidate:expose,missing:mutant(''),duplicate:mutant('lights.material.dispose(); lights.material.dispose();'),premature:mutant('lights.material.dispose(); surfaceMat.dispose();')},async()=>{
  const {create}=await import('/vis3d.js'),tests={},cycles=[]
  for(let i=0;i<3;i++){
    const api=create(document.createElement('canvas'),{tier:'low'}),s=api.spy
    const gl=s.renderer.getContext()
    function track(obj){
      const counts=[0,0],old=obj.dispose
      obj.addEventListener('dispose',()=>counts[1]++)
      obj.dispose=function(){counts[0]++;return old.call(this)}
      return counts
    }
    const shared=[s.sphereGeo,s.surfaceMat,s.cloudMat].map(track)
    const P={W:8,H:4,biome:new Uint8Array(32),elev:new Float32Array(32),cloud:new Float32Array(32)}
    const seen=[],frames=[]
    let stale=false
    const add=s.spinGroup.add.bind(s.spinGroup)
    s.spinGroup.add=obj=>{
      add(obj)
      if(!obj.isPoints)return
      const rec={obj,g:track(obj.geometry),m:track(obj.material),draws:0}
      obj.onBeforeRender=()=>{rec.draws++;if(rec.g[0]||rec.m[0]||!obj.parent)stale=true}
      seen.push(rec);return s.spinGroup
    }
    function capture(){
      if(gl.isContextLost()||gl.getError())throw Error('GL failure')
      const live=seen.map(({obj},j)=>obj.parent===s.spinGroup&&s.globeScene.getObjectById(obj.id)===obj?j:-1).filter(j=>j>=0)
      frames.push(structuredClone({live,shared,pairs:seen.map(({obj,g,m,draws})=>({g,m,draws,removed:!obj.parent&&!s.globeScene.getObjectById(obj.id)}))}))
    }
    for(const [n,y] of [[0,1],[2,1],[2,1],[3,1],[3,2],[0,2],[1,2]]){
      P.year=y;P.settlements=Array.from({length:n},(_,k)=>({k}))
      api.frame({planet:P,tier:'low'},.016)
      capture()
    }
    api.dispose();capture()
    if(s.release){s.release();s.release()}
    capture()
    if(!seen.length||!seen.some(r=>r.draws))throw Error('missing observation')
    const ids=[[],[0],[0],[1],[2],[],[3],[],[]]
    const check=(k,v)=>tests[i+' '+k]=v
    check('ownership',seen.length===4&&['geometry','material'].every(k=>new Set(seen.map(a=>a.obj[k])).size===4))
    check('no-change',JSON.stringify(frames[1].pairs.map(r=>[r.g,r.m]))===JSON.stringify(frames[2].pairs.map(r=>[r.g,r.m]))&&frames[2].live.join()==='0')
    check('membership',frames.every((f,j)=>String(f.live)===String(ids[j])&&f.pairs.every((r,k)=>r.removed===!ids[j].includes(k))))
    for(const key of ['g','m'])check(key,frames.every((f,j)=>f.pairs.every((r,k)=>r[key].every(v=>v===Number(!ids[j].includes(k))))))
    check('draw',!stale&&seen.every(r=>r.draws>0))
    check('shared',frames.every((f,j)=>f.shared.flat().every(v=>v===Number(j>=7))))
    check('repeat release',!!s.release&&JSON.stringify(frames[7])===JSON.stringify(frames[8])&&!frames[8].live.length)
    cycles.push(frames)
  }
  return {tests,cycles}
})
