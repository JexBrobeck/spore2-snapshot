'use strict';
// Independent bill checks for the one-interval grace and admission boundary.
const assert=require('node:assert/strict'),G=require('../../life-growth.js');
const Q=65536,seed=[1,0,0,0,1,0,0,0];
const bud=(mix,axis=0)=>({age:[0,0],depth:0,field:[1,1],spacing:1,
  pattern:['mirror',axis],effect:['bud',axis?[0,3,0]:[3,0,0],1,mix]});
const structure=[1,0,0,0,0,0,0,0],exchange=[0,0,0,0,1,0,0,0];
const make=(rules=[bud(structure)],mix=seed)=>G.compile({seed:{field:1,mix},rules});
const firm=make(),wet=make([bud(exchange)]);
function run(g,energy,water=65536,delta=1,stock=64){
  const b=G.create(g,1,stock,energy,water);
  function audit(){
    assert.equal(b.energy+b.upkeep+b.heat+b.construction,energy);
    assert.equal(b.stock+b.debris+G.contents(b).reduce((s,n)=>s+n,0),stock);
    assert.equal(b.water+b.vapour,water);
    assert(b.energy>=0&&b.water>=0&&b.stock>=0);
    assert(Number.isInteger(b.performance)&&b.performance>=0&&b.performance<=Q);
  }
  const next=()=>{G.step(b,g,delta);audit();};
  next();
  return {b,next,feed:(e,w=0)=>{energy+=e;water+=w;b.energy+=e;b.water+=w;}};
}
const seedBill=13*Q+6*256+Q;
const firmBill=seedBill+16*Q+4*256;
const wetBill=seedBill+10*Q+2*Q+8*256;
for(const [g,cost,water] of [[firm,firmBill,64],[wet,wetBill,192]]){
  const exact=run(g,cost,water).b;
  assert.equal(exact.zones.length,3);
  assert.equal(exact.energy+exact.water,0);
  assert.equal(exact.performance,Q);
  const short=run(g,cost-1,water).b;
  assert.equal(short.zones.length,1,'no charge for unaffordable pair');
  assert.equal(short.performance,Q);
  assert.equal(short.energy,cost-1-seedBill);
}
assert.equal(run(wet,wetBill,191).b.zones.length,1);
assert.equal(run(firm,firmBill,63).b.zones.length,1);
const tie=run(make([bud(structure),bud(structure,1)]),firmBill).b;
assert.deepEqual(tie.zones.map(z=>z.pos),[[0,0,0],[3,0,0],[-3,0,0]]);
const pay=run(firm,seedBill-1);
assert.equal(pay.b.shortfall,1);
assert(pay.b.performance>0&&pay.b.performance<Q);
assert(!pay.b.dead&&!pay.b.damage);
pay.feed(2*Q);pay.next();
assert.equal(pay.b.shortfall,0);assert.equal(pay.b.performance,Q);
pay.next();assert.equal(pay.b.shortfall,1);assert(!pay.b.damage);
const dry=run(firm,100*Q,32,0);
assert.equal(dry.b.performance,Q/2);
assert(!dry.b.dead&&!dry.b.damage);
dry.feed(0,64);dry.next();assert.equal(dry.b.performance,Q);
const rich=[12,8,3,2,8,3,3,1];
const stress=make([bud(structure)],rich);
for(const w of [0,256,511]){
  const t=run(stress,2000*Q,w,0,40);
  assert(!t.b.dead&&!t.b.damage);
  t.feed(0,w);t.next();
  assert.equal(t.b.damage,Math.ceil(40*(512-w)/2048));
  assert.equal(t.b.damage,t.b.debris);
  for(let i=0;i<50&&!t.b.dead;i++)t.next();
  assert(t.b.dead);
  const end=structuredClone(t.b);t.next();assert.deepEqual(t.b,end);
}
// Starvation recedes from terminal sites. No link can reference a removed site.
const edge=run(firm,firmBill,64);
edge.b.zones[0].links.push(edge.b.zones[2].path);
edge.next();edge.next();assert.equal(edge.b.zones.length,2);
assert.deepEqual(edge.b.zones[0].links,[]);
assert.equal(edge.b.damage,1);
assert.equal(edge.b.zones[0].path,edge.b.zones[1].parent);
// Even if multiple reclaim rules coincide they consume only previous material.
const reclaim={...bud(structure),effect:['reclaim',255],pattern:['single']};
const thicken={...reclaim,effect:['thicken',0,1]};
const reused=run(make([reclaim,reclaim,thicken],[4,0,0,0,4,0,0,0]),100*Q);
assert.equal(reused.b.debris,8);
assert.equal(reused.b.zones[0].tissue[4],1);
console.log('PASS exact rent, water and heat admission, group tie, recovery, dose, damage, dead freeze and reclaim');
