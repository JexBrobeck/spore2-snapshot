'use strict';
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const phone=process.argv.includes('phone');
runGame(async page=>{
  const before=await page.evaluate(snapshot);
  const out=await page.evaluate(async phone=>{
    const T=await import('./vendor/three/three.module.min.js');
    const r=new T.WebGLRenderer(),scene=new T.Scene(),group=new T.Group();
    const cam=new T.PerspectiveCamera(52,1,.1,100);
    cam.position.set(0,4,6);cam.lookAt(0,0,0);scene.add(group,new T.AmbientLight(0xffffff,2.5));
    r.setSize(256,256);
    const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    const sample=()=>{
      r.render(scene,cam);const a=new Uint8Array(256*256*4);
      gl.readPixels(0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;
    };
    const ctx={THREE:T,group,phone,level:'ground',focus:136,
      cellToLocal:(i,j)=>({x:(i-8)*4.89,y:0,z:(j-8)*4.89}),groundY:()=>0};
    const {regionHomes}=await import('./vis3d-region-homes.js');
    const l=regionHomes();ctx.level='region';ctx.P={W:16,H:16,settlements:[{k:136,size:200}],ruins:[]};
    l.build(ctx);const a=sample().filter((v,i)=>i%4===0&&v>0).length;
    ctx.handoff=1;l.frame(ctx);const b=sample().filter((v,i)=>i%4===0&&v>0).length;
    const {calls,triangles}=r.info.render;l.dispose();
    const result={a,b,calls,triangles,ok:a>b&&b>0&&calls===1&&triangles===12&&!group.children.length};
    r.dispose();return {gpu,...result};
  },phone);
  console.log(out);verifyGPU(out.gpu);assert(out.ok);
  assert.deepEqual(await page.evaluate(snapshot),before);
  return out;
},{width:phone?400:1400,height:phone?820:850,touch:phone})
.then(()=>console.log('PASS roofs')).catch(e=>{console.error(e);process.exitCode=1;});
