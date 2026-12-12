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
const expose=s=>replace(s,'  return api;','  api.peek=()=>({terrain,terrainKey}); return api;')
const mutant=v=>s=>expose(replace(s,'if (!rebuild) p.needsUpdate = true;',v))
run('vis3d-surface.js',{pin:expose,candidate:expose,missing:mutant(''),
  color:mutant('if (!rebuild) {col.needsUpdate=true; return}'),
  replacement:mutant('if (!rebuild) terrain.geometry = g.clone();')},async()=>{
  const T=await import('/vendor/three/three.module.min.js'),S=Vis3DSurface
  const {createSurface}=await import('/vis3d-surface.js')
  const W=144,H=72,N=W*H,K=50*W+70, zeros=()=>new Float32Array(N)
  const planet={W,H,N,p:{seed:11},elev:zeros().fill(800),biome:new Uint8Array(N).fill(8),flow:zeros(),ice:zeros(),
    cloud:zeros(),plantTot:zeros(),Tmean:zeros().fill(12),rain:zeros(),species:[],fungi:[],animals:[]}
  planet.elev[K-1]=1500
  const snap={planet,focus:K,tier:'high',patch:{k:K,agents:[]},sun:{x:.5,y:.8,z:.3},view:'close'}
  const surface=createSurface({tier:'high'})
  surface.enter(snap)
  const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:false})
  const gl=renderer.getContext(),w=640,h=320
  renderer.setSize(w,h,false)
  if(!gl.getBufferSubData)throw Error('need WebGL2')
  const camera=new T.OrthographicCamera(-6,6,3,-3,.1,100)
  camera.position.set(0,1.6,40);camera.lookAt(0,1,0);camera.updateMatrixWorld()
  const scene=new T.Scene(),solid=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide})
  const mesh=new T.Mesh(surface.peek().terrain.geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.frustumCulled=false;scene.add(mesh)
  const ids=new Map(),id=o=>{if(!o)throw Error('no identity');if(!ids.has(o))ids.set(o,ids.size+1);return ids.get(o)}
  let uploads,draws
  for(const k of ['bufferData','bufferSubData','drawElements']){
    const orig=gl[k].bind(gl)
    gl[k]=(...a)=>{
      if(k==='drawElements'){
        const program=gl.getParameter(gl.CURRENT_PROGRAM),loc=gl.getAttribLocation(program,'position')
        if(loc<0)throw Error('no position')
        const buffer=gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)
        draws.push({buffer:id(buffer),vao:id(gl.getParameter(gl.VERTEX_ARRAY_BINDING)),loc,until:uploads.length})
      }else if(a[0]===gl.ARRAY_BUFFER){
        const sub=k==='bufferSubData',src=a[sub?2:1],size=src.BYTES_PER_ELEMENT||1
        const start=sub?a[1]:0,offset=(a[3]||0)*size
        uploads.push({k,buffer:id(gl.getParameter(gl.ARRAY_BUFFER_BINDING)),start,end:start+(a[4]?a[4]*size:(src.byteLength??src)-offset),offset})
      }
      return orig(...a)
    }
  }
  const tests={},trace=[],pictures={}
  let prev,initial
  for(const label of ['initial','A','B','C','D']){
    uploads=[];draws=[]
    planet.elev[K-1]=['B','C'].includes(label)?4500:1500
    surface.frame(snap,.016)
    const {terrain,terrainKey}=surface.peek(),g=terrain.geometry,p=g.attributes.position
    mesh.geometry=g
    scene.overrideMaterial=null;renderer.render(scene,camera)
    scene.overrideMaterial=solid;renderer.render(scene,camera)
    if(draws.length!==2||draws[0].buffer!==draws[1].buffer)throw Error('unobserved binding')
    const buffer=draws[0].buffer, obj=[...ids].find(x=>x[1]===buffer)[0]
    const cpu=p.array.slice(),bytes=new Uint8Array(cpu.buffer),gpu=new Uint8Array(bytes.length)
    gl.bindBuffer(gl.COPY_READ_BUFFER,obj);gl.getBufferSubData(gl.COPY_READ_BUFFER,0,gpu);gl.bindBuffer(gl.COPY_READ_BUFFER,null)
    const pixels=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    if(gl.isContextLost()||gl.getError())throw Error('GL failure')
    pictures[label]=renderer.domElement.toDataURL()
    const win=S.terrainWindow(planet,K,64), key=S.reliefKey(win)
    const project=(arr,i)=>new T.Vector3().fromArray(arr,i).project(camera)
    const changed=[]
    let displacement=0,match=true
    for(let i=0;i<cpu.length;i+=3){
      if(cpu[i+1]!==Math.fround(S.heightAtWorld(win,cpu[i],cpu[i+2])))match=false
      if(prev&&prev.cpu[i+1]!==cpu[i+1]){
        changed.push(i*4)
        const a=project(prev.cpu,i),b=project(cpu,i)
        displacement=Math.max(displacement,Math.hypot((b.x-a.x)*w/2,(b.y-a.y)*h/2))
      }
    }
    const refs=[terrain,g,p,p.array].map(id).concat(buffer,...draws.map(d=>d.vao))
    const writes=uploads.slice(0,draws[0].until).filter(u=>u.buffer===buffer)
    const wrong=bytes.reduce((n,b,i)=>n+Number(gpu[i]!==b),0)
    let diff=0
    if(prev){
      const mask=document.createElement('canvas');mask.width=w;mask.height=h
      const ctx=mask.getContext('2d'),im=ctx.createImageData(w,h)
      for(let i=0;i<w*h;i++)if(pixels[i*4]!==prev.pixels[i*4]){
        diff++
        const j=((h-1-Math.floor(i/w))*w+i%w)*4
        im.data.fill(255,j,j+4)
      }
      ctx.putImageData(im,0,0);pictures[label+'-mask']=mask.toDataURL()
      const update=label==='B'||label==='D',check=(k,v)=>tests[label+' '+k]=v
      check('key',key===terrainKey&&(key!==prev.key)===update)
      check('cpu',match&&(changed.length>0)===update)
      check('retained',String(refs)===String(initial.refs))
      check('version',p.version===prev.version+Number(update))
      check('upload',update?changed.length>0&&changed.every(i=>writes.some(u=>u.start<=i&&u.end>=i+12)):!writes.length)
      check('gpu bytes',wrong===0)
      check('projection',update?displacement>=2:displacement===0)
      check('silhouette',update?diff>=10:diff===0)
      if(label==='D')check('restore',pixels.every((v,i)=>initial.pixels[i]===v)&&cpu.every((v,i)=>initial.cpu[i]===v))
    }else if(wrong||!match||!pixels.some((v,i)=>i%4===0&&v))throw Error('invalid initial')
    trace.push({label,refs,version:p.version,changed,displacement,diff,wrong,uploads,draws})
    prev={cpu,pixels,key,refs,version:p.version};initial ||= prev
  }
  surface.dispose();renderer.dispose()
  return {tests,trace,pictures}
})
