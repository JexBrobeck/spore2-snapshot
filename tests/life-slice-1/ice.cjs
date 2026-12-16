'use strict';
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const phone=process.argv.includes('phone');
runGame(async page=>{
  const before=await page.evaluate(snapshot);
  const rows=await page.evaluate(async phone=>{
    const T=await import('./vendor/three/three.module.min.js');
    const {createSurface}=await import('./vis3d-surface.js');
    const r=new T.WebGLRenderer({preserveDrawingBuffer:true});
    const w=phone?400:1100,h=phone?820:720;
    r.setSize(w,h);
    const gl=r.getContext(),gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    // Detached controlled tiles. Hold biome, illumination and phase fixed.
    const pair=land=>{
      const src=__planet,N=src.W*src.H;
      const P={...src,elev:new Float32Array(N).fill(land?450:-320),biome:new Uint8Array(N).fill(land?7:0),
        ice:new Float32Array(N),plank:new Float32Array(N),cloud:new Float32Array(N),species:[],fungi:[],animals:[],settlements:[],flow:null};
      const focus=Math.floor(P.H/2)*P.W+Math.floor(P.W/2);
      const snap={planet:P,focus,view:'close',tier:'high',sun:{x:0,y:.3,z:.95}};
      const view=createSurface({shadows:false,layers:[]});
      view.resize(w,h);view.enter(snap,{dist:12,pitch:1.1,yaw:0});
      const sample=value=>{
        P.ice.fill(value);view.frame(snap,.016,snap.sun,1);view.render(r);
        const pixels=new Uint8Array(80*80*4);
        gl.readPixels(w/2-40,h/2-40,80,80,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let luma=0;
        for(let i=0;i<pixels.length;i+=4)luma+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
        return {light:+(luma/6400).toFixed(2),tris:r.info.render.triangles,calls:r.info.render.calls};
      };
      const clear=sample(0),ice=sample(1),thaw=sample(0);
      P.plank.fill(1);const bloom=sample(0);
      P.plank.fill(0);const recovered=sample(0);
      view.dispose();return {clear,ice,thaw,bloom,recovered};
    };
    const results={gpu,land:pair(true),sea:pair(false)};
    r.dispose();return results;
  },phone);
  console.log(JSON.stringify(rows));verifyGPU(rows.gpu);
  assert(rows.sea.bloom.light>rows.sea.clear.light+12);
  assert(Math.abs(rows.land.bloom.light-rows.land.clear.light)<2);
  assert(Math.abs(rows.sea.recovered.light-rows.sea.clear.light)<2);
  assert.equal(rows.sea.bloom.tris,rows.sea.clear.tris);
  for(const {clear,ice,thaw} of [rows.land,rows.sea]){
    assert(ice.light>clear.light+5&&Math.abs(thaw.light-clear.light)<2);
    assert.equal(ice.tris,clear.tris);assert.equal(ice.calls,clear.calls);
  }
  assert.deepEqual(await page.evaluate(snapshot),before);
},{width:phone?400:1100,height:phone?820:720,touch:phone}).then(()=>console.log('PASS ice')).catch(e=>{console.error(e);process.exitCode=1;});
