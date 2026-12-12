// Offline only. No browser, replay, timing or collection.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {sha,manifest,files}=require('../run.cjs'),host=require('../host.json')
const names=fs.readdirSync(__dirname).filter(f=>f.endsWith('.json')).sort()
assert.deepEqual(names,['-1_8_1.json','-1_8_2.json','environment.json','incomplete.json'])
const [a,b,env,stop]=names.map(f=>{
  const bytes=fs.readFileSync(path.join(__dirname,f))
  console.log(sha(bytes),f)
  return JSON.parse(bytes)
})
assert.deepEqual(env.manifest,manifest)
assert.equal(sha(JSON.stringify(manifest)),host.manifestDigest)
assert.deepEqual(env.meta,host.meta)
assert.equal(env.pin,host.admission)
for(const key of ['browser','playwright','node','os'])assert.equal(env[key],host[key])
for(const [i,r] of [a,b].entries()){
  assert.deepEqual([r.block,r.n,r.arm,r.replay,r.steps,r.feedback,r.renderer,r.errors,r.rows,r.trace],
    [-1,8,i+1,true,3120,1,host.renderer,[],[],null])
  assert.equal(r.hashes.length,780)
  assert.ok(r.hashes.every(h=>/^[a-f0-9]{16}$/.test(h)))
  assert.equal(r.final,r.hashes.at(-1))
}
assert.deepEqual(a.hashes,b.hashes)
assert.deepEqual(stop.job,{n:8,arm:3,replay:true,block:-1})
assert.equal(stop.verdict,'INCONCLUSIVE')
assert.match(stop.reason,/browser.js:19:38/)
const code=files['/browser.js']
assert.ok(code.includes('function instruments(gl, arm, rows)'))
assert.ok(code.includes('instruments(gl,rows)'))
console.log('A8 arms 1 and 2 identical at 780/780 ordinals, final',a.final)
console.log('INCONCLUSIVE: 2/10 replay pages complete, 0/100 timed cells')
