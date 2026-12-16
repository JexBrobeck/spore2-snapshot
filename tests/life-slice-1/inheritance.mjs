// Mechanism tests, separate from the sealed L1 fixture and scored panels.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import G from '../../life-growth.js';
import {growthSource,grownBody} from '../../life/programs.mjs';
import {genealogy} from '../../life/origins.mjs';
import {sculpt} from '../../life/skin.mjs';
import {advance,startTrial,threshold,brood,limit,develop,revise,snapshot,wound,differences} from './descent.mjs';

const digest=a=>createHash('sha256').update(JSON.stringify(a)).digest('hex');
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const lines=[];
for(const v of [0,1,2]){
  const intact=grownBody(G,32,v);
  const program=G.compile(growthSource(v));
  assert.deepEqual(intact,develop(G,program));
  // The old cutoff is a limit for full maintenance, not instant death.
  const paid=develop(G,program,64,threshold[v]);
  assert.equal(paid.dead,false);
  assert.equal(paid.performance,G.Q);
  assert.equal(paid.shortfall,0);
  assert.equal(paid.damage,0);
  const weak=develop(G,program,64,threshold[v]+1);
  assert.equal(weak.dead,false);
  assert.equal(weak.age,64);
  assert(weak.performance>=0&&weak.performance<G.Q);
  assert(weak.shortfall>0);
  assert.equal(weak.damage>0,weak.shortfall>1);
  assert.equal(weak.debris,weak.damage);
  const exhausted=develop(G,program,64,255);
  assert(exhausted.dead&&exhausted.age<64&&exhausted.damage>0);
  const before=digest(intact);
  for(const {path} of intact.zones){
    const {body,cut}=wound(G,intact,path);
    assert.deepEqual(differences(intact,body),{added:[],changed:[path],removed:[]});
    assert.equal(body.debris,cut.amount);
    assert.equal(sum(G.contents(body))+body.debris,sum(G.contents(intact)));
  }
  assert.equal(before,digest(intact));
  let t=startTrial(G,v),control=startTrial(G,v,0),replay=startTrial(G,v);
  const counts=[],eligible=new Set([0]);
  let actual=0,unchanged=0;
  while(!t.halt){
    const signature=digest(t);
    const step=advance(G,t);
    assert.equal(digest(t),signature);
    // Extra inspections in reverse ID order cannot affect the next brood.
    for(const id of [...replay.members].reverse()){
      const r=replay.records[id];
      snapshot(G,{program:r.program,age:id%33});
    }
    replay=advance(G,replay);
    control=advance(G,control);
    assert.equal(digest(step),digest(replay));
    assert.equal(step.members.length,brood);
    assert.equal(control.parents.length,brood);
    assert.equal(step.rejected.length,0);
    counts.push(step.parents.length);
    for(const id of step.members){
      const r=step.records[id],parent=t.records[r.parent],edit=r.edit,b=r.result;
      assert(eligible.has(r.parent));
      assert.equal(r.attempt,id);
      assert.equal(r.generation,t.generation+1);
      assert.deepEqual(control.records[id].tape,r.tape);
      if(step.generation===1){
        assert.deepEqual(control.records[id].program,r.program);
        assert.deepEqual(control.records[id].result.tissue,b.tissue);
      }
      assert(Object.isFrozen(r.program.rules[edit.rule].effect));
      assert.deepEqual(revise(G,parent.program,edit.rule,edit.field,edit.axis,edit.to),{program:r.program,edit});
      assert.equal(b.dead,!step.parents.includes(id));
      assert.equal(b.stock+b.debris+b.mass,2048);
      assert.equal(b.energy+b.construction+b.upkeep+b.heat,30000*G.Q);
      assert.equal(b.water+b.vapour,50*G.Q);
      if(!b.dead)assert.equal(b.age,64);
      const q=snapshot(G,{age:32,program:r.program,compare:parent.program});
      if(Object.values(q.diff).some(x=>x.length))actual++;
      else unchanged++;
    }
    eligible.clear();
    for(const id of step.parents)eligible.add(id);
    t=step;
  }
  assert.equal(t.generation,limit);
  assert.equal(t.halt,'complete');
  assert.throws(()=>advance(G,t),/finished/);
  const severe=advance(G,startTrial(G,v,255,1));
  assert.deepEqual(severe.members.map(i=>severe.records[i].program),t.records.slice(1,9).map(r=>r.program));
  assert.equal(severe.halt,'extinct');
  assert.throws(()=>advance(G,severe),/finished/);
  lines.push({v,gap:t.gap,counts,actual,unchanged,attempts:t.attempts,rejected:t.rejected.length,
    nearCap:t.nearCap,terminal:digest(t),benign:digest(control)});
}
const source=grownBody(G);
const path=source.zones[17].path;
const alt=snapshot(G,{variant:0,path,mode:'extend'}),cut=snapshot(G,{variant:0,path,mode:'wound'});
assert.deepEqual(alt.diff.changed,source.zones.slice(17,19).map(z=>z.path));
assert.deepEqual(cut.diff.changed,[path]);
assert.equal(alt.edit.to,8);
assert.equal(cut.cut.amount,5);
assert.equal(cut.body.debris,5);
assert.equal(alt.cost,0);
assert.deepEqual(source,grownBody(G));
assert.deepEqual(genealogy(alt.body),genealogy(source));
assert.throws(()=>snapshot(G,{variant:0,mode:'extend',path:'0'}),/select a bud/);
assert.throws(()=>snapshot(G,{variant:0,mode:'wound',path:'0.1.7.2'}),/absent/);
assert.throws(()=>wound(G,source,'missing'),/site absent/);
assert.throws(()=>startTrial(G,0,-1),/trial value/);
assert.throws(()=>revise(G,growthSource(0),1,'offset',2,2),/birth instruction/);
assert.throws(()=>revise(G,growthSource(0),2,'mix',8,2),/trial value/);
assert.throws(()=>revise(G,growthSource(0),2,'offset',0,257),/trial value/);
// Receipt of a child is independent of geometry. This child expresses a
// buried site in focus. A rendering rejection cannot deselect that child.
let c=startTrial(G,1);
for(let i=0;i<3;i++)c=advance(G,c);
const r=c.records[20],key=digest(c),body=develop(G,r.program);
assert.throws(()=>sculpt(body,'focus'),/unresolved growth site/);
assert.equal(new Set(sculpt(body,'near').site).size,body.zones.length);
assert.equal(digest(c),key);
assert(c.members.includes(20));
console.log(JSON.stringify(lines,null,2));
console.log('PASS 3 x 12 broods, reverse-inspection replays, matched benign exposures, extinction, local injuries and render failure');
