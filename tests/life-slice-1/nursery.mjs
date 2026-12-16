import assert from 'node:assert/strict';
import G from '../../life-growth.js';
import {nursery,season,weather,shoreline,capture} from '../../life/nursery.mjs';
import {habitats} from '../../life/habitat.mjs';
import {capacity,inherit,word} from '../../life/heredity.mjs';
import {growthSource,grownBody} from '../../life/programs.mjs';
import {audit,digest} from './shore-ledger.mjs';
import {appearance,familyAppearances} from '../../life/appearance.mjs';

{
  const original=growthSource(0),a=structuredClone(original),b=structuredClone(original);
  const bud=p=>p.rules.find(r=>r.effect[0]==='bud');
  bud(a).effect[1][0]-=4;bud(b).effect[2]++;
  const base=appearance(original),left=appearance(a),right=appearance(b);
  assert.deepEqual(appearance(G.compile(original)),base);
  assert.notEqual(left.taper,base.taper);assert.equal(right.taper,base.taper);
  assert.notEqual(right.girth,base.girth);assert.equal(left.soft,right.soft);
  const one={id:1,line:0,program:a},two={id:2,line:0,program:b};
  const mean=familyAppearances([one],[two]);
  assert.deepEqual(mean,familyAppearances([two,one],[]));
  assert(Math.abs(mean[0].taper-(left.taper+right.taper)/2)<1e-9);
  bud(a).effect[1][0]+=4;assert.deepEqual(appearance(a),base);
  assert(appearance(growthSource(1)).soft<.2&&appearance(growthSource(2)).soft>.9);
}

const defaults={G,world:1,region:100};
const supply=[295,2140*G.Q,256*400];
const water={current:0,delta:3,supply},empty={...water,supply:[0,0,0]};
const opening=[6144,90000*G.Q,36*G.Q];
for(const [index,n] of [36,44,36].entries()){
  assert.deepEqual(capacity(growthSource(index)),{reject:null,sites:n});
  const b=grownBody(G,32,index),before=capture(b,0);
  b.performance=0;assert(capture(b,0)<before);
}
assert.throws(()=>digest({a:0.1}));
assert.equal(digest({b:22,a:null}),digest({a:null,b:22}));
const control=nursery(defaults),reverse=nursery({...defaults,reverse:true});
const arrivals=[];
const watched=nursery({...defaults,trace:(event,rows)=>arrivals.push(rows)});
const pristine=watched.state();
const projected=watched.looks();
projected[0].soft=-1;
assert.deepEqual(watched.looks(),watched.view().residents.map(a=>a.look));
assert(!JSON.stringify(pristine).includes('"look"'));
for(let i=0;i<100;i++){
  const v=watched.view();v.residents[0].body.zones[0].tissue.fill(0);
  assert.deepEqual(v.residents.map(a=>a.pending),[true,true,true]);
}
assert.deepEqual(watched.state(),pristine);
assert.throws(()=>control.step({...water,supply:[1,-1,0]}),/climate/);
assert.deepEqual(pristine,control.state());
const history=[];
let resource=opening.slice(),previews=0;
for(let i=0;i<season*5;i++){
  const prev=watched.view();
  const pending=prev.residents.filter(a=>a.pending);
  if(i%3===0){watched.view();watched.view();}
  for(const n of [watched,control,reverse])assert.equal(n.step(water),true);
  if(pending.length){
    const rows=arrivals.shift();
    assert.equal(rows.length,pending.length);
    for(let j=0;j<rows.length;j++){
      const a=rows[j],p=pending[j];
      assert.deepEqual(appearance(a.program),p.look);
      for(const prop of ['identity','reservation','body','id','line','parent','edit'])assert.deepEqual(a[prop],p[prop]);
      previews++;
    }
  }
  assert.equal(arrivals.length,0);
  resource=resource.map((v,j)=>v+supply[j]);
  const s=control.state();
  audit(s,resource);
  const h=digest(s);
  assert.equal(digest(watched.state()),h,'projection changed history at '+i);
  assert.equal(digest(reverse.state()),h,'actor order changed shared competition at '+i);
  history.push(h);
  if(i===season-1){
    assert.equal(s.active.length,0);
    assert.equal(s.reserved.length,3);
    assert(s.reserved.every(a=>a.saved));
    const past=prev.residents.filter(a=>a.generation===0);
    assert(past.every(a=>watched.view().residents.every(b=>b.id!==a.id)));
    const fault=structuredClone(s);fault.pool[1]++;
    assert.throws(()=>audit(fault,resource));
    const repeated=structuredClone(s);repeated.reserved.push(s.reserved[0]);
    assert.throws(()=>audit(repeated,resource));
  }
}
const s=control.state();
assert.equal(s.census.proposed,15);
assert(s.census.changed>0&&s.census.rejected===0);
assert(s.years.some(y=>y.residents.some(a=>a.zones!==[36,44,36][a.line])));
assert(s.events.some(e=>e.kind==='birth'&&new Set(e.tickets.map(t=>t.eggs)).size>1));
assert.equal(s.census.activations,previews);
assert.equal(s.census.returns,15);

// No genetic edits. Compare climate under identical birth rolls and ensure
// cloned parents still pay their own way. No renderer names enter the draw.
const cold=nursery({...defaults,mutation:false}),warm=nursery({...defaults,mutation:false});
for(let i=0;i<season*3;i++){
  warm.step(water);cold.step({...water,delta:16});
}
const births=n=>n.view().events.filter(e=>e.kind==='birth');
assert(births(warm).every(e=>e.edit===null));
assert.equal(births(warm)[0].roll,births(cold)[0].roll);
assert.notDeepEqual(births(warm).map(e=>e.tickets),births(cold).map(e=>e.tickets));
for(const a of warm.state().reserved)assert.deepEqual(a.program,growthSource(a.line));

const dry=nursery(defaults);
for(let i=0;i<season*10&&!dry.view().halt;i++)dry.step({...empty,delta:30});
assert.equal(dry.view().halt,'No survivors');
assert.equal(dry.view().residents.length,0);
assert(dry.state().census.deaths>0);
const frozen=dry.state();assert(!dry.step(water));assert.deepEqual(dry.state(),frozen);
audit(frozen,opening);
// Excess demand is technical, never an ecological death or a rerolled child.
const excess=nursery({...defaults,propose:p=>({source:{...p,rules:Array(49).fill(p.rules[0])},edit:null})});
for(let i=0;i<4;i++)excess.step(water);
const shut=excess.state();
assert.equal(shut.census.rejected,1);assert.equal(shut.census.deaths,0);
assert.equal(shut.census.births,0);assert.equal(shut.halt,'Growth limit reached');
assert(!excess.step(water));
assert.deepEqual(shut,excess.state());
const over=growthSource(0);
over.rules=Array.from({length:8},(_,i)=>({age:[Math.floor(i/2),Math.floor(i/2)],
  depth:Math.floor(i/2),field:[0,255],spacing:1,pattern:['mirror',2],effect:['bud',[1,0,1],1,[1,0,0,0,0,0,0,0]]}));
assert.equal(capacity(over).reject,'zones');
over.rules[0].depth=4;assert.equal(capacity(over).reject,'depth');
over.rules[0].age=[64,64];assert.equal(capacity(over).reject,'intervals');

const p={step_:48,W:4,H:3,N:12,life:true,p:{seed:1,ocean:.6,geo:0},curU:[1,1,1]};
for(const [field,value] of Object.entries({elev:-5,Ts:20,veg:.8,soil:.85,cloud:.1,ice:0}))p[field]=Array(12).fill(value);
p.elev[4]=3;assert.equal(shoreline(p),4);
const b={planet:p,home:true,claimed:true},sys={bodies:[b]},pristineP=structuredClone(p);
const host=habitats(G);
assert.equal(host.read(p),null);
host.start(sys);
assert.equal(host.location(p),4);
for(let i=0;i<40;i++)host.read(p);
assert.deepEqual(p,pristineP);
assert(!host.advance(b));p._half=true;p.step_++;assert(!host.advance(b));p._half=false;
assert(host.advance(b));assert(!host.advance(b));assert.equal(host.read(p).tick,1);
const saved=host.snapshot(p).history;
p.p.geo=100;p.step_++;assert(!host.advance(b));
assert(host.read(p).locked);assert.deepEqual(host.snapshot(p).history,saved);
p.step_++;p.p.geo=1;assert(host.advance(b));assert.equal(host.read(p).tick,2);
assert.equal(host.read(p).skipped,1);
p.step_+=5;assert(!host.advance(b));assert.equal(host.read(p).residents.length,0);
assert.equal(host.read(p).halt,'World time changed');
const noLand={...p,elev:Array(12).fill(-1)};assert.equal(shoreline(noLand),-1);
console.log('PASS shared resource commits',history.length,'projected then promoted',previews,
  'digest',digest(history),'intake',weather(p,4).supply);
console.log('PASS exact ledgers, genuine climate response, clone control, stale and skipped steps, three technical caps, extinction');
