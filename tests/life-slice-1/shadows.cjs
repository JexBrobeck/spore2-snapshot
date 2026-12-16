'use strict';
// T70. Paired fixed-sun close-up render probe. Supply 16 ms to the view
// during measurement to hold the quality path, measure real rAF intervals.
// Exercise the actual adaptive drop separately on the same renderer.
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const phone=process.argv.includes('phone');
runGame(async page=>{
  await page.evaluate(async text=>{
    Saves.apply(await Saves.open(text),'T70');
    if(document.querySelector('#play').getAttribute('aria-pressed')==='true')document.querySelector('#play').click();
    window.__vis3d.disable();
  },require('node:fs').readFileSync(require('node:path').join(__dirname,'../fixtures/mature.s2w.txt'),'utf8'));
  const before=await page.evaluate(snapshot);
  const out=await page.evaluate(async phone=>{
    const T=await import('./vendor/three/three.module.min.js');
    const {createSurface}=await import('./vis3d-surface.js');
    const {createPlantsLayer}=await import('./vis3d-plants-layer.js');
    const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    r.setSize(phone?400:1120,phone?800:720);
    const gl=r.getContext(),gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    const P=window.__planet;
    const focus=P.settlements.filter(s=>s.homes?.length).sort((a,b)=>b.homes.length-a.homes.length)[0].k;
    const lon=((focus%P.W+.5)/P.W)*Math.PI*2-Math.PI;
    const lat=Math.PI*(.5-(Math.floor(focus/P.W)+.5)/P.H);
    const sun={x:.8*Math.sin(lon)*Math.cos(lat)+.6*Math.cos(lon),y:.8*Math.sin(lat),
      z:.8*Math.cos(lon)*Math.cos(lat)-.6*Math.sin(lon)};
    const snap={planet:P,focus,view:'close',tier:'high',sun};
    const pass=async shadows=>{
      const view=createSurface({shadows,layers:[createPlantsLayer()]});
      view.resize(...(phone?[400,800]:[1120,720]));view.enter(snap);
      const times=[];let prev;
      for(let i=0;i<(phone?20:111);i++){
        const now=await new Promise(resolve=>requestAnimationFrame(resolve));
        if(i>20)times.push(now-prev);
        prev=now;view.frame(snap,.016);view.render(r);
      }
      const {shadowSize,plants,triangles,homes}=view.surfaceInfo();
      const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
      gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      view.frame(snap,.042);view.render(r);const dropped=view.surfaceInfo().shadowSize;
      view.dispose();times.sort((a,b)=>a-b);
      const pick=q=>+(times[Math.ceil(times.length*q)-1]||0).toFixed(2);
      return {pixels,shadowSize,plants,houses:homes.houses,triangles,dropped,n:times.length,p50:pick(.5),p95:pick(.95)};
    };
    const a=await pass(false),b=await pass(true);
    const changed=a.pixels.reduce((n,x,i)=>n+(Math.abs(x-b.pixels[i])>4),0);
    delete a.pixels;delete b.pixels;r.dispose();
    return {gpu,focus,a,b,changed};
  },phone);
  console.log(JSON.stringify(out));verifyGPU(out.gpu);
  assert(!out.a.shadowSize&&!out.b.dropped&&out.b.shadowSize===(phone?0:1024));
  assert(phone?!out.changed:out.changed>0);
  assert.deepEqual(await page.evaluate(snapshot),before);
  return out;
},{width:phone?400:1400,height:phone?820:850,touch:phone})
.then(()=>console.log('PASS shadows')).catch(e=>{console.error(e);process.exitCode=1;});
