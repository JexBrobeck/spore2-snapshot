// Test instrumentation. The draw loop never waits for a result, calls finish,
// or reads pixels. Each GPU query retains the phase of its own submission.
export function stats(samples){
  const n=samples.length;
  if(!n)return {n:0};
  const ordered=samples.slice().sort((x,y)=>x-y);
  const q=p=>+ordered[Math.ceil(n*p)-1].toFixed(4);
  return {n,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)};
}
export const raf=()=>new Promise(requestAnimationFrame);
export function device(gl){
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  return {gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown',
    samples:gl.getParameter(gl.SAMPLES),agent:navigator.userAgent};
}
export function gpuTimer(gl){
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const results={},pending=[];
  let current=null,issued=0,invalid=0,skipped=0,disjoint=0;
  function discard(){
    invalid+=pending.length;
    for(const {q} of pending)gl.deleteQuery(q);
    pending.length=0;
  }
  function poll(){
    if(!ext||!pending.length)return;
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){disjoint++;discard();return;}
    while(pending.length&&gl.getQueryParameter(pending[0].q,gl.QUERY_RESULT_AVAILABLE)){
      const {q,phase}=pending.shift();
      const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;
      gl.deleteQuery(q);
      if(Number.isFinite(ms)&&ms>=0)(results[phase]??=[]).push(ms);
      else invalid++;
    }
  }
  function begin(phase){
    if(!ext)return;
    if(current)throw Error('overlapping timer queries');
    if(pending.length>=48){skipped++;return;}
    const q=gl.createQuery();
    if(!q){skipped++;return;}
    gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
    current={q,phase};issued++;
  }
  function end(){
    if(!current)return;
    gl.endQuery(ext.TIME_ELAPSED_EXT);
    pending.push(current);current=null;
  }
  async function report(){
    end();
    for(let i=0;pending.length&&i<20;i++){await raf();poll();}
    discard();
    const phases=Object.fromEntries(Object.entries(results).map(([k,a])=>[k,stats(a)]));
    return {supported:!!ext,issued,invalid,skipped,disjoint,phases};
  }
  return {begin,end,poll,report};
}

// Count requested WebGL buffer payloads (including instance transforms).
// This does not estimate the driver's internal copies or browser allocations.
export function bufferMeter(gl){
  const bound=new Map(),live=new Map(),originals={};
  let peak=0,bytes=0,allocations=0,releases=0,uploaded=0,writes=0,peakUpload=0;
  function wrap(name,watch){
    const native=originals[name]=gl[name];
    gl[name]=function(...args){watch(...args);return native.apply(gl,args);};
  }
  function size(data,offset=0,length){
    if(typeof data==='number')return data;
    const unit=data.BYTES_PER_ELEMENT||1;
    return length?length*unit:data.byteLength-offset*unit;
  }
  wrap('bindBuffer',(target,buffer)=>bound.set(target,buffer));
  wrap('bufferData',(target,data,usage,offset,length)=>{
    const b=bound.get(target),amount=size(data,offset,length);
    if(!b)throw Error('unbound allocation');
    if(!live.has(b))allocations++;
    bytes+=amount-(live.get(b)??0);
    live.set(b,amount);peak=Math.max(peak,bytes);
    if(typeof data!=='number'){uploaded+=amount;writes++;}
  });
  wrap('bufferSubData',(_,dest,data,offset,length)=>{uploaded+=size(data,offset,length);writes++;});
  wrap('deleteBuffer',b=>{
    if(!live.has(b))return;
    releases++;bytes-=live.get(b);live.delete(b);
  });
  return {
    frame(){
      const sample={uploaded,writes};
      peakUpload=Math.max(peakUpload,uploaded);
      uploaded=writes=0;
      return sample;
    },
    state:()=>({bytes,buffers:live.size,peak,allocations,releases,peakUpload}),
    restore(){for(const [key,fn] of Object.entries(originals))gl[key]=fn;live.clear();bound.clear();}
  };
}
