import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const root = path.resolve(process.argv[2]);
const load = name => import(pathToFileURL(path.join(root,'spike2/procedural',name+'.js')).href);
const [tile,fungi,{default:settlement}] = await Promise.all(['tilestream','fungi','settlement'].map(load));

const input = {camera:{lat:0,lon:0},heading:0,viewDistance:3000,tileSize:2000,radius:2500000,
  grid:{W:144,H:72},resident:[],budgets:{maxBuild:0,maxEvict:0,maxResident:1}};
const frozen = JSON.stringify(input);
const projection = tile.planFrame(input);
assert.equal(JSON.stringify(input),frozen);
assert.equal(projection.mode,'proposal');
assert.equal(projection.releaseAuthority,'SpikeStream.commit');
assert.deepEqual(projection.proposals,[]);
assert.deepEqual(projection.projectedResident,[projection.cameraTile]);
assert.deepEqual(projection.residentAfter,projection.projectedResident);
assert.equal(tile.joinWithOwner(projection,[]).ownerOwned,0);
console.log('PASS projected camera reservation is not supplied owner residency or a build proposal');

const open = tile.planFrame({...input,budgets:{maxBuild:4,maxEvict:4,maxResident:20}});
assert.ok(open.proposals.length > 1);
const owned = [open.proposals[0].ownerKey];
assert.ok(owned[0]);
const joined = tile.joinWithOwner(open,owned);
assert.deepEqual(joined.matched,owned);
assert.ok(joined.unmatched.length);
assert.equal(joined.matched.length+joined.unmatched.length,open.proposals.length);
console.log('PASS owner join selects only the supplied owned proposal and leaves the others unmatched');

const unknown = {kind:'__unsupported__',seed:'audit'};
const fallback = fungi.build(unknown,1);
const known = fungi.build({...unknown,kind:'cap'},1);
assert.equal(fallback.descriptor.kind,'cap');
assert.deepEqual(fallback.positions,known.positions);
assert.deepEqual(fallback.indices,known.indices);
assert.throws(()=>fungi.buildAt(unknown,0),/unknown fungal kind/);
const reconstructed = fungi.fromRecord(unknown);
assert.equal(reconstructed.traits.kind.source,'derived');
console.log('PASS raw build falls back to cap, strict descriptor rejects, and record adapter marks kind derived');

const site = {worldId:'p1',lon:0.21,lat:0.35,radius:2500000,population:600,sample:()=>({height:0,water:false})};
const a = settlement.layout(19,{...site,settlementId:'7'});
const b = settlement.layout(19,{...site,settlementId:'8'});
assert.equal(a.id,'7');
assert.equal(b.id,'8');
assert.equal(a.provenance,'recorded');
assert.equal(settlement.settlementId(site),settlement.settlementId({...site,settlementId:'8'}));
console.log('PASS layout preserves string record IDs while the site helper derives a geographical identity');
