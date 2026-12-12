'use strict';
// Runs in a disposable page only after admission. No event trace allocation in measured frames.
function instruments(gl, arm, rows) {
  const now=performance.now.bind(performance), stack=new Float64Array(8);
  let depth=0, r, index, active=false, current=null;
  const ext=arm>=4 && gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const ring=ext ? Array.from({length:32},()=>({query:gl.createQuery(),row:null})) : [];
  const ids=new WeakMap(), versions=new Map(), bound=new Map();
  let id=0;
  const bind=gl.bindBuffer.bind(gl);
  gl.bindBuffer=function(target,buffer){
    if(buffer && !ids.has(buffer)) ids.set(buffer,++id);
    bound.set(target, buffer ? ids.get(buffer) : 0);
    return bind(target,buffer);
  };
  const operations=['bufferData','bufferSubData','texImage2D','texSubImage2D','texImage3D','texSubImage3D',
    'compressedTexImage2D','compressedTexSubImage2D','compressedTexImage3D','compressedTexSubImage3D',
    'texStorage2D','texStorage3D','generateMipmap','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'];
  const events=new Float64Array(rows.length*128*9);
  let cursor=0;
  for(const [op,name] of operations.entries()){
    const original=gl[name], draw=name.startsWith('draw');
    if(!original) continue;
    gl[name]=function(){
      if(!active) return original.apply(this,arguments);
      const start=now();
      const value=original.apply(this,arguments);
      const elapsed=now()-start;
      if(draw){r.draw+=elapsed; r.calls++;}
      else {r.upload+=elapsed; r.uploadCalls++;}
      let bytes=-1,src=0,dst=0,buffer=0,version=0;
      if(op<2){
        const data=arguments[op===0 ? 1 : 2], stride=data?.BYTES_PER_ELEMENT || 1;
        src=(arguments[3]||0)*stride;
        dst=op===1 ? arguments[1] : 0;
        bytes=typeof data==='number' ? 0 : arguments[4] ? arguments[4]*stride : (data?.byteLength||0)-src;
        buffer=bound.get(arguments[0])||0;
        version=(versions.get(buffer)||0)+1;
        versions.set(buffer,version);
        r.bytes+=bytes;
      }else if(draw){
        const count=name.startsWith('drawArrays') ? arguments[2] : arguments[1];
        const copies=name.endsWith('Instanced') ? arguments[arguments.length-1] : 1;
        if(arguments[0]===gl.TRIANGLES) r.triangles+=count*copies/3;
      }
      if(index>=0){
        if(cursor+9>events.length) throw Error('GL trace capacity');
        events[cursor++]=index; events[cursor++]=op; events[cursor++]=arguments[0];
        events[cursor++]=buffer; events[cursor++]=version; events[cursor++]=src;
        events[cursor++]=dst; events[cursor++]=bytes; events[cursor++]=elapsed;
      }
      return value;
    };
  }
  function poll(){
    if(!ext) return;
    const bad=gl.getParameter(ext.GPU_DISJOINT_EXT);
    for(const slot of ring){
      if(!slot.row) continue;
      if(bad) slot.row.gpuStatus='disjoint';
      if(gl.getQueryParameter(slot.query,gl.QUERY_RESULT_AVAILABLE)){
        if(slot.row.gpuStatus==='pending'){
          slot.row.gpu=gl.getQueryParameter(slot.query,gl.QUERY_RESULT)/1e6;
          slot.row.gpuStatus='valid';
        }
        slot.row=null;
      }
    }
  }
  return {
    start(row,i){r=row; index=i; poll();},
    begin(){stack[depth++]=now();},
    end(key){r[key]+=now()-stack[--depth];},
    plant(){
      if(arm!==5 || index<0) return;
      const t=now();
      while(now()-t<5) {}
      r.wait=now()-t;
    },
    renderStart(){
      current=null;
      if(ext && index>=0){
        const slot=ring[index%ring.length];
        if(slot.row || !slot.query) r.gpuStatus='ring unavailable';
        else {
          current=slot; slot.row=r; r.gpuStatus='pending';
          gl.beginQuery(ext.TIME_ELAPSED_EXT,slot.query);
        }
      }
      active=true; this.begin();
    },
    renderEnd(){
      this.end('render'); active=false;
      if(current) gl.endQuery(ext.TIME_ELAPSED_EXT);
      if(depth!==0) throw Error('unbalanced spans');
    },
    async finish(){
      if(ext) for(let i=0;i<32 && ring.some(x=>x.row);i++){
        await new Promise(requestAnimationFrame); poll();
      }
      for(const slot of ring){
        if(slot.row && slot.row.gpuStatus==='pending') slot.row.gpuStatus='timeout';
        if(slot.query) gl.deleteQuery(slot.query);
      }
      return {operations,events:Array.from(events.subarray(0,cursor))};
    }
  };
}

function identity(patch, frame, n, ordinal){
  if(frame.truncated || frame.winStale || frame.meshMissing.length || frame.agentCount!==n ||
     frame.inputs.length!==n || patch.agents.length!==n) throw Error('coverage at '+ordinal);
  const slots={}, matrices=new Float32Array(frame.instances*32);
  let j=0;
  for(let i=0;i<n;i++){
    const a=patch.agents[i], input=frame.inputs[i];
    if(!a.alive || a.id!==input.id || input.outcome!=='submitted' ||
       input.x!==a.x || input.y!==a.y || input.th!==a.th) throw Error('agent at '+ordinal);
    const parts=Vis3DSurface.modelSpec(a.sp).parts;
    for(let k=0;k<parts.length;k++){
      const p=parts[k], cat=p.shape==='box'?'foot':p.shape, m=frame.captured[j];
      const slot=slots[cat]||0;
      if(!m || m.agentId!==a.id || m.part!==k || m.shape!==p.shape || m.mesh!==cat ||
         m.slot!==slot || !m.local.every(Number.isFinite) || !m.world.every(Number.isFinite))
        throw Error('submission at '+ordinal);
      slots[cat]=slot+1;
      matrices.set(m.local,32*j); matrices.set(m.world,32*j+16); j++;
    }
  }
  if(j!==frame.instances || frame.captured.length!==j ||
     frame.shapes.some(k=>frame.meshes[k] !== (slots[k]||0))) throw Error('part count');
  return Saves.hash({ordinal,steps:4*ordinal,feedback:patch.fbT0,t:patch.t,rs:patch.rs,
    agents:patch.agents.map(a=>[a.id,a.x,a.y,a.th,a.e,a.age,a.alive,a.thrust,a.sick]),
    slots,matrices:new Uint8Array(matrices.buffer)});
}

window.runCell=async function({n,arm,replay}){
  const {g}=await Saves.open(await (await fetch('/world')).text());
  const P=Saves.scratch(g)[g.cur], errors=[];
  const patch=Saves.fromTree(await (await fetch('/A'+n)).json(),errors);
  if(errors.length || !(patch instanceof CloseUp.Patch)) throw Error('fixture');
  patch.P=P;
  patch.lineages=patch.lineages.map(id=>P.animals.find(s=>s.id===id));
  for(const a of patch.agents) a.sp=patch.lineages.find(s=>s.id===a.sp);
  for(const q of patch.fungi) q.fg=P.fungi.find(s=>s.id===q.fg);
  Object.assign(window,{__planet:P,system:g.system,cur:g.cur,patch,BIOMES:PlanetSim.BIOMES});
  CloseUp.setTreatment((a,out)=>{out[0]=.85; out[1]=.13;});
  const canvas=document.querySelector('canvas');
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
  if(!gl) throw Error('WebGL2 unavailable');
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const renderer=debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
  if(!renderer || !new RegExp(window.expectedRenderer,'i').test(renderer)) throw Error('renderer '+renderer);
  const {create}=await import('/vis3d.js');
  const view=create(canvas,{tier:'high',dpr:1});
  view.resize(960,540,1); view.setMode('surface');
  if(gl.drawingBufferWidth!==960 || gl.drawingBufferHeight!==540 || devicePixelRatio!==1) throw Error('buffer');
  const row=()=>({raf:0,delta:0,simulation:0,feedback:0,frame:0,poseFill:0,pose:0,descriptor:0,
    matrix:0,record:0,flora:0,upload:0,draw:0,render:0,wait:0,bytes:0,uploadCalls:0,calls:0,
    triangles:0,gpu:null,gpuStatus:arm>=4?'unavailable':'off'});
  const rows=Array.from({length:600},row), hashes=[];
  const probe=window.probe=arm>=3 ? instruments(gl,arm,rows) : null;
  let steps=0, feedback=0;
  const now=performance.now.bind(performance);
  let quantum=Infinity, last=now();
  for(let j=0;j<50000;j++){
    const t=now();
    if(t>last) quantum=Math.min(quantum,t-last);
    last=t;
  }
  if(!Number.isFinite(quantum)) throw Error('no usable timer');
  await new Promise((resolve,reject)=>{
    let i=-180;
    function tick(ts){
      try{
        if(document.hidden || gl.isContextLost()) throw Error('visibility or context loss');
        if(i>0) rows[i-1].delta=ts-rows[i-1].raf;
        if(i===600) return resolve();
        const r=i<0 ? row() : rows[i]; r.raf=ts;
        if(probe) probe.start(r,i);
        for(let j=0;j<4;j++){
          const t=probe ? now():0;
          patch.step(1.5/240);
          if(probe) r.simulation+=now()-t;
          steps++;
        }
        if(!patch.fbC0 || patch.t-patch.fbT0>=60){
          const t=probe ? now():0;
          patch.feedBack(); feedback++;
          if(probe) r.feedback+=now()-t;
        }
        const t=probe ? now():0;
        view.frame(readSnapshot(),1/60);
        if(probe) r.frame=now()-t;
        if(replay) hashes.push(identity(patch,view.surfaceDebug().frame,n,i+181));
        i++;
        requestAnimationFrame(tick);
      }catch(e){reject(e);}
    }
    requestAnimationFrame(tick);
  });
  const trace=probe ? await probe.finish() : null;
  const final=identity(patch,view.surfaceDebug().frame,n,780);
  if(steps!==3120 || feedback!==1 || !view.info().triangles) throw Error('step or render count');
  view.dispose();
  return {renderer,quantum,steps,feedback,final,hashes,rows:replay?[]:rows,trace:replay?null:trace};
};
