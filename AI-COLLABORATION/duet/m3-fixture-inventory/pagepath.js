// Emulates loop.js stepAll for the watched world: sliced half steps plus one Roamer visit of 6 per whole step.
const path=require('path');const repo=path.resolve(process.argv[2]);process.chdir(repo);
const T=require(path.resolve('tests/lib.js'));const fx=process.argv[3]||'mature',N=+process.argv[4]||6000,MODE=process.argv[5]||'page';
const o=T.openFixture(fx+'.s2w.txt'),p=o.cur;const CU=require(path.resolve('closeup.js'));
const peoples=()=>p.animals.filter(a=>a.skills&&Object.keys(a.skills).length);
const k0=new Map(peoples().map(s=>[s.id,new Set(Object.keys(s.skills))]));
const start=p.step_,y0=Math.floor(p.year);let R=MODE!=='node'?new CU.Roamer(p):null;const out=[];let steps=0;
if (process.env.EDIT) { const s=p.animals.find(a=>a.id===16); s.learning={id:'healers',prog:0.98}; }
const t0=Date.now();
while(steps<N){ if(MODE==='page'||MODE==='half'||MODE==='roam'){ if(MODE!=='roam'){p.sliced=true;p.splitSteps=true;} if(p.step()===false){ p.step(); } if(MODE!=='half')R.step(6);} else { if(p.step()===false) continue; } steps++;
  for(const s of peoples()){const k=k0.get(s.id)||new Set();for(const q of Object.keys(s.skills)){if(k.has(q))continue;k.add(q);k0.set(s.id,k);if(!(s.skills[q]&&s.skills[q].year>=y0))continue;out.push({sp:s.id,skill:q,steps,year:Math.round(p.year*100)/100,rec:s.skills[q]&&s.skills[q].year});}}
  if(out.some(a=>a.skill==="healers"))break; }
console.log(JSON.stringify({fx,MODE,edit:!!process.env.EDIT,steps,start,step_:p.step_,ms:Date.now()-t0,sp16learning:(p.animals.find(a=>a.id===16)||{}).learning,adv:out}));
