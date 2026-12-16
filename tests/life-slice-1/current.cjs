'use strict';
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const phone=process.argv.includes('phone');
runGame(async page=>{
  const before=await page.evaluate(snapshot);
  await page.click('#find-life');
  await page.waitForFunction(()=>window.__vis3d.surfaceInfo()?.rivers);
  const out=await page.evaluate(async()=>{
    const T=await import('./vendor/three/three.module.min.js');
    const {groundRivers}=await import('./vis3d-current.js');
    const P={W:16,H:16,flow:new Float32Array(256),elev:new Float32Array(256),down:new Int32Array(256)};
    P.flow[136]=90000;P.elev[136]=300;P.elev[137]=-10;P.down[136]=137;
    const scene=new T.Scene(),group=new T.Group(),cam=new T.OrthographicCamera(-2,2,.6,-.6,.01,20);
    scene.add(group,new T.AmbientLight(0xffffff,3));cam.position.set(0,6,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);
    const layer=groundRivers(),ctx={THREE:T,P,level:'ground',group,focus:136,
      cellToLocal:(i,j)=>({x:4*(i-8)-2,y:i===8?.7:.032,z:4*(j-8)})};
    layer.build(ctx);
    const r=new T.WebGLRenderer();r.setSize(256,96);
    const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    const take=()=>{
      r.render(scene,cam);
      const a=new Uint8Array(256*4);gl.readPixels(0,48,256,1,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;
    };
    const a=take();for(let i=0;i<7;i++)layer.frame(ctx,null,.1);
    const b=take(),result={gpu,moved:b.reduce((n,v,i)=>n+(Math.abs(a[i]-v)>3),0),
      source:a[4],mouth:a[1012],calls:r.info.render.calls,tris:r.info.render.triangles};
    layer.dispose();r.dispose();return result;
  });
  console.log(out);verifyGPU(out.gpu);
  assert(out.moved>60&&out.mouth>out.source+25&&out.calls===1&&out.tris===2);
  await page.click('#sh-out');
  const after=await page.evaluate(snapshot);
  for(const key of ['world','rng','step','clock'])assert.equal(after[key],before[key]);
  return out;
},{width:phone?400:1400,height:phone?820:850,touch:phone})
.then(()=>console.log('PASS current')).catch(e=>{console.error(e);process.exitCode=1;});
