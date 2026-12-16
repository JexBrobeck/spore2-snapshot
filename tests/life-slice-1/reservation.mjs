import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import G from '../../life-growth.js';
import {cohort} from '../../life/reservation.mjs';

const program={seed:{field:1,mix:[4,3,0,1,5,1,0,1]},rules:[
  {depth:0,age:[1,1],field:[1,1],spacing:4,pattern:['radial',4,0],
    effect:['bud',[12,0,0],2,[1,0,1,0,0,0,0,0]]}
]};
const options={world:1,region:8,lineage:7,count:32,stock:128,energy:10000*G.Q,water:10*G.Q,program,G};
const view=cohort(options),direct=cohort(options),start=view.state(),total=view.totals();
const first=view.preview();
for(let i=0;i<100;i++){
  const sample=view.preview();
  assert.deepEqual(sample,first);
  sample.body.zones[0].tissue.fill(0);
}
assert.deepEqual(view.state(),start);
assert.throws(()=>view.step(10),/inactive/);
assert.deepEqual(view.activate(first.reservation),first);
assert.deepEqual(direct.activate(direct.key()),first);
assert.deepEqual(view.activate(first.reservation),first);
assert.equal(view.state().pool.count,31);
assert.deepEqual(view.totals(),total);
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
for(let i=0;i<112;i++){
  for(const c of [view,direct]){
    c.step(20);
    assert.deepEqual(c.totals(),total);
    if(i===31){
      c.pin(true);
      assert.throws(()=>c.demote(),/unresolved contact/);
      c.pin(false);
      const saved=c.preview();
      assert(c.demote());assert(!c.demote());
      assert.deepEqual(c.totals(),total);
      assert.throws(()=>c.activate(first.reservation),/expired/);
      if(c===view)assert.deepEqual(c.preview().body,saved.body);
      const again=c.activate(c.key());
      assert.deepEqual(again.body,saved.body);
      assert.equal(again.identity,first.identity);
    }
  }
  view.preview();
  assert.equal(sha(view.state()),sha(direct.state()));
}
const failed=cohort({...options,stock:1}),before=failed.state();
assert.throws(()=>failed.activate(failed.key()),/unpaid/);
assert.deepEqual(failed.state(),before);
const solo=cohort({...options,count:1,energy:91*G.Q});
const stale=solo.preview();
solo.invalidate();
assert.throws(()=>solo.activate(stale.reservation),/expired/);
assert.notEqual(stale.identity,solo.preview().identity);
solo.activate(solo.key());solo.step(20);
assert.equal(solo.totals().count,1);
assert.equal(solo.preview().body.shortfall,1);
const hurt=solo.preview();
solo.demote();
assert.throws(()=>solo.activate(hurt.reservation),/expired/);
assert.deepEqual(solo.activate(solo.key()).body,hurt.body);
for(let i=0;i<32&&solo.totals().count;i++)solo.step(20);
assert.equal(solo.totals().count,0);
assert(solo.demote());
assert.equal(solo.totals().mass,128);
assert.equal(solo.preview(),null);
assert.equal(solo.activate(solo.key()),null);
console.log('PASS 100 projections, 112 paired boundaries, pin, rollback, death, stale key, exactly-once return',sha(view.state()));
