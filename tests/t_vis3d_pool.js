'use strict';
const assert = require('node:assert/strict');
const {policy:p,storage,allocate,bandOf} = require('../vis3d-pool.js');
const row = kind => ({kind, instances:1, coverage:0.04, distance:15});
const rows = [0,1,2,2,2,3,3,4,4,4,4,5].map(row);
const a = storage(rows.length), b = storage(rows.length), c = storage(rows.length);
const totals = [10000,1000,18000,4000,22000,1000];
const expect = (ok) => assert.equal(ok,true);
for (const low of [false,true]) {
  const cap = low ? p.low : p.high;
  expect(allocate(rows,low,-1,null,a));
  assert.equal(a.drawCalls,21);
  const spent = totals.map(()=>0);
  rows.forEach((r,i) => spent[r.kind]+=a.triangles[i]);
  totals.forEach((x,i) => expect(spent[i]>=x));
  assert.equal(spent[5],1000);
  for (const subject of [2,5,7]) {
    expect(allocate(rows,low,subject,null,b));
    expect(b.triangles[subject]>=1.25*a.triangles[subject]);
    expect(allocate(rows,low,subject,null,c));
    assert.deepEqual(c,b);
    console.log(low?'low':'high',subject,a.triangles[subject],b.triangles[subject]);
  }
  for(let i=0;i<2000;i++) {
    rows[7].distance = (i%61)*0.5;
    rows[8].coverage = (i%101)/100;
    rows[3].instances = i%27;
    expect(allocate(rows,low,i%2?7:-1,a.band,b));
    assert.equal(b.triangles.reduce((x,y)=>x+y),b.total);
    expect(b.total<=cap[0] && b.drawCalls<=cap[1]);
    if(!rows[3].instances) assert.equal(b.triangles[3],0);
    a.band.set(b.band);
  }
  rows[7].distance=15;
  rows[8].coverage=.04;
  rows[3].instances=1;
}
const bare = [0,1,5,2,3,4].map(row);
for(let i=3;i<6;i++) bare[i].instances=0;
const d = storage(6);
expect(allocate(bare,false,-1,null,d));
assert.equal(d.drawCalls,3);
assert.deepEqual(Array.from(d.triangles.slice(3)),[0,0,0]);
assert.equal(allocate(Array.from({length:41},()=>row(2)),true,-1,null,storage(41)),false);
assert.equal(bandOf(10.9,0),0);
assert.equal(bandOf(11.1,0),1);
assert.equal(bandOf(9.1,1),1);
assert.equal(bandOf(8.9,1),0);
assert.equal(bandOf(24,1),1);
assert.equal(bandOf(19.9,2),2);
assert.equal(bandOf(19.7,2),1);
// Source guard against object/array creation in both hot functions.
for(const fn of [allocate,bandOf]) {
  const body = fn.toString().slice(fn.toString().indexOf('{')+1);
  assert.doesNotMatch(body,/\b(new|Array|Object|function|class|yield)\b|=>|\.\.\.|(?:=|return|,|\()\s*[[{]|\.(map|filter|slice|concat|reduce|bind|splice|push)\(/);
}
function loop(n) {
  let checksum=0;
  for(let i=0;i<n;i++) {
    if(!allocate(rows,!!(i&1),i&2?7:-1,null,a)) throw Error('invalid');
    checksum+=a.total;
  }
  return checksum;
}
if (process.argv.includes('--probe')) {
  for(let i=0;i<5;i++) loop(100000);
  process.memoryUsage();
  global.gc();
  const before = process.memoryUsage().heapUsed;
  const checksum = loop(500000);
  const growth = process.memoryUsage().heapUsed-before;
  const second = process.memoryUsage().heapUsed;
  const repeat = loop(500000);
  const repeatGrowth = process.memoryUsage().heapUsed-second;
  assert.equal(checksum,repeat);
  console.log({growth,repeatGrowth,checksum});
  // Bound noise from the two memoryUsage calls. A GC can mask allocation,
  // so the parent independently checks for any collection in the interval.
  assert.ok(growth < 16384 && repeatGrowth < 16384);
} else {
  const probe = require('node:child_process').spawnSync(process.execPath,
    ['--expose-gc','--trace-gc',__filename,'--probe'],{encoding:'utf8'});
  assert.equal(probe.status,0,probe.stdout+probe.stderr);
  const after = probe.stdout.split(/testing;? GC in old space requested|testing;? GC in old space|testing;?/i).pop();
  assert.notEqual(after,probe.stdout,'missing forced GC marker');
  assert.doesNotMatch(after,/Scavenge|Mark-Compact|Minor Mark-Sweep/);
  const summary = probe.stdout.match(/\{ growth: .+? \}/);
  assert.ok(summary);
  console.log(summary[0]);
  console.log('pool checks passed');
}
