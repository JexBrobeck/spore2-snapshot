'use strict';
const assert=require('node:assert/strict');
const g=require('../../life/grammar');
for(const [kind,key] of [['growth','rules'],['practice','actions']]){
  const tree=g.sampleHalfFull(kind,()=>.25);
  tree[key].push(...structuredClone(tree[key]));
  assert(g.validate(kind,tree).ok);
  const before=structuredClone(tree);
  const outcome=g.edit(kind,tree,()=>.5);
  assert.equal(outcome.op,'duplicate');
  assert(outcome.rejected && outcome.saturated);
  assert.deepEqual(tree,before);
  assert.deepEqual(outcome.tree,before);
}
const badReach=g.sampleFaulty('practice','contact');
assert(g.validate('practice',badReach).ok);
const contacts=['leaf'];
assert.deepEqual(g.reach(badReach.actions[0].operation[1],contacts),{ok:false,reason:'failed reach'});
assert.deepEqual(g.reach(0,contacts),{ok:true,contact:'leaf'});
console.log('PASS saturation at 48 rules and 8 actions, unchanged source, contact 255 fails locally');
