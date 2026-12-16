// Mixed-scene developer probes. Loaded only from field.html?probe.
// The game, storage, input hooks and simulation clock are never opened.
import * as T from '../../vendor/three/three.module.min.js';
import {field,specimens} from './field.mjs';
import {device,gpuTimer,bufferMeter,stats,raf} from './meter.mjs';
import {envelope} from '../../life/crowd.mjs';
import {disposeCache} from '../../vis3d-models.js';

function check(valid,message){if(!valid)throw Error(message);}
const now=()=>performance.now();
const samples=xs=>({...stats(xs),late:xs.filter(x=>x>1000/30).length});
const memory=r=>({geometries:r.info.memory.geometries,textures:r.info.memory.textures,programs:r.info.programs.length});
const turn=(time,wide=true,speed=1)=>({yaw:.35+time*speed*.7,pitch:wide?1.14:.32,wide,time});
function support(renderer,view,buffers,limit,skin=null){
  const a=view.counts(),b=renderer.info.render;
  check(a.sceneCalls===b.calls,'calls '+b.calls+' vs '+a.sceneCalls);
  check(a.sceneTriangles===b.triangles,'triangles '+b.triangles+' vs '+a.sceneTriangles);
  check(a.sceneBytes===buffers.bytes,'buffer bytes '+buffers.bytes+' vs '+a.sceneBytes);
  check(b.triangles<=limit.triangles&&b.calls<=limit.calls,'pass envelope');
  const pixels=renderer.domElement.width*renderer.domElement.height;
  const gl=renderer.getContext(),msaa=gl.getParameter(gl.SAMPLES);
  const targets=pixels*(maxSamples(msaa)*8+(msaa>1?4:0));
  const tracked={pixels,geometry:buffers.bytes,cache:a.sceneBytes,textures:a.reserve.textures,
    targets,snapshots:a.snapshotBytes,staging:buffers.peakUpload};
  // Count the bank in full even though current draws may share its CPU
  // arrays. Sampling costs include the field, tag and contour-index grid.
  // Dynamic JS arrays and process pressure require separate measurements.
  if(skin){
    tracked.cache+=skin.bytes;
    tracked.staging+=skin.peakTransfer+skin.peakGridCells*9;
  }
  tracked.total=Object.values(tracked).reduce((s,v)=>s+v,0)-pixels;
  for(const [k,v] of Object.entries(tracked))check(v<=limit[k],k+' envelope');
  return {...a,tracked,skin,...memory(renderer)};
}
const maxSamples=n=>Math.max(1,n);
function session(canvas,phone,size,bank){
  const {width,height,dpr}=size??{width:innerWidth,height:innerHeight,dpr:devicePixelRatio};
  const start=now();
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  const gl=renderer.getContext(),meter=bufferMeter(gl);
  const view=field(renderer,phone,bank);
  view.resize(width,height,dpr);
  const setup=now()-start,identity=device(gl);
  function verify(){
    check(!globalThis.document?.hidden&&!gl.isContextLost(),'hidden or context lost');
    check(gl.getError()===gl.NO_ERROR,'WebGL error');
  }
  function close(){
    view.dispose();disposeCache();
    const end={...meter.state(),...memory(renderer),bank:bank?.stream.stats()};
    renderer.dispose();meter.restore();
    return end;
  }
  return {renderer,view,gl,meter,setup,identity,verify,close};
}

export async function measure(canvas,{count=40,seconds=120,phone=false,passes=2,speed=1,compile=true,size,profile}){
  const initial=now();
  const bank=profile?(await import('./school.mjs')).school(profile,phone):null;
  const s=session(canvas,phone,size,bank),{renderer,view,gl,meter}=s;
  const timer=gpuTimer(gl);
  const out={...s.identity,count,seconds,phone,speed,profile,contextMs:s.setup,load:[],routes:[]};
  const send=label=>{
    timer.begin(label);
    const t=now();
    try{view.draw();}finally{timer.end();}
    return now()-t;
  };
  try{
    const t=now();
    const rows=(bank?.residents??specimens)(globalThis.LifeGrowth,count);
    out.fixtureMs=now()-t;
    out.preparation=view.load(rows,0,{scaleTrial:count>40});
    let first=true;
    do{
      const offThread=bank?await view.prime():null;
      const t=now();
      const frame=view.advance();
      view.pose(turn(0,count>1));
      const stage={...frame,offThread,buildAndPoseMs:now()-t,bodies:view.counts().bodies};
      if(compile&&first){
        const c=now();
        const p=view.prepare();
        stage.compileRequestMs=now()-c;
        await p;
        stage.compileElapsedMs=now()-c;
      }
      stage.submitMs=send(first?'subject':'load');
      stage.submittedMs=now()-initial;
      Object.assign(stage,meter.frame());
      stage.buffers=meter.state().bytes;
      await raf();
      stage.followingMs=now()-initial;
      s.verify();timer.poll();
      out.load.push(stage);
      first=false;
    }while(!view.complete);
    out.support=support(renderer,view,meter.state(),envelope(phone),bank?.stream.stats());
    check(out.support.bodies===count,'resident coverage');
    for(let pass=0;pass<passes;pass++){
      const label=pass?'warm'+pass:'firstRoute';
      const callback=[],interval=[],submit=[],pose=[],frameWork=[];
      let lastStamp,lastStart,frames=0,maxCalls=0,maxTriangles=0;
      const origin=now();
      do{
        const stamp=await raf(),actual=now();
        if(lastStamp!==undefined){
          interval.push(stamp-lastStamp);callback.push(actual-lastStart);
        }
        lastStamp=stamp;lastStart=actual;
        check(!globalThis.document?.hidden&&!gl.isContextLost(),'invalid frame');
        timer.poll();
        const p=now();
        view.pose(turn((actual-origin)/1000,count>1,speed));
        pose.push(now()-p);
        submit.push(send(label));
        check(meter.frame().uploaded===0,'static geometry reuploaded');
        const r=renderer.info.render;
        maxCalls=Math.max(maxCalls,r.calls);maxTriangles=Math.max(maxTriangles,r.triangles);
        check(r.calls===out.support.sceneCalls&&r.triangles===out.support.sceneTriangles,'changing workload');
        frames++;
        frameWork.push(now()-actual);
      }while(lastStart-origin<seconds*1000);
      out.routes.push({label,ms:now()-origin,frames,interval:samples(interval),callback:samples(callback),
        pose:stats(pose),submit:stats(submit),frameWork:stats(frameWork),maxCalls,maxTriangles,
        buffers:meter.state(),...memory(renderer)});
      s.verify();
    }
    out.gpuMs=await timer.report();
  }finally{
    const t=now();
    out.teardown=s.close();
    out.teardown.ms=now()-t;
  }
  check(out.teardown.bytes===0&&out.teardown.geometries===0&&out.teardown.textures===0,'retained renderer storage');
  return out;
}

// Untimed independent ID pass. Keep all non-body solid depth and all actual
// world matrices, with one unlit color per resident. A submitted but hidden
// animal gets no credit. This pass does not enter performance measurements.
function coverage(renderer,view){
  const scene=new T.Scene(),black=new T.MeshBasicMaterial({color:0}),materials=[black];
  scene.background=new T.Color(0);
  const target=new T.WebGLRenderTarget(560,360);
  const colors=new Uint8Array(560*360*4),tmp=new T.Matrix4();
  view.scene.updateMatrixWorld(true);
  const solid=new Set(view.parts);
  let id=0;
  view.scene.traverse(m=>{
    if(!m.isMesh||m.name==='contact shadows'||m.name==='water')return;
    if(solid.has(m)){
      const copy=m.clone();copy.material=black;
      // Own the temporary instance attributes only.
      copy.matrixAutoUpdate=false;copy.matrix.copy(m.matrixWorld);
      scene.add(copy);
      return;
    }
    const n=m.isInstancedMesh?m.count:1;
    for(let i=0;i<n;i++){
      const material=new T.MeshBasicMaterial({color:new T.Color((++id)/255,0,0),toneMapped:false});
      materials.push(material);
      const copy=new T.Mesh(m.geometry,material);
      copy.matrixAutoUpdate=false;copy.matrix.copy(m.matrixWorld);
      if(m.isInstancedMesh){m.getMatrixAt(i,tmp);copy.matrix.multiply(tmp);}
      scene.add(copy);
    }
  });
  try{
    renderer.setRenderTarget(target);
    renderer.render(scene,view.camera);
    renderer.readRenderTargetPixels(target,0,0,560,360,colors);
    const counts=new Array(id+1).fill(0);
    for(let i=0;i<colors.length;i+=4)counts[colors[i]]++;
    const visible=counts.slice(1).filter(n=>n>0);
    return {submitted:id,visible:visible.length,minimumPixels:Math.min(...counts.slice(1))};
  }finally{
    renderer.setRenderTarget(null);target.dispose();
    for(const m of scene.children)if(m.isInstancedMesh)m.dispose();
    for(const m of materials)m.dispose();
    scene.clear();
  }
}
function retention(baseline,visits){
  check(visits.length===20,'missing visit');
  for(const v of visits.slice(-5))for(const k of ['geometries','textures','bytes','buffers'])
    check(v[k]<=baseline[k]*1.05,'retained '+k);
}

async function cycles(canvas,{count=40,phone=false,leak=false,profile}){
  const bank=profile?(await import('./school.mjs')).school(profile,phone):null;
  const s=session(canvas,phone,undefined,bank),{renderer,view,meter}=s;
  const rows=(bank?.residents??specimens)(globalThis.LifeGrowth,count);
  const retained=[],visits=[];
  const snapshot=()=>({...memory(renderer),...meter.state(),bank:bank?.stream.stats()});
  async function enter(){
    view.load(rows,0,{scaleTrial:count>40});
    while(!view.complete){
      if(bank)await view.prime();
      view.advance();view.pose(turn(0));view.draw();meter.frame();
      await raf();s.verify();
    }
  }
  function leave(){
    if(leak){
      const group=view.scene.children.find(m=>m.isGroup);
      const mesh=group.children[0],g=mesh.geometry,real=g.dispose;
      retained.push(()=>{g.dispose=real;g.dispose();mesh.removeFromParent();});
      g.dispose=()=>{};
    }
    view.release();
    renderer.renderLists.dispose();
  }
  const out={...s.identity,count,phone,leak,profile};
  try{
    await enter();
    out.active=support(renderer,view,meter.state(),envelope(phone),bank?.stream.stats());
    const views=[];
    for(const t of [0,2,4,6]){
      view.pose(turn(t));view.draw();
      views.push(coverage(renderer,view));
    }
    out.views=views;
    check(views.every(x=>x.submitted===count&&x.visible===count),'hidden residents '+JSON.stringify(views));
    view.release();renderer.renderLists.dispose();
    out.baseline=snapshot();
    for(let i=0;i<20;i++){
      await enter();leave();await raf();
      visits.push(snapshot());
    }
    out.visits=visits;
    if(bank)for(const v of visits){
      check(v.bank.bytes===out.baseline.bank.bytes&&v.bank.queued===0,'bank changed after warmup');
    }
    try{retention(out.baseline,visits);}
    catch(e){if(!leak)throw e;out.rejected=e.message;}
    if(leak)check(out.rejected&&visits.at(-1).geometries===20,'leak control missed');
  }finally{
    for(const release of retained)release();
    out.end=s.close();
  }
  check(!out.end.bytes&&!out.end.geometries&&!out.end.textures,'cleanup');
  return out;
}
export function install(canvas){
  globalThis.probe=async opts=>{
    if(opts.cycles)return cycles(canvas,opts);
    if(!opts.worker)return measure(canvas,opts);
    const start=now(),worker=new Worker(new URL('./probe-worker.mjs',import.meta.url),{type:'module'});
    let hidden=document.hidden;
    const visibility=()=>{hidden||=document.hidden;};
    document.addEventListener('visibilitychange',visibility);
    const size={width:innerWidth,height:innerHeight,dpr:devicePixelRatio};
    const target=canvas.transferControlToOffscreen();
    try{
      const result=await new Promise((resolve,reject)=>{
        worker.onmessage=e=>e.data.failure?reject(Error(e.data.failure)):resolve(e.data);
        worker.onerror=e=>reject(Error(e.message));
        worker.postMessage({target,opts:{...opts,size}},[target]);
      });
      check(!hidden,'hidden document during trace');
      return {...result,worker:true,wallMs:now()-start};
    }finally{
      document.removeEventListener('visibilitychange',visibility);worker.terminate();
    }
  };
}
