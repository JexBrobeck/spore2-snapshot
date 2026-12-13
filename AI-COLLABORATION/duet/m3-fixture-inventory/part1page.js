// Part 1 on the page's step path (CLAUDE-R417, M1A5-ROAMER-F1): from the fixture, step the active world exactly as loop.js stepAll
// does for a single claimed world that is being watched (sliced half steps, then one Roamer.step(6) per whole step), and record the
// first new skill of any people after load (skill record year at or after the load year), with its people, step count and year.
// Usage: node part1page.js <repo at 21abb50> <fixture> [maxSteps]
const path=require('path');const repo=path.resolve(process.argv[2]);process.chdir(repo);
const T=require(path.resolve('tests/lib.js')),CU=require(path.resolve('closeup.js'));
const fx=process.argv[3],N=+process.argv[4]||40000;
const o=T.openFixture(fx+'.s2w.txt'),p=o.cur;
const claimed=o.planets.filter(Boolean).length;
const k0=new Map(p.animals.filter(a=>a.skills).map(s=>[s.id,new Set(Object.keys(s.skills))]));
const step0=p.step_,year0=p.year,y0=Math.floor(p.year),R=new CU.Roamer(p);let steps=0,adv=null;const t0=Date.now();
while(steps<N&&!adv){ p.sliced=true; p.splitSteps=true; if(p.step()===false) p.step(); R.step(6); steps++;
  for(const s of p.animals){ if(!s.skills) continue; const k=k0.get(s.id)||new Set(); k0.set(s.id,k);
    for(const q of Object.keys(s.skills)){ if(k.has(q)) continue; k.add(q); const r=s.skills[q]; if(r&&r.year>=y0&&!adv) adv={sp:s.id,name:s.name,skill:q,steps,year:r.year,step_:p.step_}; } } }
console.log(JSON.stringify({fx,claimedWorlds:claimed,step0,year0,path:'stepAll: half steps + Roamer.step(6)',maxSteps:N,steps,ms:Date.now()-t0,adv}));
