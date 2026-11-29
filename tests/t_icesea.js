// model test (build 46): ice sheets on land lower the sea, melting raises it; new sliders work; defaults change nothing
const fs=require('fs'),vm=require('vm'); /* build 108: the game is loaded through lib.js (require), as every other model test loads it.
   The old vm loader ran the modules with no require and no page globals, so since build 75b the first species creation threw
   (names → require) and this whole test died at load, reporting 0 checks. */ let pass=0,fail=0; const {Planet}=require('./lib.js').S; const check=(n,ok,x)=>{ok?pass++:fail++;console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
const land=p=>{let n=0;for(let k=0;k<p.N;k++)if(p.elev[k]>0)n++;return n;};
const finite=p=>[p.T,p.rain,p.elev].every(a=>a.every(Number.isFinite))&&Number.isFinite(p.stats.meanT);
let p=new Planet({seed:7}); p.runYears(3);
check('Baseline set, sea level near 0',p.iceShare0!==undefined&&Math.abs(p.seaLevelM)<15,`${p.seaLevelM} m, ice sheets on ${(p.iceShare*100).toFixed(2)}% of the planet`);
const o0=p.p.ocean,l0=land(p),T0=p.stats.meanT;
p.set('surfaceAlbedo',1.35); p.runYears(40);
const o1=p.p.ocean,l1=land(p),T1=p.stats.meanT;
check('Brighter ground: colder',T1<T0-1.5,`${T0.toFixed(1)} → ${T1.toFixed(1)} °C`);
check('Ice sheets grow and the sea falls',p.iceShare>(p.iceShare0||0)&&o1<o0&&l1>l0&&p.seaLevelM<0,`ice ${(p.iceShare0*100).toFixed(1)}% → ${(p.iceShare*100).toFixed(1)}%, ocean ${(o0*100).toFixed(1)}% → ${(o1*100).toFixed(1)}%, sea ${p.seaLevelM} m, land tiles ${l0} → ${l1}`);
check('A note says so',(p.events||[]).some(e=>/sea fell/.test(e.text)),(p.events||[]).filter(e=>/sea/.test(e.text)).map(e=>e.text)[0]);
check('Sea level stays within snowball range',p.seaLevelM>=-500,p.seaLevelM+' m');
const snap=p.snapshot(), q=Planet.restore(structuredClone(snap)); check('Save keeps the sea level',q.iceShare0===p.iceShare0&&q.seaLevelM===p.seaLevelM);
p.set('surfaceAlbedo',1); p.runYears(150);
check('Back to natural: warmer, ice melts, sea rises',p.stats.meanT>T1+1&&p.p.ocean>o1,`${p.stats.meanT.toFixed(1)} °C, ocean ${(p.p.ocean*100).toFixed(1)}%, sea ${p.seaLevelM} m`);
check('Returns close to where it began',Math.abs(p.p.ocean-o0)<0.015,`${(o0*100).toFixed(1)}% vs ${(p.p.ocean*100).toFixed(1)}%`);
check('All values finite',finite(p));
let sb=new Planet({seed:7}); sb.runYears(2); sb.set('surfaceAlbedo',1.4); sb.set('solar',1150); sb.runYears(30); const Ts=sb.stats.meanT, Ls=sb.seaLevelM; sb.set('surfaceAlbedo',1); sb.set('solar',1361); sb.set('co2',20000); sb.runYears(60);
check('A snowball (dim sun, bright ground) freezes and drops the sea, and lots of CO2 thaws it again',Ts<-10&&Ls<-300&&sb.stats.meanT>Ts+15&&sb.seaLevelM>Ls+150,`${Ts.toFixed(0)} °C at ${Ls} m, then ${sb.stats.meanT.toFixed(0)} °C at ${sb.seaLevelM} m`);
// rain sliders
let r=new Planet({seed:7}); r.runYears(3); const rain0=r.stats.rainGlobal!==undefined?'rainGlobal':Object.keys(r.stats).find(k=>/rain/i.test(k)); const R0=r.stats[rain0];
const dry=(pl)=>{let n=0,t=0;for(let k=0;k<pl.N;k++)if(pl.elev[k]>0){t++;if(pl.rain[k]<250)n++;}return n/t;};const d0=dry(r);
/* build 108: the desert share must be judged against a world left alone from the same year. A new world's dry belts widen on their own
   as its plants spread and its ice melts — 46.7% of the land at year 3, 53.6% at year 7 on seed 7 — which is more than the slider is worth.
   Measuring the widened world against year 3 asked the slider to beat the world's own drift and failed at 48% (recorded here: the old check
   read 47% → 48%, and the narrow slider 60%). The claim and its 3 points are unchanged; the control is what changed. */
const control=(yrs)=>{const c=Planet.restore(structuredClone(structuredClone(r.snapshot())));c.runYears(yrs);return dry(c);};
const c4=control(4), c8=control(8);
r.set('rainArea',2.5); r.runYears(4); const d1=dry(r); check('Wider rain area: less desert',d1<c4-0.03,`desert ${(c4*100).toFixed(0)}% of land in a world left alone from the same year → ${(d1*100).toFixed(0)}% widened (year 3, before either: ${(d0*100).toFixed(0)}%; the old check measured the widened world against year 3 and read 48%)`);
r.set('rainArea',0.4); r.runYears(4); const d2=dry(r); check('Narrow rain area: more desert',d2>c8+0.03,`${(d2*100).toFixed(0)}% narrowed vs ${(c8*100).toFixed(0)}% left alone`);
r.set('rainArea',1); r.set('rainRate',2.5); r.runYears(4); check('Faster rain-out stays finite and changes the rain',finite(r)&&Math.abs(r.stats[rain0]-R0)/R0>0.02,`${rain0} ${R0.toFixed(0)} → ${r.stats[rain0].toFixed(0)}`);
/* build 108: the panel's sea number is a reading that follows the ice slowly, while the level itself follows the ice exactly. Without the deadband
   the level jitters as the ice count crosses cells; the reading must not go back the way it came, and must still arrive where the ice puts the sea. */
{ let rd=new Planet({seed:7}); rd.runYears(1); let rev=0, lvlRev=0, sign=0, lvlSign=0, biggest=0, prev=rd.seaReadM, lvl0=rd.seaLevelM, trace=[];
  for(let y=0;y<40;y++){ rd.runYears(1); const v=rd.seaReadM; trace.push(v);
    const d=v-prev; if(d){ biggest=Math.max(biggest,Math.abs(d)); const s=Math.sign(d); if(sign&&s!==sign) rev++; sign=s; } prev=v;
    const l=rd.seaLevelM-1, dl=rd.seaLevelM-(y?lvl0:lvl0); if(y&&dl){ const s=Math.sign(dl); if(lvlSign&&s!==lvlSign) lvlRev++; lvlSign=s; } lvl0=rd.seaLevelM; }
  check('The sea reading stays still while the ice count jitters',rev===0&&biggest<=2,`${rev} reversals, biggest step ${biggest} m, reading ${trace.join(' ')}`);
  check('The reading arrives at the level the ice implies',Math.abs(rd.seaReadM-rd.seaLevelM)<=2,`reads ${rd.seaReadM} m, the level is ${rd.seaLevelM} m`); }
// tidal lock
let t=new Planet({seed:7}); t.runYears(2); t.set('locked',1); t.runYears(15);
const W=t.W,H=t.H,j=(H/2)|0; const day=t.Tmean[j*W+((W/2)|0)], night=t.Tmean[j*W+1];
check('Tidally locked: hot day side, frozen night side',day>night+30&&finite(t),`noon ${day.toFixed(0)} °C, midnight ${night.toFixed(0)} °C`);
// defaults leave the climate exactly as before
const OLD=process.env.OLD; if(OLD){const ctx={window:{},self:{},console,structuredClone,performance};ctx.window=ctx;ctx.self=ctx;ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(OLD,'utf8'),ctx);for(const f of ['culture.js','language.js','memory.js','wealth.js','works.js','persons.js','disease.js','campaign.js','design.js','tools.js','wonders.js','insight.js','omens.js','boats.js','buildings.js','society.js'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f,'utf8'),ctx);const a=new ctx.PlanetSim.Planet({seed:11}),b=new Planet({seed:11});a.runYears(2);b.runYears(2);let md=0;for(let k=0;k<a.N;k++)md=Math.max(md,Math.abs(a.T[k]-b.T[k]));check('Default sliders: climate identical to version 83 (first 2 years)',md<1e-9,'max diff '+md);}
console.log(pass+' passed, '+fail+' failed');
