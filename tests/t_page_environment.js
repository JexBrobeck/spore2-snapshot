const assert=require('node:assert/strict');
const {test}=require('node:test');
const {config,verify,prepare}=require('../tests/page-environment');

test('formal throttle, native and deliberate software configuration',()=>{
  assert.equal(config({PAGE_PROFILE:'formal'}).rate,4);
  assert.equal(config({PAGE_PROFILE:'native'}).rate,1);
  assert.throws(()=>config({PAGE_PROFILE:'formal',CPU:'1'}),/CPU/);
  assert.throws(()=>config({PAGE_PROFILE:'formal',RAF:'60'}),/native/);
  assert.throws(()=>config({PAGE_PROFILE:'native',CHROME_ARGS:'--use-angle=swiftshader'}),/launch/);
  assert.throws(()=>verify({renderer:'SwiftShader'},config({PAGE_PROFILE:'native'})),/software/);
  assert.throws(()=>verify({renderer:'Intel'},config({PAGE_PROFILE:'software'})),/Expected/);
});
test('acknowledged CDP apply and reset, plus failure handling',async()=>{
  const commands=[];
  const browser={};
  const cfg=config({PAGE_PROFILE:'formal'});
  const page={context:()=>({newCDPSession:async()=>({
    send:async(name,args)=>commands.push([name,args.rate]),
    detach:async()=>commands.push('detached')
  })})};
  const attempt=await prepare(browser,page,cfg);
  assert.equal(attempt.applied,4);
  await attempt.reset();
  assert.deepEqual(commands,[['Emulation.setCPUThrottlingRate',4],['Emulation.setCPUThrottlingRate',1],'detached']);
  let detached=false;
  await assert.rejects(prepare(browser,{context:()=>({newCDPSession:async()=>({
    send:async()=>{throw Error('CDP failed');},detach:async()=>{detached=true;}
  })})},cfg),/CDP failed/);
  assert.ok(detached);
});
