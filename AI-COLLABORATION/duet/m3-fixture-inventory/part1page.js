// Part 1 on the page's step path (CLAUDE-R417, M1A5-ROAMER-F1; r2 for CLAUDE-R424 F3): from the fixture, step the active world exactly as
// loop.js stepAll does for a single claimed world that is being watched (sliced half steps, then one Roamer.step(6) per whole step), and
// record the first new skill of any people after load (skill record year at or after the load year), with its people, step count and year.
// r2: the roamer is the one saved in the fixture, pointed at the live planet as powers.js restoreGame does (roamers.set(planet, R) after
// repointing R.P and R.patch.P from the saved picture). r1 made a fresh new Roamer(p), which picks a new place at once with P.rand() and so
// stepped a different world from the page's. ROAMER=fresh gives back r1's path.
// PLANT=1 sets the first people with Part 1's skill to learn it at PROG (default 0.999) before the first step, as v_a5_rate.js r4 CONTROL=edited does.
// Usage: node part1page.js <repo at 21abb50> <fixture> [maxSteps]
const path=require('path');const repo=path.resolve(process.argv[2]);process.chdir(repo);
const T=require(path.resolve('tests/lib.js')),CU=require(path.resolve('closeup.js'));
const fx=process.argv[3],N=+process.argv[4]||40000,FRESH=process.env.ROAMER==='fresh';
const o=T.openFixture(fx+'.s2w.txt'),p=o.cur,b=o.g.system.bodies[o.g.cur],snap=b.planet;
const claimed=o.planets.filter(Boolean).length;
let R,roamer;
if(FRESH||!b.roamer){R=new CU.Roamer(p);roamer=b.roamer?'fresh (saved one ignored)':'fresh (none saved)';}
else{R=b.roamer;for(const x of [R,R.patch]) if(x&&x.P===snap) x.P=p;roamer={saved:true,visits:R.visits,patchT:R.patch?R.patch.t:null,patchK:R.patch?R.patch.k:null,bound:R.P===p&&(!R.patch||R.patch.P===p)};}
let plant=null;if(process.env.PLANT){const s=p.animals.find(a=>a.id===+(process.env.SP||16));if(s){s.learning={id:process.env.PLANT,prog:+process.env.PROG||0.999};plant={sp:s.id,learning:s.learning.id};}}
const k0=new Map(p.animals.filter(a=>a.skills).map(s=>[s.id,new Set(Object.keys(s.skills))]));
const step0=p.step_,year0=p.year,y0=Math.floor(p.year);let steps=0,adv=null;const t0=Date.now();
while(steps<N&&!adv){ p.sliced=true; p.splitSteps=true; if(p.step()===false) p.step(); R.step(6); steps++;
  for(const s of p.animals){ if(!s.skills) continue; const k=k0.get(s.id)||new Set(); k0.set(s.id,k);
    for(const q of Object.keys(s.skills)){ if(k.has(q)) continue; k.add(q); const r=s.skills[q]; if(r&&r.year>=y0&&!adv) adv={sp:s.id,name:s.name,skill:q,steps,year:r.year,step_:p.step_}; } } }
const s16=p.animals.find(a=>a.id===+(process.env.SP||16));
console.log(JSON.stringify({fx,claimedWorlds:claimed,step0,year0,path:'stepAll: half steps + Roamer.step(6)',roamer,plant,maxSteps:N,steps,ms:Date.now()-t0,adv,end:{year:p.year,learning16:s16&&s16.learning?{id:s16.learning.id,prog:+s16.learning.prog.toFixed(3)}:null}}));
