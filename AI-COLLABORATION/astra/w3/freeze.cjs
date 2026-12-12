'use strict';
// Offline fixture preparation only. No steps, frames, clocks or WebGL.
const fs = require('node:fs'), assert = require('node:assert/strict');
const {openFixture,Saves} = require('../../../tests/lib.js');
const {Patch} = require('../../../closeup.js');
assert.ok(!process.env.GAME);
const {cur:P} = openFixture('mature.s2w.txt');
const sp = P.animals.find(x=>x.id===13), k=7682;
assert.ok(P.elev[k]>0 && sp.cover[k]>.02 && sp.land);
const patch = new Patch(P,k);
patch.agents=[];
patch.lineages=[sp];
patch.food=[];
patch.foodMax=0;
patch._id=0;
for(let i=0;i<16;i++){
  const a=patch.spawn(sp);
  a.x=300+24*((i%4)-1.5);
  a.y=150+24*(Math.floor(i/4)-1.5);
  a.th=i*Math.PI/8;
  a.e=.65*a.max;
}
// Both conditions start from the same post-spawn stream. Resolve sp by id on load.
patch.P=null;
for(const q of patch.fungi) q.fg=q.fg.id;
patch.lineages=[sp.id];
for(const a of patch.agents) a.sp=sp.id;
for(const n of [16,8]){
  patch.agents.length=n;
  const bytes=JSON.stringify(Saves.toTree(patch));
  const restored=Saves.fromTree(JSON.parse(bytes),[]);
  assert.ok(restored instanceof Patch && restored.agents.length===n);
  fs.writeFileSync(__dirname+'/A'+n+'.json',bytes);
}
