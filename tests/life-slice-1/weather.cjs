'use strict';
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const phone=process.argv.includes('phone');
runGame(async page=>{
  const before=await page.evaluate(snapshot);
  await page.click('#find-life');
  await page.waitForFunction(()=>window.__vis3d.surfaceInfo()?.weather);
  const out=await page.evaluate(async small=>{
    const T=await import('./vendor/three/three.module.min.js');
    const {createSky}=await import('./vis3d-sky.js');
    const {createWeather}=await import('./vis3d-weather.js');
    const scene=new T.Scene(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();
    scene.background=new T.Color();scene.fog=new T.FogExp2();scene.add(sun,hemi);
    const sky=createSky(scene,sun,hemi),weather=createWeather(scene);
    const cam=new T.PerspectiveCamera(52,1,.1,180);
    cam.position.set(0,7,12);cam.lookAt(0,0,0);
    const ground=new T.Mesh(new T.PlaneGeometry(44,44,32,32).rotateX(-Math.PI/2),new T.MeshStandardMaterial());
    scene.add(ground);weather.shade(ground.material);
    const r=new T.WebGLRenderer({preserveDrawingBuffer:true});
    r.setSize(256,256);
    const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    const take=(cloud,rain,t)=>{
      const p={W:1,H:1,cloud:[cloud],rain:[rain]};
      const d=sky.update(p,0,{x:.6,y:0,z:.8},window.Vis3DSurface.biomeProfile(8));
      weather.frame(p,0,small,t,sky,sun,hemi,d);
      r.render(scene,cam);
      const a=new Uint8Array(256*256*4);
      gl.readPixels(0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,a);
      return {a,...r.info.render};
    };
    const clear=take(0,1800,0),dry=take(1,0,0),drift=take(1,0,3),wet=take(1,1800,3),back=take(0,0,3);
    const delta=(a,b)=>a.a.reduce((n,c,i)=>n+(Math.abs(c-b.a[i])>3),0);
    const result={gpu,shadow:delta(dry,drift),rain:delta(drift,wet),restore:delta(clear,back),
      dim:clear.a.at(-3)-dry.a.at(-3),lines:wet.lines,calls:wet.calls-dry.calls};
    weather.dispose();sky.dispose();ground.geometry.dispose();ground.material.dispose();r.dispose();
    return result;
  },phone);
  console.log(out);verifyGPU(out.gpu);
  assert(out.dim>0&&out.shadow>500&&out.rain>10&&!out.restore&&out.calls===1&&out.lines===(phone?192:768));
  await page.click('#sh-out');
  const after=await page.evaluate(snapshot);
  for(const key of ['world','rng','step','clock'])assert.equal(after[key],before[key]);
  return out;
},{width:phone?400:1400,height:phone?820:850,touch:phone})
.then(()=>console.log('PASS weather')).catch(e=>{console.error(e);process.exitCode=1;});
