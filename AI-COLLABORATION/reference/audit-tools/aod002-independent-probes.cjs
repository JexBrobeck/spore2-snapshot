#!/usr/bin/env node
/* AOD-002 independent audit probes, authored against d14fe95.
 * Run from repository worktree: node /path/to/aod002-independent-probes.cjs .
 * Read-only: imports modules and operates on synthetic fixtures. No files are modified.
 * These are proposed acceptance invariants, not existing gate modifications.
 * The original implementation is expected to fail several checks.
 */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const root = path.resolve(process.argv[2] || '.');
const mod = p => path.join(root, 'spike2/procedural', p);
const R = 2500000;
const flat = () => ({height:0,water:false});
const site = (population, extra={}) => ({lon:0.21,lat:0.35,radius:R,population,sample:flat,...extra});
let pass=0, fail=0;
function check(id, fn) { try { fn(); ++pass; console.log(`PASS ${id}`); } catch (e) { ++fail; console.log(`FAIL ${id}: ${e.message}`); } }
(async()=>{
 const S = require(mod('settlement.js'));
 const B = require(mod('budget.js'));
 const T = await import(pathToFileURL(mod('tilestream.js')).href);
 check('SET-01 distinct planets cannot share settlement identity',()=>{
   assert.notEqual(S.settlementId(site(600,{worldId:'p1',settlementId:7})),S.settlementId(site(600,{worldId:'p2',settlementId:7}))); // adapter names provisional; map explicitly when implemented
 });
 check('SET-01 distinct settlements at same site are not the same historical entity',()=>{
   assert.notEqual(S.settlementId(site(600,{worldId:'p1',settlementId:7})),S.settlementId(site(600,{worldId:'p1',settlementId:8})));
 });
 check('SET-02 stable wall ID cannot silently move on growth',()=>{
   const L=S.layout(19,site(600)); const prior=new Map(L.walls.map(w=>[w.id,[w.ax,w.az,w.bx,w.bz]]));
   assert.ok(prior.size>0); S.growth(L,1400);
   for(const w of L.walls) if(prior.has(w.id)) assert.deepEqual([w.ax,w.az,w.bx,w.bz],prior.get(w.id),w.id);
 });
 check('SET-03 zero population with no recorded structures does not invent buildings',()=>{
   assert.equal(S.layout(19,site(0)).buildings.length,0); // intended for live adapter; synthetic-demo policy may remain separate
 });
 check('SET-04 emitted horizontal top surfaces face upward',()=>{
   const L={buildings:[{x:0,z:0,w:8,d:6,baseY:0,height:3,rotation:0,use:'house',roof:'flat'}],streets:[],walls:[],fields:[]};
   const p=S.geometry(L).positions; let count=0;
   for(let k=0;k<p.length;k+=9){const a=p.slice(k,k+3),b=p.slice(k+3,k+6),c=p.slice(k+6,k+9);if(a[1]===3&&b[1]===3&&c[1]===3){count++;const ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);assert.ok(ny>0,`normal y=${ny}`);}}
   assert.ok(count>0,'fixture must have roof triangles');
 });
 const req=(id,cost,category='t',tick=10)=>({id,cost,category,tick});
 const kept=q=>q.report().admitted.map(e=>e.id).sort();
 check('BUD-01 variable-size admission must match reversed request order',()=>{
   const run=items=>{const q=B.createBudget({categoryCaps:{t:5},totalCap:5,policy:'evict'});for(const x of items)q.request(x);return kept(q);};
   const items=[req('a',1),req('b',4),req('c',3)];assert.deepEqual(run(items),run(items.slice().reverse()));
 });
 check('BUD-02 impossible total-cap request is rejected, not deferred forever',()=>{
   const q=B.createBudget({categoryCaps:{t:20},totalCap:5});assert.equal(q.request(req('big',6)).status,'rejected');
 });
 check('BUD-03 global-cap competition must match reversed request order',()=>{
   const run=items=>{const q=B.createBudget({categoryCaps:{flora:10,fauna:10},totalCap:1});for(const x of items)q.request(x);return kept(q);};
   const items=[req('a',1,'flora',1),req('b',1,'fauna',2)];assert.deepEqual(run(items),run(items.slice().reverse()));
 });
 check('BUD-04 uncapped category usage is accurately reported',()=>{
   const q=B.createBudget({totalCap:10});q.request(req('a',3,'other'));assert.equal(q.report().categories.other.used,3);
 });
 const plan=(lon,resident=[],budgets={maxBuild:4,maxEvict:4,maxResident:20})=>T.planFrame({camera:{lat:0,lon},heading:0,viewDistance:3000,tileSize:2000,radius:R,resident,budgets});
 check('STR-01 camera tile residency requires an emitted build request',()=>{
   const p=plan(0);assert.ok(p.tilesToBuild.includes(p.cameraTile),`camera tile ${p.cameraTile} absent from build list`);
 });
 check('STR-02 zero build budget cannot invent a resident tile',()=>{
   const p=plan(0,[],{maxBuild:0,maxEvict:0,maxResident:1});assert.equal(p.residentAfter.length,0);
 });
 check('STR-03 far resident tiles remain eligible for eviction outside candidate search',()=>{
   const stale=T.tileKey(0,0,2000,R).key;const p=plan(0.1,[stale]);assert.ok(p.tilesToEvict.includes(stale),`stale key ${stale} not evicted`);
 });
 check('STR-04 residency cap cannot be exceeded by mandatory camera tile',()=>{
   const stale=T.tileKey(0,0,2000,R).key;const p=plan(0.1,[stale],{maxBuild:1,maxEvict:1,maxResident:1});assert.ok(p.residentAfter.length<=1,`residentAfter=${p.residentAfter.length}`);
 });
 check('STR-05 residentAfter is exactly the result of the explicit operations',()=>{
   const resident=[];const p=plan(0,resident);const actual=new Set(resident);for(const k of p.tilesToEvict)actual.delete(k);for(const k of p.tilesToBuild)actual.add(k);assert.deepEqual([...actual].sort(),p.residentAfter.slice().sort());
 });
 console.log(`\n${pass} passed, ${fail} failed`);process.exitCode=fail?1:0;
})().catch(e=>{console.error('Audit setup failed:',e);process.exitCode=2;});
