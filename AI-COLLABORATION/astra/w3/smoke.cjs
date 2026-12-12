// Exercise the actual constructor expression without loading a world or running a frame.
const assert=require('node:assert/strict'),vm=require('node:vm')
const {files,manifest,sha}=require('./run.cjs')
const code=files['/browser.js']
assert.deepEqual(manifest,require('./manifest.json'))
assert.equal(sha(JSON.stringify(manifest)),require('./host.json').manifestDigest)
const call=code.match(/^  const probe=window\.probe=.*$/gm)
assert.equal(call.length,1)
function smoke(arm,expr){
  let queries=0,extensions=0
  const gl={bindBuffer(){},getExtension(name){
    assert.equal(name,'EXT_disjoint_timer_query_webgl2')
    extensions++
    return {}
  },createQuery(){queries++;return {}}}
  const context={arm,gl,window:{},performance}
  vm.runInNewContext(code+'\n{const rows=Array(600);'+expr+'}',context)
  assert.equal(typeof context.window.probe.start,'function')
  assert.equal(extensions,arm>=4?1:0)
  assert.equal(queries,arm>=4?32:0)
}
for(const arm of [3,4,5]){
  smoke(arm,call[0])
  assert.throws(()=>smoke(arm,call[0].replace('instruments(gl,arm,rows)','instruments(gl,rows)')),/length/)
  console.log('PASS arm',arm,'constructor and missing-argument reversal')
}
