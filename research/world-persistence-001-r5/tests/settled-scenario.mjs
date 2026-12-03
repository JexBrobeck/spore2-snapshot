import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {Population,projectLegacy} from '../prototypes/population-r4.mjs';import {Agency,STRIDE,ACTION} from '../prototypes/agency.mjs';
const raw=readFileSync(new URL('../fixtures/settled-extract.json',import.meta.url)),extract=JSON.parse(raw),allocation=projectLegacy(extract);const hash=b=>createHash('sha256').update(b).digest('hex');
const total=allocation.reduce((n,r)=>n+r.population,0);assert.equal(total,148);
const p=new Population({world:'synthetic-settled-agency',capacity:total,year:extract.world.year,settlements:allocation.map(r=>({id:r.settlement,lineage:r.lineage,families:r.counts.map(c=>c.family)}))});
for(const r of allocation){for(const c of [...r.counts,{family:0,count:r.unassigned}])for(let i=0;i<c.count;i++){const id=p.birth({settlement:r.settlement,family:c.family,lineage:r.lineage});p.assign(id,{occupation:id%3?1:0});}}
const sourceFingerprint=p.fingerprint();const state=new Uint8Array(total*STRIDE);for(let i=0;i<total;i++){state[i*STRIDE]=70;state[i*STRIDE+1]=80;state[i*STRIDE+2]=65;}
const outputs=[];
for(const [name,stock] of [['abundant',74],['scarce',2],['empty',0]]){
 const a=new Agency(p,{initial:state,settlements:allocation.map(r=>({id:r.settlement,stock:r.population?stock:0,jobs:Math.floor(r.population/3),storage:r.population*3}))});
 const epochs=[];for(let t=0;t<12;t++){a.begin();let r;do{r=a.pump(17)}while(!r.committed);const last=a.last,people=a.observe(Array.from({length:total},(_,i)=>i+1));const s={epoch:a.epoch,meanHunger:people.reduce((s,p)=>s+p.hunger,0)/total,meanEnergy:people.reduce((s,p)=>s+p.energy,0)/total,meanBond:people.reduce((s,p)=>s+p.bond,0)/total,hungerAt100:people.filter(p=>p.hunger===100).length,meals:0,foodDenied:0,work:0,produced:0,social:0,stock:0};for(const g of last.groups){assert.equal(g.initial+g.produced-g.meals-g.waste,g.stock);s.meals+=g.meals;s.foodDenied+=g.foodDenied;s.work+=g.worked;s.produced+=g.produced;s.social+=g.actions[ACTION.SOCIAL];s.stock+=g.stock}epochs.push(s);}
 outputs.push({name,initialStockPerPopulatedSettlement:stock,fingerprint:a.fingerprint(),epochs});
}
assert.equal(outputs[0].epochs[0].meals,148);assert.equal(outputs[1].epochs[0].meals,4);assert.equal(outputs[2].epochs[0].meals,0);assert.ok(outputs[2].epochs[0].produced>0);assert.equal(p.fingerprint(),sourceFingerprint);
console.log(JSON.stringify({provenance:'R4 count projection of actual aggregate extract; all identities, jobs, resources, needs and actions synthetic; no restored game runtime',fixtureBlob:extract.blob,fixtureSHA256:hash(raw),sourceFingerprint,allocation,total,outputs},null,2));
