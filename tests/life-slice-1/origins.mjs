import assert from 'node:assert/strict';
import G from '../../life-growth.js';
import {growthSource,grownBody} from '../../life/programs.mjs';
import {genealogy,originOf} from '../../life/origins.mjs';
import {sculpt} from '../../life/skin.mjs';

for(const variant of [0,1,2]){
  const program=G.compile(growthSource(variant));
  const mature=genealogy(grownBody(G,32,variant));
  for(let step=0;step<=32;step++){
    const b=grownBody(G,step,variant);
    const tree=genealogy(b);
    for(const row of tree){
      assert(row.step<=step);
      if(!row.index){
        assert.deepEqual(originOf(b.zones[0]),{step:0,rule:null,copy:null});
        continue;
      }
      assert(tree[row.parent].step<row.step);
      assert.equal(program.rules[row.rule].effect[0],'bud');
      assert.equal(program.rules[row.rule].age[0]+1,row.step);
      assert.equal(mature[row.index].rule,row.rule);
      assert.equal(mature[row.index].parent,row.parent);
      assert(row.shared.every(i=>tree[i].shared.includes(row.index)));
      assert(row.siblings.every(i=>tree[i].parent===row.parent&&row.shared.includes(i)));
      assert(row.children.every(i=>tree[i].parent===row.index));
    }
  }
}
assert.throws(()=>originOf({path:'0.1.0.9',parent:'0'}),/path/);
assert.throws(()=>originOf({path:'0.1.0.0',parent:'1'}),/path/);

const original=grownBody(G),rows=genealogy(original);
assert.deepEqual(rows[17],{index:17,parent:15,step:13,rule:20,copy:0,shared:[18],siblings:[18],children:[]});
assert.deepEqual(rows[11].shared,[12,13,14]);
assert.deepEqual(rows[11].siblings,[]);
// Real counterfactual. Change one mirror instruction, regrow, and compare
// both copies and every unrelated zone. Rule ordinals are fixed for this test.
const source=growthSource();
source.rules[20].effect[1][2]+=3;
const alt=G.compile(source);
const child=G.create(alt,2,2048,30000*G.Q,50*G.Q);
for(let i=0;i<32;i++)G.step(child,alt,5);
const changes=(a,b)=>a.zones.flatMap((z,i)=>JSON.stringify(z)===JSON.stringify(b.zones[i])?[]:[i]);
assert.equal(original.zones.length,child.zones.length);
assert.deepEqual(changes(original,child),[17,18]);
assert.deepEqual(child.zones.slice(17,19).map(z=>z.pos[2]),[8,-8]);
assert.deepEqual(G.contents(child),G.contents(original));
assert.equal(child.energy,original.energy);
assert.notEqual(sculpt(original).key,sculpt(child).key);
// A local wound spends only the tissue actually present. It cannot alter
// the birth instruction, its other copy, or another newborn.
const injured=structuredClone(original);
const z=injured.zones[17];
G.release(injured,z,7,z.tissue[7]);
assert.deepEqual(changes(original,injured),[17]);
assert.equal(injured.debris,5);
const mesh=sculpt(injured);
const glossy=i=>mesh.finish.some((x,j)=>x===2&&mesh.site[j]===i);
assert(!glossy(17)&&glossy(18));
assert.deepEqual(original,grownBody(G));
console.log('PASS rule 21 moves sites 18 and 19, local loss of five sense units removes only the first gloss');
