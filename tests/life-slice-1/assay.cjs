'use strict';
// T35. No renderer, controller, town, save or external resource.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs');
const G=require('../../life-growth'),Q=65536;
const add=a=>a.reduce((x,y)=>x+y,0);
const root=[4,3,0,1,5,1,0,1], coat=[1,0,1,0,0,0,0,0];
const rule=(age,effect,pattern=['single'])=>({depth:0,age:[age,age],field:[1,1],spacing:4,pattern,effect});
const program=G.compile({seed:{field:1,mix:root},rules:[
  rule(0,['emit',1,2]),
  rule(1,['bud',[12,0,0],2,coat],['radial',4,0]),
  rule(2,['route',7,0])
]});
// Constant two-block environmental tape. Each cell of the sealed region has
// a fixed gradient for 64 growth intervals and 48 maintenance intervals.
const tape=[
  [10,10,10,10,10,10,10,10],[10,10,10,10,10,10,10,10],
  [10,10,10,10,10,10,10,10],[10,10,10,10,10,10,10,10],
  [20,20,20,20,20,20,20,20],[20,20,20,20,20,20,20,20],
  [20,20,20,20,20,20,20,20],[20,20,20,20,20,20,20,20]
];
// Typed prefix encoding with signed little-endian 32-bit numbers and ASCII keys.
function hash(value) {
  const h=crypto.createHash('sha256'),buf=Buffer.alloc(4);
  function int(n){assert(Number.isSafeInteger(n));buf.writeInt32LE(n);h.update(buf);}
  function encode(v){
    if(v===null)return int(0);
    if(typeof v==='number'){int(1);return int(v);}
    if(typeof v==='boolean'){int(2);return int(+v);}
    if(typeof v==='string'){int(3);int(v.length);h.update(v,'ascii');return;}
    if(Array.isArray(v)){int(4);int(v.length);return v.forEach(encode);}
    const keys=Object.keys(v).sort();int(5);int(keys.length);
    for(const k of keys){encode(k);encode(v[k]);}
  }
  encode(value);return h.digest('hex');
}
const positions=[[12,0,0],[0,12,0],[-12,0,0],[0,-12,0]];
function audit(b,old,interval,delta,cut){
  const grown=interval>=2, total=grown?5:1;
  assert.equal(b.zones.length,total,'phantom bud');
  let mass=0;
  for(const [i,z] of b.zones.entries()){
    assert.equal(z.path,i?'0.1.1.'+(i-1):'0');
    assert.equal(z.parent,i?'0':null);
    assert.deepEqual(z.pos,i?positions[i-1]:[0,0,0]);
    assert.deepEqual(z.tissue,i?[2,0,cut?0:2,0,0,0,0,0]:root,'unpaid or missing volume');
    assert.deepEqual(z.fields,i?[2,0]:[1,2]);
    assert.deepEqual(z.routes,!i&&interval>=3?[56]:[]);
    mass+=add(z.tissue);
  }
  assert.equal(b.age,interval);
  assert.equal(b.dead,false);
  assert.equal(b.capHits,0);
  assert.equal(b.debris,cut?8:0);
  assert.equal(mass+b.stock+b.debris,128,'sealed mass');
  assert.equal(b.construction,(grown?203:91)*Q);
  // Independent closed form, never read G.flux or the interpreter cost table.
  const rent=(45+(grown?40:0)-(cut?24:0))*256;
  assert.equal(b.upkeep-old.upkeep,rent,'free upkeep');
  const expected=(delta===20?100:50)/(grown&&!cut?2:1);
  assert.equal(b.heat-old.heat,expected*Q,'heat transfer');
  assert.equal(b.water+ b.vapour,10*Q);
  assert.equal(b.vapour,interval*320);
  assert.equal(b.energy+b.upkeep+b.construction+b.heat,10000*Q,'sealed energy');
  return [b.id,hash(b.zones),mass,b.stock,b.debris,b.energy,b.construction,b.upkeep,b.heat,b.water,b.vapour,+b.dead];
}
function run(fault,reverse=false){
  const seed=1;
  const bodies=Array.from({length:32},(_,i)=>G.create(program,i+seed,128,10000*Q,10*Q));
  const history=[];
  let forks;
  for(let interval=1;interval<=112;interval++){
    if(interval===65) forks=structuredClone(bodies);
    const rows=[];
    for(let j=0;j<32;j++){
      const i=reverse?31-j:j,b=bodies[i],x=(i+seed)%8,y=2*Math.floor(i/8);
      const delta=tape[y][x],cut=interval>=65 && (i&8)!==0;
      const old={upkeep:b.upkeep,heat:b.heat};
      if(interval===65 && cut)for(const z of b.zones)G.release(b,z,2,z.tissue[2]);
      G.step(b,program,delta);
      if(fault && !i && interval===2){
        if(fault==='phantom')b.zones.push(structuredClone(b.zones[1]));
        if(fault==='free'){b.energy+=b.upkeep-old.upkeep;b.upkeep=old.upkeep;}
      }
      const row=audit(b,old,interval,delta,cut);
      if(forks){
        const twin=forks[i],prior=twin.heat;
        G.step(twin,program,delta);
        assert.equal(twin.id,b.id);
        assert.equal(twin.heat-prior,(b.heat-old.heat)/(cut?2:1));
        if(!cut)assert.deepEqual(twin,b);
      }
      rows[i]=[x,y,...row];
    }
    history.push({interval,digest:hash(rows),rows});
  }
  return history;
}
const start=process.cpuUsage();
const history=run();
const cpu=process.cpuUsage(start);
const peak=process.resourceUsage().maxRSS;
const replay=run(null,true);
for(let i=0;i<112;i++) assert.equal(history[i].digest,replay[i].digest,'replay '+(i+1));
assert.throws(()=>run('phantom'),/phantom bud/);
assert.throws(()=>run('free'),/free upkeep/);
const trace={seed:1,columns:'x y id graphSHA256 tissue stock debris energy construction upkeep heat water vapour dead',history};
if(process.argv[2])fs.writeFileSync(process.argv[2],require('node:zlib').gzipSync(JSON.stringify(trace)),{flag:'wx'});
console.log(JSON.stringify({node:process.version,platform:process.platform,organisms:32,boundaries:history.length,
  replayMatches:112,mutantsRejected:2,terminal:history.at(-1).digest,series:hash(history.map(r=>r.digest)),
  firstRunCpuUs:cpu.user+cpu.system,processPeakKiB:peak,traceBytes:Buffer.byteLength(JSON.stringify(trace))}));
