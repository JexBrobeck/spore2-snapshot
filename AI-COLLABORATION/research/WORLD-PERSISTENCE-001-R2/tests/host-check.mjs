// Run only against the pinned, clean real checkout. No writes to the game.
import {createRequire} from 'node:module';import {execFileSync} from 'node:child_process';import {readFileSync} from 'node:fs';import {resolve,join} from 'node:path';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';
import {projectSnapshot,snapshotDigest} from '../prototypes/bridge.mjs';
const base='15906d9d6eabf4a82be04e2616980b7f793bd9ab';
const root=resolve(process.argv[2]||'.');const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),base,'wrong host revision');assert.equal(git('status','--porcelain','--untracked-files=all'),'','host must be clean');
assert.equal(git('rev-parse','HEAD:tests/fixtures/settled.s2w.txt'),'ade447c82c76a586f4e0829b33981a89130d2a92');
const ex=JSON.parse(readFileSync(new URL('../fixtures/settled-extract.json',import.meta.url),'utf8'));
const req=createRequire(join(root,'tests','lib.js'));const T=req(join(root,'tests','lib.js'));
assert.equal(resolve(T.GAME),root,'GAME override points at a different checkout');
// Validate embedded extract directly against original bytes before the game restores anything.
const rawBytes=Buffer.from(readFileSync(join(root,'tests','fixtures','settled.s2w.txt'),'utf8').trim().slice(4),'base64');const rawText=gunzipSync(rawBytes).toString('utf8');assert.equal(Buffer.byteLength(rawText),ex.uncompressedBytes);
const errors=[],g=T.Saves.fromTree(JSON.parse(rawText),errors);assert.deepEqual(errors,[]);const raw=g.system.bodies[g.cur].planet;
const pick=(x,keys)=>Object.fromEntries(keys.filter(k=>k in x).map(k=>[k,x[k]]));
assert.deepEqual(pick(raw,['W','H','year']),pick(ex.world,['W','H','year']));assert.equal(raw.p.seed,ex.world.seed);
assert.deepEqual(raw.settlements.map(s=>pick(s,['id','k','sp','name','realm','size','homes','hh'])),ex.settlements);
const lineageIds=new Set(ex.settlements.map(s=>s.sp));assert.deepEqual(raw.animals.filter(a=>lineageIds.has(a.id)).map(a=>pick(a,['id','name','arch'])),ex.animals);assert.deepEqual(raw.ruins||[],ex.ruins);
console.log(JSON.stringify({gate:'raw-extract-reproduction',status:'PASS',host:base,fixture:ex.blob,node:process.version}));
const fixtures=process.argv.slice(3);if(!fixtures.length)fixtures.push('settled.s2w.txt','mature.s2w.txt','ancient.s2w.txt','wartorn.s2w.txt','realms.s2w.txt');
for(const name of fixtures){assert.match(name,/^[a-z0-9-]+\.s2w\.txt$/);const {cur:p}=T.openFixture(name);assert.ok(p,'missing current planet');const before=T.fp(p),opts={worldId:'host-fixture-'+name.split('.')[0],snapshotId:before};const one=projectSnapshot(p,opts),two=projectSnapshot(p,opts);assert.equal(snapshotDigest(one),snapshotDigest(two));assert.equal(T.fp(p),before,'projection mutated source');assert.equal(one.counts.homeRecords,p.settlements.reduce((n,t)=>n+(t.homes||[]).length,0));assert.equal(one.counts.settlements,p.settlements.length);assert.equal(one.counts.population,p.settlements.reduce((n,t)=>n+t.size,0));assert.equal(one.counts.householdLines,p.settlements.reduce((n,t)=>n+(t.hh||[]).length,0));assert.equal(one.counts.ruinSummaries,(p.ruins||[]).length);assert.ok(one.houses.every(h=>h.siteId===null&&h.structureId===null&&h.footprint===null));console.log(JSON.stringify({gate:'restored-planet',fixture:name,blob:git('rev-parse',`HEAD:tests/fixtures/${name}`),fingerprint:before,counts:one.counts,warnings:one.warnings,projectionDigest:snapshotDigest(one),status:'PASS'}));}
assert.equal(git('status','--porcelain','--untracked-files=all'),'','host checkout changed');console.log('Host gate complete; tracked/untracked status clean.');
