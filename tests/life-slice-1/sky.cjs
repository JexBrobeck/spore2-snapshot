'use strict';
// T56. Exercise actual sky shaders at known solar angles and check the
// running renderer's sun altitude and the paused world's invariants.
const assert=require('node:assert/strict');
const {writeFileSync}=require('node:fs');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const phone=process.argv.includes('phone');
runGame(async page=>{
  const before=await page.evaluate(snapshot);
  await page.click('#find-life');
  await page.waitForFunction(()=>window.__vis3d.surfaceInfo()?.sky);
  const result=await page.evaluate(async phone=>{
    const T=await import('./vendor/three/three.module.min.js');
    const {createSky}=await import('./vis3d-sky.js');
    const scene=new T.Scene(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();
    scene.background=new T.Color();scene.fog=new T.FogExp2();
    const camera=new T.PerspectiveCamera(52,1,.1,180);
    const sky=createSky(scene,sun,hemi);
    const renderer=new T.WebGLRenderer({antialias:!phone,preserveDrawingBuffer:true});
    const w=phone?400:900,h=phone?500:436;
    renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    const captures=[];
    // Cell (0,0) on this one-cell projection has up +Z, south -Y.
    const biome=window.Vis3DSurface.biomeProfile(8);
    camera.lookAt(0,.25,-1);
    for(const altitude of [.3,.018,-.55]){
      sky.update({W:1,H:1},0,{x:0,y:Math.sqrt(1-altitude*altitude),z:altitude},biome);
      renderer.render(scene,camera);
      const bytes=new Uint8Array(4*w*h);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      let mean=0,stars=0,warm=0,white=0;
      for(let i=0;i<bytes.length;i+=4){
        const r=bytes[i],g=bytes[i+1],b=bytes[i+2];
        mean+=(r+g+b)/3;
        if(r>90&&g>110&&b>140)stars++;
        if(r>b+50)warm++;
        if(r>246&&g>246&&b>240)white++;
      }
      captures.push({hemi:hemi.intensity,direct:sun.intensity,mean:mean/(w*h),stars,warm,white,calls:renderer.info.render.calls,
        tris:renderer.info.render.triangles,frame:renderer.domElement.toDataURL()});
    }
    sky.dispose();renderer.render(scene,camera);
    const left=renderer.info.memory.geometries;renderer.dispose();
    return {gpu,captures,left,live:window.__vis3d.surfaceInfo().sky};
  },phone);
  verifyGPU(result.gpu);
  const [day,dusk,night]=result.captures;
  result.captures.forEach((r,i)=>{
    if(process.env.SKY_PREVIEW)writeFileSync(process.env.SKY_PREVIEW+'-'+i+'.png',Buffer.from(r.frame.split(',')[1],'base64'),{flag:'wx'});
    delete r.frame;
  });
  console.log(JSON.stringify(result));
  assert(result.captures.every(r=>r.calls===1&&r.tris===80));
  assert.equal(night.hemi,.65);assert.equal(night.direct,0);assert.equal(day.hemi,1.04);
  assert(day.white>5&&dusk.warm>100&&night.stars>10&&night.mean<day.mean*.35);
  assert(result.left===0&&Math.abs(result.live.altitude)<=1);
  await page.click('#sh-out');
  const after=await page.evaluate(snapshot);
  for(const k of ['world','rng','step','clock'])assert.equal(after[k],before[k]);
  return result;
},{width:phone?400:1400,height:phone?820:850,touch:phone})
.then(()=>console.log('PASS sky and live world')).catch(e=>{console.error(e);process.exitCode=1;});
