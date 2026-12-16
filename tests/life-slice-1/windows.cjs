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
    const {lightWindows}=await import('./vis3d-windows.js');
    const g=new T.PlaneGeometry(3,2).toNonIndexed();
    g.setAttribute('occupiedPane',new T.BufferAttribute(new Uint8Array([1,1,1,0,0,0]),1));
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0x101010}));
    m.userData.layer='settlements';group.add(m);
    const P={W:1,H:1,cloud:[0]};
    const take=z=>{lightWindows(group,P,0,{x:0,y:0,z});return sample();};
    const day=take(1),night=take(-1),back=take(1);
    let lit=0,dark=0;
    for(let i=0;i<night.length;i+=4){
      if(night[i]>day[i]+90)lit++;
      if(night[i]===day[i]&&day[i]>0)dark++;
    }
    const result={lit,dark,ok:lit>100&&dark>100&&day.every((x,i)=>back[i]===x)};
    g.dispose();m.material.dispose();
    r.dispose();return {gpu,...result};
  },phone);
  console.log(out);verifyGPU(out.gpu);assert(out.ok);
  assert.deepEqual(await page.evaluate(snapshot),before);
  return out;
},{width:phone?400:1400,height:phone?820:850,touch:phone})
.then(()=>console.log('PASS windows')).catch(e=>{console.error(e);process.exitCode=1;});
