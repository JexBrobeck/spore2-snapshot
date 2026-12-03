import {performance} from 'node:perf_hooks';import {writeFileSync} from 'node:fs';import {createPlan,expand,save} from '../prototypes/planner.mjs';import {makeTerrain} from '../fixtures/terrain.mjs';
const runs=[];let exhibit;
for(const [width,height,kind,rootX,rootY] of [[40,32,'river',20,16],[40,36,'river',20,16],[64,64,'flat',32,32],[96,96,'river',48,48]]){
 const t=makeTerrain(width,height,kind),s=createPlan(t,{worldId:'experiment',settlementId:'town',root:rootY*width+rootX});
 const samples=[];let a,b;
 for(let i=0;i<5;i++){const start=performance.now();a=expand(t,s,{houses:12,farms:4,year:1});b=expand(t,a.plan,{houses:20,farms:8,year:2});samples.push(performance.now()-start)}
 runs.push({width,height,kind,root:[rootX,rootY],first:a.report,second:b.report,finalParcels:b.plan.parcels.length,finalRoadCells:b.plan.roads.length,saveBytes:Buffer.byteLength(save(t,b.plan)),elapsedMs:samples,medianMs:[...samples].sort((x,y)=>x-y)[2]});
 if(width===40&&height===36)exhibit={terrain:t,first:a.plan,second:b.plan,firstReport:a.report,secondReport:b.report};
}
const report={purpose:'synthetic offline planning; five sequential cold/warm-mixed repeats; not a browser, GPU, frame or gameplay gate',node:process.version,platform:process.platform,arch:process.arch,runs};
writeFileSync(new URL('../evidence/experiment.json',import.meta.url),JSON.stringify(report,null,2)+'\n');writeFileSync(new URL('../evidence/settlement-plans.json',import.meta.url),JSON.stringify(exhibit,null,2)+'\n');console.log(JSON.stringify(report,null,2));
