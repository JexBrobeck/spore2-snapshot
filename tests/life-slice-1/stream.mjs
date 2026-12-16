import assert from 'node:assert/strict';
import * as T from '../../vendor/three/three.module.min.js';
import G from '../../life-growth.js';
import {bodyLayer} from '../../life/crowd.mjs';
import {skinStream} from '../../life/stream.mjs';
import {pack} from '../../life/pack.mjs';
import {grownBody} from '../../life/programs.mjs';

// Real packets behind a deliberately delayed transport. These controls
// exercise cancellation races that are hard to schedule in a live Worker.
const workers=[];
class Delayed {
  constructor(){this.pending=[];workers.push(this);}
  postMessage(m){this.pending.push(structuredClone(m));}
  answer(wrong=false){
    const {serial,tier,zones}=this.pending.shift();
    const mesh=pack({zones},tier);
    if(wrong)mesh.key='unrelated';
    this.onmessage({data:{serial,mesh,buildMs:1}});
  }
  terminate(){this.closed=true;}
}
const makeWorker=()=>new Delayed();
const bodies=[0,1,2].map(v=>grownBody(G,32,v));
const [a,b,c]=bodies;
const bank=skinStream({makeWorker,capacity:650000,queueLimit:2});
const delayed=structuredClone(a);
const first=bank.prepare(delayed),again=bank.prepare(a);
assert.equal(first,again);
delayed.zones[1].pos[0]--;
const queued=bank.prepare(b);
assert.equal(workers[0].pending.length,1);
assert(!bank.park(),'busy worker was interrupted');
assert(!bank.keepOnly(a),'busy cache was trimmed');
await assert.rejects(bank.prepare(c),/queue full/);
workers[0].answer();
await first;
assert.equal(bank.stats().joined,1);
const active=bank.install(a);
assert.throws(()=>bank.install(delayed),/not ready/);
assert.throws(()=>bank.install(a,'focus',400),/budget/);
assert((await bank.prepare(a)).hit);
workers[0].answer();await queued;
assert.equal(bank.stats().evictions,1);
assert.throws(()=>bank.install(a),/not ready/);
assert.equal(active.index.count,21216*3);
active.dispose();
const doomed=bank.prepare(c),doomed2=bank.prepare(a);
const rejected=Promise.all([assert.rejects(doomed,/cancelled/),assert.rejects(doomed2,/cancelled/)]);
bank.clear();await rejected;
assert.equal(bank.stats().bytes,0);
const after=bank.prepare(c);
workers[0].answer();
assert(workers[0].closed);
assert.equal(bank.stats().queued,1);
workers[1].answer();await after;
const stale=bank.prepare(a);
workers[1].answer(true);
await assert.rejects(stale,/stale/);
assert(bank.park()&&workers[1].closed);
assert((await bank.prepare(c)).hit,'parking lost a finished packet');
assert(!bank.keepOnly(a),'retained a missing packet');
assert(bank.keepOnly(c),'lost the completed packet');
const good=bank.install(c);good.dispose();
const restarted=bank.prepare(a);workers[2].answer();await restarted;
bank.close();bank.close();
await assert.rejects(bank.prepare(a),/closed/);
assert.equal(bank.stats().bytes,0);
const tiny=skinStream({makeWorker,capacity:500});
const declined=tiny.prepare(c);
workers.at(-1).answer();await assert.rejects(declined,/capacity/);
tiny.close();

for(const phone of [true,false]){
  const scene=new T.Scene(),material=new T.MeshBasicMaterial();
  const stream=skinStream({makeWorker});
  const rows=Array.from({length:phone?16:40},(_,id)=>({id,body:bodies[id%3]}));
  const build=()=>bodyLayer(scene,material,rows,{phone,stream,reserve:{triangles:phone?20222:74000}});
  const at=(m,id)=>m.makeTranslation(60*id,0,0);
  const drain=async pending=>{
    const w=workers.at(-1);if(w.pending.length)w.answer();
    return pending;
  };
  for(let visit=0;visit<2;visit++){
    const sceneLayer=build();
    let added=0;
    while(!sceneLayer.done){
      const r=await drain(sceneLayer.prime());
      assert.equal(r.hit,visit>0);
      const frame=sceneLayer.advance(at);
      assert(frame.uploadBytes>0&&frame.uploadBytes<=2097152);
      added+=frame.builds;
    }
    assert.equal(added,7);
    const stats=sceneLayer.stats();
    assert(stats.triangles<=stats.plannedTriangles);
    assert.equal(stats.draws,7);
    assert.equal(stats.bodies,rows.length);
    for(const {id,body} of rows){
      const hit=sceneLayer.pick(new T.Raycaster(new T.Vector3(60*id,0,35),new T.Vector3(0,0,-1)));
      assert.equal(hit.id,id);
      assert(body.zones.some(z=>z.path===hit.sites[0]));
    }
    if(visit===0){
      const young=grownBody(G,3,0);
      assert.throws(()=>sceneLayer.replaceFocus(young,at),/not ready/);
      await drain(stream.prepare(young));
      const old=sceneLayer.stats();
      assert.throws(()=>sceneLayer.replaceFocus(young,()=>{throw Error('pose');}),/pose/);
      assert.deepEqual(sceneLayer.stats(),old);
      assert.equal(sceneLayer.replaceFocus(young,at),true);
      assert.equal(sceneLayer.replaceFocus(young,at),false);
    }
    sceneLayer.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(sceneLayer.stats().releases,sceneLayer.stats().builds);
  }
  assert.equal(stream.stats().hits,7);
  stream.close();material.dispose();
}
console.log('PASS one in flight, eviction, queue refusal, stale replies, cancellation, late response, live geometry, 16/40 instance hits, rollback, reuse and release');
