import {performance} from 'node:perf_hooks';import {Population} from '../prototypes/population-r4.mjs';import {Agency} from '../prototypes/agency.mjs';
const n=Number(process.argv[2]),budget=Number(process.argv[3]),epochs=4;
const now=()=>performance.now(),timed=f=>{let t=now();let value=f();return {ms:now()-t,value}};
const mem=()=>process.memoryUsage();const before=mem();
let t=now();const p=new Population({world:'agency-scale',capacity:n,settlements:[{id:1,lineage:1,families:[1]},{id:2,lineage:1,families:[1]}]});for(let i=0;i<n;i++){let id=p.birth({settlement:i%2+1,lineage:1,family:1});if(i%3!==0)p.assign(id,{occupation:1})}const ledgerMs=now()-t,afterLedger=mem();
const settlements=[1,2].map(id=>({id,stock:Math.floor(n/8),jobs:Math.ceil(n/8),storage:Math.max(1,Math.ceil(n/2))}));
const init=timed(()=>new Agency(p,{settlements})),a=init.value,afterInit=mem(),run=[];
for(let e=0;e<epochs;e++){
 const begin=timed(()=>a.begin()),slices=[];let r,processed=0,wall=now();do{let q=timed(()=>a.pump(budget));r=q.value;slices.push(q.ms);processed+=r.done}while(!r.committed);
 const elapsed=now()-wall;const last=a.last;for(let g of last.groups){if(g.initial+g.produced-g.meals-g.waste!==g.stock||g.worked>g.jobs||g.meals>g.initial)throw Error('conservation failure')}
 if(processed!==n||last.visited!==n)throw Error('visit mismatch');
 run.push({beginMs:begin.ms,elapsedMs:elapsed,slices:slices.length,rawMs:slices,summary:last});
}
const post=mem(),snap=timed(()=>a.save()),restore=timed(()=>Agency.load(snap.value));const fp=a.fingerprint();if(fp!==restore.value.fingerprint())throw Error('restore mismatch');
console.log(JSON.stringify({n,budget,epochs,ledgerMs,initMs:init.ms,agencyArrayBytes:a.memoryBytes,ledgerAllocatedBytes:p.allocatedBytes,snapshotBytes:snap.value.length,snapshotMs:snap.ms,restoreMs:restore.ms,fingerprint:fp,run,memory:{before,afterLedger,afterInit,post,afterRestore:mem()}}));
