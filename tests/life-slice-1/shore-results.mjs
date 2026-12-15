// Read the archived first run without starting a new cohort.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const file=process.argv.slice(2).find(x=>x!=='--pairs')??new URL('../../AI-COLLABORATION/astra/life-slice-1/T44-cohorts.ndjson.gz',import.meta.url);
const raw=fs.readFileSync(file);
const data=raw[0]===31?gunzipSync(raw):raw;
const rows=data.toString().trim().split('\n').map(JSON.parse),metadata=rows.shift(),cost=rows.pop();
assert.equal(metadata.sha,'6f1f487ac44d84eb4ca96991dd76bc79a0de0998');
assert.equal(createHash('sha256').update(data).digest('hex'),'dfd1442e64f14f76c8c3b59a613f672c6bf23ccd8784b5c34edb15b1e0c3e0ac');
assert.equal(rows.length,120);
const sum=a=>a.reduce((s,n)=>s+n,0),names=['reference','cold','scarce','crossflow','copies'];
assert.deepEqual(Object.keys(metadata.plans),names);
const by=(world,condition)=>rows.find(r=>r.world===world&&r.condition===condition);
const sequence=r=>JSON.stringify(r.track.map(([a])=>a));
const totals=[];
const pairs=[];
for(const condition of names){
  const t={condition,years:0,proposed:0,births:0,empty:0,deaths:0,retired:0,rejected:0,near:0,stops:0,
    recruits:0,different:0,matchedEdits:0,expressed:0,neutral:0,diverged:0,final:[0,0,0]};
  for(let world=1;world<=24;world++){
    const r=by(world,condition),ref=by(world,'reference');
    assert(r&&!r.error);assert.equal(r.completed,r.track.length);
    assert.equal(r.completed,100);assert.equal(r.tick,r.completed*48);
    assert.equal(r.halt,null);assert.match(r.final,/^[a-f0-9]{64}$/);
    const c=r.census;
    for(const k of ['proposed','births','empty','deaths','retired','rejected','near'])t[k]+=c[k];
    assert.equal(c.births+c.rejected,c.proposed);
    assert.equal(c.proposed+c.empty,r.completed*3);
    let n=0,d=0;
    for(const [counts,young] of r.track){
      assert.equal(counts.length,3);assert(sum(counts)<=3);
      for(let i=0;i<3;i++)assert.equal(counts[i],young.filter(a=>a[2]===i).length);
      for(const a of young){assert(a[3]>=32&&a[4]<=128);n++;d+=a[7];}
    }
    assert.equal(n,r.transitions);assert.equal(d,r.different);
    if(condition==='copies')assert.equal(c.changed,0);
    t.recruits+=n;t.years+=r.completed;t.stops+=Number(!!r.halt);
    for(const k of ['different','matchedEdits','expressed','neutral'])t[k]+=r[k];
    const div=sequence(r)!==sequence(ref);t.diverged+=Number(div);
    t.final=t.final.map((x,i)=>x+r.track.at(-1)[0][i]);
    if(condition!=='reference')pairs.push([world,condition,n-ref.transitions,c.deaths-ref.census.deaths,+div]);
  }
  totals.push(t);
}
if(process.argv.includes('--pairs')){
  console.log('world,condition,deltaYoung,deltaDeaths,differentAnnualCounts');
  for(const p of pairs)console.log(p.join(','));
}else console.log(JSON.stringify({totals,cost},null,2));
