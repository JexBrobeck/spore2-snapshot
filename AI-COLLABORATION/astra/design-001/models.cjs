const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright')
const read=p=>fs.readFileSync(path.resolve(__dirname,p),'utf8')
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const three=uri(read('../../../vendor/three/three.module.min.js'))
const models=uri(read('../../../vis3d-models.js').replace('./vendor/three/three.module.min.js','three'))
const forms=uri(read('forms.js').replace('../../../vis3d-models.js','models'))
const html=read('forms.html').replace('../../../vis3d-surface-core.js',()=>uri(read('../../../vis3d-surface-core.js'))).replace('../../../vis3d-models.js','models').replace('./forms.js','forms').replace('<script type="module">',()=>'<script type="importmap">'+JSON.stringify({imports:{three,models,forms}})+'</script><script type="module">')
const out=process.argv[2]
fs.writeFileSync(out,html)
;(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1080,height:800},deviceScaleFactor:1})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message.slice(0,160)))
  await p.goto(require('node:url').pathToFileURL(path.resolve(out)).href)
  if(errors.length)throw Error(errors.join())
  const rows=[]
  for(const [i,name] of ['walker','swimmer','canopy','fungus','settlement'].entries()){
   await p.locator('nav button').nth(i).click({timeout:4000})
   await p.locator('main').screenshot({path:path.join(__dirname,name+'.png')})
   const counts=await p.locator('article:visible output').allTextContents()
   console.log(name,counts)
   const result=await p.evaluate(()=>{
     const angle=document.querySelector('input')
     const series=[]
     for(let a=-180;a<=180;a+=30){
       angle.value=a;angle.dispatchEvent(new Event('input'))
       const edges=[]
       for(const c of document.querySelectorAll('article:not([hidden]) canvas')){
         const gl=c.getContext('webgl2'),u=new Uint8Array(c.width*c.height*4)
         gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,u)
         let pixels=0,edge=0
         for(let j=3;j<u.length;j+=4)if(u[j]>0){
           pixels++
           const k=(j-3)/4,x=k%c.width,y=Math.floor(k/c.width)
           if(!x||!y||x===c.width-1||y===c.height-1)edge++
         }
         edges.push({pixels,edge})
       }
       series.push({a,edges})
     }
     document.querySelector('#reset').click()
     return series
   })
   rows.push({name,counts,result})
   console.log('blank or clipped',result.filter(r=>r.edges.some(e=>!e.pixels||e.edge)).length)
  }
  if(errors.length)throw Error(errors.join())
  fs.writeFileSync(path.join(__dirname,'models.json'),JSON.stringify(rows,null,2)+'\n')
 }finally{await browser.close()}
})()
