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
    const {createBoats}=await import('./vis3d-boats.js');
    const fleet=createBoats();
    const boat={form:3,len:25,sail:.9,outrig:1,twin:0,oars:0,power:0,nav:.4};
    ctx.P={W:16,H:16,elev:Array(256).fill(20),settlements:[{k:135,sp:1}],animals:[{id:1,boat}]};
    ctx.P.elev[136]=-300;ctx.cellToLocal=()=>({x:0,y:-.8,z:0});
    fleet.build(ctx);fleet.frame(ctx);const a=sample();ctx.time=1;fleet.frame(ctx);const b=sample();
    const moved=a.reduce((n,v,i)=>n+(Math.abs(v-b[i])>4),0);
    const {calls,triangles}=r.info.render;fleet.dispose();
    const result={moved,calls,triangles,ok:moved>20&&calls===1&&triangles<=32&&!group.children.length};
    r.dispose();return {gpu,...result};
  },phone);
  console.log(out);verifyGPU(out.gpu);assert(out.ok);
  assert.deepEqual(await page.evaluate(snapshot),before);
  return out;
},{width:phone?400:1400,height:phone?820:850,touch:phone})
.then(()=>console.log('PASS boats')).catch(e=>{console.error(e);process.exitCode=1;});
