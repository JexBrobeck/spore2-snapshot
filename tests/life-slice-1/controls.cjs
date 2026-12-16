'use strict';
const assert=require('node:assert/strict'),G=require('../../life-growth'),Q=G.Q;
const base=[1,0,0,0,1,0,0,1], unit=[1,0,0,0,0,0,0,0];
const rule=(effect,pattern=['single'],depth=0)=>({depth,age:[0,1],field:[0,255],spacing:1,pattern,effect});
const program=rules=>({seed:{field:0,mix:base},rules});
function test(rules,stock=128,energy=10000*Q,n=1){
  const g=G.compile(program(rules)),b=G.create(g,1,stock,energy,Q);
  for(let i=0;i<n;i++){
    G.step(b,g,1);
    assert.equal(b.stock+b.debris+G.contents(b).reduce((x,y)=>x+y,0),stock);
    assert.equal(b.energy+b.construction+b.heat+b.upkeep,energy);
  }
  return b;
}
const bud=['bud',[4,0,0],3,unit],pair=rule(bud,['mirror',0]);
assert.equal(test([pair],4).zones.length,1);
assert.equal(test([pair],5).zones.length,3);
assert.equal(test([pair],128,40*Q).zones.length,1); // root 25, pair costs at least 16
const nested=rule(['bud',[0,3,0],1,unit],['single'],1);
assert.equal(test([pair,nested]).zones.length,3);
const graph=test([pair,nested],128,10000*Q,2).zones;
assert.deepEqual(graph.map(x=>x.pos),[[0,0,0],[4,0,0],[-4,0,0],[4,3,0],[-4,3,0]]);
assert.deepEqual(graph.slice(3).map(x=>x.parent),['0.0.0.0','0.0.0.1']);
assert.equal(test([pair,pair]).zones.length,3);
const repeated=test([rule(bud,['repeat',3,4,64])]);
assert.deepEqual(repeated.zones.slice(1).map(z=>z.tissue[0]),[3,2,1]);
const fused=test([pair,rule(['fuse',4],['single'],1)],128,10000*Q,2);
assert.equal(fused.zones[0].links.length,2);
const changed=test([rule(['thicken',1,3]),rule(['emit',0,5]),rule(['route',7,3]),rule(['reclaim',128])],128,10000*Q,2);
assert.equal(changed.debris,6);
assert.deepEqual(changed.zones[0].axes,[1,7,1]);
assert.deepEqual(changed.zones[0].routes,[59]);
assert.deepEqual(changed.zones[0].fields,[10,0]);
const dead=test([pair],3,25*Q);
assert(!dead.dead&&dead.performance===0&&dead.damage===0);
for(let i=0;i<3&&!dead.dead;i++)G.step(dead,G.compile(program([pair])),1);
assert(dead.dead&&dead.damage>0);
const snapshot=structuredClone(dead);
G.step(dead,G.compile(program([pair])),20);
assert.deepEqual(dead,snapshot);
const cap=test(Array.from({length:18},(_,i)=>rule(['bud',[4*(i+1),0,0],1,unit],['radial',8,0])),1000);
assert(cap.capHits===3 && cap.zones.length===121 && (cap.zones.length-1)%8===0);
assert.throws(()=>G.compile(program([rule(['bud',[1,2,3],1,'mass'])])));
assert.throws(()=>G.compile(program([rule(['route',8,0])])));
const cyclic=program([pair]);cyclic.rules[0]={...pair,effect:['bud',cyclic,1,unit]};
assert.throws(()=>G.compile(cyclic));
assert.throws(()=>G.compile(program(Array(49).fill(pair))));
console.log('PASS growth operators, scarcity, snapshot order, conservation, death, cap and malformed inputs');

// Typed mutation assay on half-full growth programs. No acceptance feedback or retries.
let seed=1;
function random(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed%n;}
const stock=[pair,nested,rule(['thicken',0,1]),rule(['emit',0,1]),rule(['route',7,0]),rule(['reclaim',1]),rule(['fuse',4])];
const sample=()=>structuredClone(Array.from({length:24},()=>stock[random(stock.length)]));
const passes=Array(5).fill(0);
for(let i=0;i<10000;i++){
  const rules=sample(),j=random(24),op=i%5;
  switch(op){
    case 0: rules[j].spacing=Math.max(0,rules[j].spacing+random(3)-1);break;
    case 1: rules[j].effect=stock[random(stock.length)].effect;break;
    case 2: rules.splice(j,0,structuredClone(rules[j]));break;
    case 3: rules.splice(j,1);break;
    case 4: rules.splice(j,24-j,...sample().slice(j));break;
  }
  const g=G.compile(program(rules));
  const b=G.create(g,1,128,10000*Q,Q);
  G.step(b,g,10);
  assert(b.zones.length<=128 && b.stock>=0 && b.energy>=0);
  passes[op]++;
}
console.log('PASS 10000 growth edits, valid by operator',passes);
