import {describeBody,skinLimits} from './shape.mjs';
import {coatGeometry,pickSite} from './coat.mjs';
import {buffers} from './pack.mjs';

// One finite render bank. A single worker owns the temporary contour arrays.
// Returned packets are immutable and may back multiple live GPU geometries.
// The bank owns no scene resources. Evicting a packet cannot dispose a draw.
export function skinStream({capacity=8*1024**2,queueLimit=12,paint=coatGeometry,
  makeWorker=()=>new Worker(new URL('./skin-worker.mjs',import.meta.url),{type:'module'})}={}){
  if(!Number.isSafeInteger(capacity)||capacity<1||capacity>24*1024**2||
    !Number.isSafeInteger(queueLimit)||queueLimit<1||queueLimit>40)throw RangeError('invalid skin bank');
  const cache=new Map(),jobs=new Map(),queue=[];
  const stats={capacity,requests:0,hits:0,joined:0,posted:0,completed:0,declined:0,
    bytes:0,peak:0,evictions:0,tierChanges:0,branches:0,peakGridCells:0,
    peakTransfer:0,longestBuildMs:0,readyMs:null};
  let closed=false,next=0,active=null,worker=null,start=0,alarm;
  const fail=message=>new Error('growth geometry '+message);
  function stopWith(error){
    clearTimeout(alarm);
    worker?.terminate();worker=null;
    active=null;
    for(const job of jobs.values())job.reject(error);
    jobs.clear();queue.length=0;
  }
  function remember(job,mesh,buildMs){
    const bytes=buffers(mesh).reduce((s,a)=>s+a.byteLength,0);
    // Count both the mesh key and the tier-prefixed map key even if the
    // JS engine interns one of them. These are tracked payloads only.
    const payload=bytes+2*(mesh.key.length+job.key.length);
    if(payload>capacity)throw RangeError('skin bank capacity');
    while(stats.bytes+payload>capacity){
      const key=cache.keys().next().value;
      stats.bytes-=cache.get(key).payload;cache.delete(key);stats.evictions++;
    }
    cache.set(job.key,{mesh,payload});stats.bytes+=payload;
    stats.peak=Math.max(stats.peak,stats.bytes);stats.completed++;
    stats.peakGridCells=Math.max(stats.peakGridCells,mesh.gridCells??0);
    stats.peakTransfer=Math.max(stats.peakTransfer,bytes);
    stats.longestBuildMs=Math.max(stats.longestBuildMs,buildMs);
    if(mesh.tier!==job.tier)stats.tierChanges++;
    if(mesh.tier==='branches')stats.branches++;
  }
  function receive({data}){
    clearTimeout(alarm);
    if(!active||data.serial!==active.serial){
      stopWith(fail('unexpected response'));return;
    }
    const job=active;
    active=null;jobs.delete(job.key);
    stats.readyMs??=performance.now()-start;
    try{
      if(data.error)throw fail(data.error);
      if(data.mesh.key!==job.shape.key||data.mesh.maxTriangles!==skinLimits[job.tier])
        throw fail('stale response');
      remember(job,data.mesh,data.buildMs);
      job.resolve({hit:false,buildMs:data.buildMs,waitMs:performance.now()-job.start});
    }catch(e){stats.declined++;job.reject(e);}
    pump();
  }
  function pump(){
    if(active||closed||!queue.length)return;
    try{
      if(!worker){
        start=performance.now();
        const source=worker=makeWorker();
        source.onmessage=e=>{if(source===worker)receive(e);};
        source.onerror=e=>{
          e.preventDefault?.();
          if(source===worker)stopWith(fail(e.message||'worker error'));
        };
        source.onmessageerror=()=>{if(source===worker)stopWith(fail('unreadable response'));};
      }
      const job=active=queue.shift();
      worker.postMessage({serial:job.serial,zones:job.shape.zones,tier:job.tier});
      stats.posted++;
      alarm=setTimeout(()=>stopWith(fail('worker timed out')),15000);
    }catch(e){stopWith(e);}
  }
  function prepare(body,tier='focus'){
    if(closed)return Promise.reject(fail('stream closed'));
    if(!Object.hasOwn(skinLimits,tier))return Promise.reject(fail('unknown tier'));
    const now=performance.now(),shape=describeBody(body),key=tier+shape.key;
    stats.requests++;
    const cached=cache.get(key);
    if(cached){
      cache.delete(key);cache.set(key,cached);stats.hits++;
      return Promise.resolve({hit:true,buildMs:0,waitMs:performance.now()-now});
    }
    const existing=jobs.get(key);
    if(existing){stats.joined++;return existing.promise;}
    if(jobs.size>=queueLimit){stats.declined++;return Promise.reject(fail('queue full'));}
    const job={key,tier,shape,start:now,serial:++next};
    job.promise=new Promise((resolve,reject)=>Object.assign(job,{resolve,reject}));
    jobs.set(key,job);queue.push(job);pump();
    return job.promise;
  }
  function install(body,tier='focus',max=2097152){
    if(closed)throw fail('stream closed');
    const shape=describeBody(body),row=cache.get(tier+shape.key);
    if(!row)throw fail('not ready');
    return paint(row.mesh,shape,max);
  }
  function identify(hit,shape){
    const i=pickSite(hit);
    return i===null?null:[shape.zones[i].path];
  }
  // Keep only finished packets while there is no scene. Never interrupt a
  // request other readers might still be awaiting.
  function park(){
    if(jobs.size||!worker)return false;
    worker.terminate();worker=null;return true;
  }
  // An exclusive owner can trim a quiescent stream to its last displayed
  // shape. Never invalidate a packet another reader is waiting for.
  function keepOnly(body,tier='focus'){
    if(jobs.size||closed)return false;
    const keep=tier+describeBody(body).key;
    if(!cache.has(keep))return false;
    park();
    for(const [key,row] of cache)if(key!==keep){
      stats.bytes-=row.payload;cache.delete(key);stats.evictions++;
    }
    return true;
  }
  function clear(){
    stopWith(fail('cancelled'));
    cache.clear();stats.bytes=0;
  }
  function close(){
    if(closed)return;
    closed=true;clear();
  }
  return {prepare,install,identify,close,clear,park,keepOnly,
    stats:()=>({...stats,entries:cache.size,queued:jobs.size,closed})};
}
