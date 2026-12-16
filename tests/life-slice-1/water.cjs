'use strict';
// Independent coastal ramp plus the real planetary shore. One comparison
// changes time only. A second changes terrain depth only.
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const phone=process.argv.includes('phone');
runGame(async page=>{
  const before=await page.evaluate(snapshot);
  await page.click('#find-life');
  await page.waitForFunction(()=>window.__vis3d.surfaceInfo()?.study.instances>0);
  const result=await page.evaluate(async phone=>{
    const T=await import('./vendor/three/three.module.min.js');
    const {createWater}=await import('./vis3d-water.js');
    const renderer=new T.WebGLRenderer({antialias:false}),scene=new T.Scene();
    const camera=new T.OrthographicCamera(-10,10,10,-10,.1,150);
    camera.position.set(0,30,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0);
    renderer.setSize(256,256);
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    const sea=createWater(),sun=new T.DirectionalLight(0xffffff,2.1);
    sun.position.set(7,4,1);
    const win={n:65},floor=(win,x)=>sea.datum-Math.max(0,x+9)*.09;
    const mesh=new T.Mesh(sea.update(win,44,floor,'high',phone),sea.mat);
    mesh.position.y=sea.datum;scene.add(mesh);
    const take=time=>{
      sea.frame(time,[31,111,135],new T.Color(0xdaf1fe),sun,false);
      renderer.render(scene,camera);
      const pixels=new Uint8Array(256*256*4);
      gl.readPixels(0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      return pixels;
    };
    const a=take(1),b=take(2);
    const green=(image,x)=>Array.from({length:256},(_,j)=>image[(j*256+x)*4+1]).reduce((v,n)=>v+n)/256;
    const calls=renderer.info.render.calls,tris=renderer.info.render.triangles;
    mesh.geometry=sea.update({n:65},44,()=>-3,'high',phone);
    const c=take(1);
    scene.remove(mesh);sea.dispose();renderer.render(scene,camera);
    const live=window.__vis3d.info();
    const out={gpu,calls,tris,foam:green(a,3),shallows:green(a,36),deep:green(a,239),
      after:green(c,36),moved:a.reduce((n,v,i)=>n+(Math.abs(v-b[i])>4),0),live:live.triangles,
      remaining:renderer.info.memory.geometries+renderer.info.memory.textures};
    renderer.dispose();return out;
  },phone);
  console.log(result);verifyGPU(result.gpu);
  assert(result.foam>result.shallows&&result.shallows>result.deep&&result.shallows>result.after);
  assert(result.calls===1&&result.tris===(phone?288:968)&&result.moved>100&&result.remaining===0);
  assert(result.live>0&&result.live<=(phone?90000:240000));
  await page.click('#sh-out');
  const after=await page.evaluate(snapshot);
  for(const key of ['world','rng','clock','step'])assert.equal(after[key],before[key]);
  return result;
},{width:phone?400:1400,height:phone?820:850,touch:phone})
.then(()=>console.log('PASS water')).catch(e=>{console.error(e);process.exitCode=1;});
