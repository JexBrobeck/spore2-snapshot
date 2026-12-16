'use strict';
// Test-only projection. T43 owns the live camera. Boot the game, project
// its actual nursery and terrain, then compare submissions and pixels.
const assert=require('node:assert/strict');
const {writeFileSync,readFileSync}=require('node:fs');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const phone=process.argv.includes('phone');
async function probe(page){
  const before=await page.evaluate(snapshot);
  const result=await page.evaluate(async phone=>{
    const T=await import('./vendor/three/three.module.min.js');
    const {createCreatureLayer}=await import('./life/creatures.mjs');
    const P=window.__planet,S=window.Vis3DSurface,H=window.__habitats;
    const state=()=>JSON.stringify(H.snapshot(P)),start=state();
    const focus=H.location(P),i=focus%P.W,j=Math.floor(focus/P.W);
    const group=new T.Group(),scene=new T.Scene(),layer=createCreatureLayer();
    const w=phone?400:1120,h=phone?820:720;
    const camera=new T.PerspectiveCamera(52,w/h,.1,350);
    const renderer=new T.WebGLRenderer({antialias:!phone,preserveDrawingBuffer:true});
    renderer.setSize(w,h);
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    const unit=44/9,heightAt=(x,z)=>S.heightAtCell(P,x,z);
    const ctx={THREE:T,P,group,level:'region',focus,radius:12,phone,
      h:.28,fade:1,tier:phone?'low':'high',triBudget:phone?288:768,heightAt,
      cellToLocal(x,z){
        const dx=(x-i+P.W*1.5)%P.W-P.W/2;
        return {x:dx*unit,z:(z-j)*unit,y:Math.max(0,S.worldY(heightAt(x,z)))};
      }};
    const ground=new T.PlaneGeometry(25*unit,25*unit,100,100);
    ground.rotateX(-Math.PI/2);
    const pos=ground.attributes.position,colours=new Float32Array(pos.count*3);
    for(let n=0;n<pos.count;n++){
      const x=i+pos.getX(n)/unit,z=j+pos.getZ(n)/unit;
      const metres=heightAt(x,z);
      pos.setY(n,ctx.cellToLocal(x,z).y);
      const c=metres<0?new T.Color(0x246b77).lerp(new T.Color(0x62a89c),Math.max(0,1+metres/1200)):
        new T.Color(0xd9c397).lerp(new T.Color(0x548161),Math.min(1,metres/950));
      c.toArray(colours,n*3);
    }
    ground.setAttribute('color',new T.BufferAttribute(colours,3));
    const soil=new T.MeshBasicMaterial({vertexColors:true});
    scene.background=new T.Color(0x285968);scene.add(new T.Mesh(ground,soil),group);
    const sample=()=>{
      renderer.render(scene,camera);
      const pixels=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      return {calls:renderer.info.render.calls,tris:renderer.info.render.triangles,pixels};
    };
    layer.build(ctx);
    const poses=[];
    let image;
    for(const altitude of [.28,.6,.97]){
      ctx.h=altitude;
      const tilt=(1-altitude)*Math.PI/4;
      camera.position.set(0,112*altitude*Math.cos(tilt),112*altitude*Math.sin(tilt));
      camera.lookAt(0,0,0);
      layer.frame(ctx,{planet:P},.016);
      group.visible=false;const bare=sample();
      group.visible=true;const drawn=sample();
      let pixels=0;
      for(let a=0;a<drawn.pixels.length;a+=4){
        if([0,1,2].some(c=>Math.abs(bare.pixels[a+c]-drawn.pixels[a+c])>5))pixels++;
      }
      poses.push({altitude,pixels,calls:drawn.calls-bare.calls,tris:drawn.tris-bare.tris,reported:layer.info()});
      if(altitude===.28)image=renderer.domElement.toDataURL();
    }
    const {familyPass}=await import('./life/handoff.mjs');
    const pass=familyPass(T);
    ctx.handoff=1;ctx.h=.27;layer.frame(ctx,{planet:P},.016);
    const families=group.children.filter(m=>m.userData.familyPass);
    let submissions=0;
    for(const m of families)m.onBeforeRender=()=>submissions++;
    pass(renderer,scene,camera,group,null);
    if(submissions)throw Error('family frozen in snapshot');
    for(let f=1;f<=16;f++){
      pass(renderer,scene,camera,group,()=>{});
      if(submissions!==3*f||!renderer.autoClear)throw Error('missing or duplicate family');
    }
    ctx.handoff=0;
    const kept=group.children.slice(),memory=renderer.info.memory.geometries;
    const capacity=layer.info().bytes;
    for(const fade of [0,1,0,.5,0,1]){
      ctx.fade=fade;layer.frame(ctx,{planet:P},.016);
      renderer.render(scene,camera);
      if(!kept.every((m,i)=>m===group.children[i])||renderer.info.memory.geometries!==memory||
         layer.info().bytes!==capacity||renderer.info.render.calls!==1+(fade?kept.length:0))
        throw Error('Unexpected batch change during a reversible fade');
    }
    layer.dispose();renderer.render(scene,camera);
    const left=renderer.info.memory.geometries;
    ground.dispose();soil.dispose();renderer.dispose();
    return {gpu,focus,poses,image,left,children:group.children.length,unchanged:start===state()};
  },phone);
  verifyGPU(result.gpu);
  assert.deepEqual(await page.evaluate(snapshot),before);
  assert(result.unchanged&&result.children===0&&result.left===1);
  for(const r of result.poses){
    assert.equal(r.calls,r.reported.draws);assert.equal(r.tris,r.reported.tris);
    assert.equal(r.reported.abundance,3);
    assert(r.pixels>0&&r.calls>=3);
  }
  const {image,...proof}=result;
  if(process.env.REGION_PREVIEW)writeFileSync(process.env.REGION_PREVIEW,Buffer.from(image.split(',')[1],'base64'),{flag:'wx'});
  // T113. Isolate the wild layer so only a moving animal mark can
  // change a pixel. Use the same recorded coastal town as T112.
  await page.evaluate(async text=>{
    Saves.apply(await Saves.open(text),'T113');
    if(document.querySelector('#play').getAttribute('aria-pressed')==='true')document.querySelector('#play').click();
  },readFileSync(require('node:path').join(__dirname,'../fixtures/mature.s2w.txt'),'utf8'));
  const saved=await page.evaluate(snapshot);
  proof.movement=await page.evaluate(async phone=>{
    const T=await import('./vendor/three/three.module.min.js');
    const {createCreatureLayer}=await import('./life/creatures.mjs');
    const P=__planet,focus=3896,unit=44/9,w=phone?400:1120,h=phone?820:720;
    const layer=createCreatureLayer(null),scene=new T.Scene(),group=new T.Group();
    scene.add(group);
    const camera=new T.PerspectiveCamera(52,w/h,.1,350);
    camera.position.set(0,42,26);camera.lookAt(0,0,0);
    const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
    renderer.setSize(w,h);
    const gl=renderer.getContext();
    const ctx={THREE:T,P,group,level:'region',focus,radius:12,phone,
      h:.44,fade:1,tier:phone?'low':'high',triBudget:phone?288:768,
      cellToLocal:(i,j)=>({x:unit*((i-focus%P.W+1.5*P.W)%P.W-P.W/2),y:0,z:unit*(j-Math.floor(focus/P.W))})};
    const sample=()=>{
      renderer.render(scene,camera);
      const pixels=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      return pixels;
    };
    layer.build(ctx);
    const start=sample();
    for(let f=0;f<60;f++)layer.frame(ctx,{planet:P},1/60);
    const end=sample(),{instances,projected,tris}=layer.info();
    let changed=0;
    for(let i=0;i<end.length;i+=4)if([0,1,2].some(c=>Math.abs(end[i+c]-start[i+c])>5))changed++;
    ctx.h=.26;layer.frame(ctx,{planet:P},.016);renderer.render(scene,camera);
    const hidden=renderer.info.render.calls===0;
    layer.dispose();renderer.dispose();
    return {instances,projected,tris,changed,hidden};
  },phone);
  assert.deepEqual(await page.evaluate(snapshot),saved);
  const {instances,projected,tris,changed,hidden}=proof.movement;
  assert(instances>0&&projected>0&&tris<=(phone?288:768)&&changed>0&&hidden,JSON.stringify(proof.movement));
  return proof;
}
runGame(probe,{width:phone?400:1400,height:phone?820:850,touch:phone})
  .then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
