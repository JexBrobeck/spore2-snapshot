'use strict'
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict')
const {manifest,sha}=require('./run.cjs')
const {chromium}=require('playwright')
const lock=require('./host.json')
function environment(){
  assert.deepEqual(manifest,require('./manifest.json'))
  assert.equal(sha(JSON.stringify(manifest)),lock.manifestDigest)
  assert.equal(os.release(),lock.os)
  assert.equal(process.platform,lock.platform)
  assert.equal(process.version,lock.node)
  assert.equal(require('playwright/package.json').version,lock.playwright)
  assert.equal(sha(fs.readFileSync(chromium.executablePath())),lock.executableSHA256)
}
async function preflight(visible){
  environment()
  const b=await chromium.launch(visible?{headless:false,args:[]}:{channel:'chromium'})
  try{
    assert.equal(b.version(),lock.browser)
    const page=await b.newPage({viewport:{width:960,height:540},deviceScaleFactor:1})
    const renderer=await page.evaluate(()=>{
      const c=document.createElement('canvas')
      c.width=960;c.height=540
      const g=c.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
      if(!g||document.hidden||g.isContextLost())throw Error('unavailable')
      return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    })
    assert.equal(renderer,lock.renderer)
    console.log('PASS',visible?'headed':'headless',b.version(),renderer)
  }finally{await b.close()}
}
function verify(read){
  for(const n of [8,16]){
    let first
    for(let arm=1;arm<=5;arm++){
      const r=read('-1_'+n+'_'+arm)
      assert.deepEqual([r.block,r.n,r.arm,r.replay,r.steps,r.feedback,r.renderer,r.errors],[-1,n,arm,true,3120,1,lock.renderer,[]])
      assert.equal(r.hashes.length,780)
      assert.ok(r.hashes.every(h=>h!=null&&h!==''))
      assert.equal(r.final,r.hashes[779])
      first ||= r.hashes
      assert.deepEqual(r.hashes,first)
    }
  }
}
if(process.argv[2]==='--synthetic'){
  const mock=key=>{
    const [block,n,arm]=key.split('_').map(Number)
    return {block,n,arm,replay:true,steps:3120,feedback:1,renderer:lock.renderer,errors:[],
      hashes:Array.from({length:780},(_,i)=>String(n+i)),final:String(n+779)}
  }
  verify(mock)
  for(const mutation of [r=>r.hashes.pop(),r=>r.hashes[311]='drift',r=>r.final='bad',r=>r.renderer='wrong']){
    assert.throws(()=>verify(key=>{const r=mock(key);if(key==='-1_16_4')mutation(r);return r}))
  }
  console.log('PASS synthetic complete replay plus four rejection tests')
}else if(process.argv[2]==='--verify'&&process.argv[3]){
  const read=k=>JSON.parse(fs.readFileSync(path.join(process.argv[3],k+'.json')))
  const e=read('environment')
  assert.deepEqual(e.manifest,manifest)
  assert.equal(e.browser,lock.browser)
  assert.equal(e.host,'windows')
  assert.equal(e.pin,require('node:child_process').execFileSync('git',['rev-parse','HEAD'],{cwd:__dirname,encoding:'utf8'}).trim())
  assert.deepEqual(e.meta,lock.meta)
  verify(read)
  console.log('PASS ten real replay records')
}else if(['--visible','--headless'].includes(process.argv[2])){
  preflight(process.argv[2]==='--visible').catch(e=>{console.error(e);process.exitCode=1})
}else throw Error('specify --synthetic, --headless, --visible or --verify DIR')
