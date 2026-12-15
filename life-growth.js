// LIFE-SLICE-1 · isolated growth interpreter. No dependency on the page, world clock or save layer.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LifeGrowth = api;
})(globalThis, function () {
  'use strict';
  const Q = 65536;
  const tissues = ['structure','matrix','fibre','transport','exchange','store','pigment','sense'];
  // Per mass quantum. Construction and maintenance costs are in raw Q16.16 energy.
  const build = [8,4,6,7,5,3,9,12].map(n => n*Q);
  const rent = [2,1,3,5,4,1,2,8].map(n => n*256);
  const sum = a => a.reduce((s,x)=>s+x,0);
  const zeros = () => Array(8).fill(0);
  const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0);
  function check(ok, why) { if (!ok) throw new RangeError(why); }
  function integer(x,lo=0,hi=2147483647) {
    check(Number.isSafeInteger(x) && x>=lo && x<=hi,'integer out of range');
    return x;
  }
  function div(n,d) {
    check(Number.isSafeInteger(n) && Number.isSafeInteger(d) && d>0,'unsafe ratio');
    const a=Math.abs(n), rem=a%d, q=(a-rem)/d;
    return Math.sign(n)*(q+Number(rem*2>d || (rem*2===d && q%2===1))) || 0;
  }
  function array(a,n,fn) {
    check(Array.isArray(a) && a.length===n,'wrong arity');
    for(let i=0;i<n;i++) fn(a[i]);
  }
  function mix(a) {
    array(a,8,x=>integer(x,0,255));
    check(sum(a)>0,'empty tissue mixture');
  }
  function span(a,max) {
    array(a,2,x=>integer(x,0,max)); check(a[0]<=a[1],'inverted range');
  }
  function arity(a,types) {
    check(Array.isArray(a) && Object.hasOwn(types,a[0]) && typeof a[0]==='string' &&
      a.length===types[a[0]]+1,'invalid operation or arity');
  }
  function validate(g) {
    check(g && Array.isArray(g.rules),'program required');
    integer(g.rules.length,1,48);
    mix(g.seed.mix); integer(g.seed.field,0,255);
    for(const r of g.rules) {
      integer(r.depth,0,4); span(r.age,63); span(r.field,255); integer(r.spacing,0,255);
      const p=r.pattern, e=r.effect;
      arity(p,{single:0,mirror:1,radial:2,repeat:3});
      if(p[0]==='mirror') integer(p[1],0,2);
      if(p[0]==='radial') { integer(p[1],1,8); integer(p[2],0,3); }
      if(p[0]==='repeat') { integer(p[1],1,8); integer(p[2],1,64); integer(p[3],1,256); }
      arity(e,{bud:3,thicken:2,fuse:1,emit:2,route:2,reclaim:1});
      switch(e[0]) {
        case 'bud':
          array(e[1],3,x=>integer(x,-256,256)); check(dot(e[1],e[1])>0,'zero offset');
          integer(e[2],1,32); mix(e[3]); break;
        case 'thicken': integer(e[1],0,2); integer(e[2],1,32); break;
        case 'emit': integer(e[1],0,1); integer(e[2],-255,255); break;
        case 'route': integer(e[1],0,7); integer(e[2],0,7); break;
        case 'fuse': integer(e[1],1,512); break;
        case 'reclaim': integer(e[1],1,255); break;
      }
    }
    return true;
  }
  const schedules=new WeakMap();
  function compile(source) {
    validate(source);
    // Copy validated data so later edits cannot alter a running program.
    const g=JSON.parse(JSON.stringify(source));
    function freeze(o) {
      if(o && typeof o==='object') { Object.values(o).forEach(freeze); Object.freeze(o); }
      return o;
    }
    // Keep rule ordinals in the original program, even on sparse schedules.
    const byAge=Array.from({length:64},()=>[]);
    for(const entry of g.rules.entries()){
      const [first,last]=entry[1].age;
      for(let i=first;i<=last;i++)byAge[i].push(entry);
    }
    schedules.set(g,byAge);
    return freeze(g);
  }
  // One clockwise turn, sampled at each allowed order. No host trig in the simulation.
  const circle=[null,[[65536,0]],[[65536,0],[-65536,0]],
    [[65536,0],[-32768,56756],[-32768,-56756]],
    [[65536,0],[0,65536],[-65536,0],[0,-65536]],
    [[65536,0],[20252,62328],[-53020,38521],[-53020,-38521],[20252,-62328]],
    [[65536,0],[32768,56756],[-32768,56756],[-65536,0],[-32768,-56756],[32768,-56756]],
    [[65536,0],[40861,51238],[-14583,63893],[-59046,28435],[-59046,-28435],[-14583,-63893],[40861,-51238]],
    [[65536,0],[46341,46341],[0,65536],[-46341,46341],[-65536,0],[-46341,-46341],[0,-65536],[46341,-46341]]];
  function pattern(p,frame) {
    const [kind,n,stride]=p;
    if(kind==='mirror') return [frame,frame.map((v,i)=>i===n?-v:v)];
    if(kind==='repeat') return Array.from({length:n},(_,i)=>[frame[0],frame[1],frame[2]+i*stride]);
    if(kind==='radial') return circle[n].map(([c,s])=>{
      let [x,y,z]=frame;
      for(let j=0;j<stride;j++) [x,y]=[-y,x];
      return [div(x*c-y*s,Q),div(x*s+y*c,Q),z];
    });
    return [frame];
  }
  const dist2=(a,b)=>a.reduce((s,x,i)=>s+(x-b[i])**2,0);
  function zone(parent,pos,path,composition,field) {
    return {parent:parent?.path??null,depth:parent?parent.depth+1:0,path,pos,
      tissue:composition.slice(),fields:[field,0],axes:[1,1,1],links:[],routes:[]};
  }
  function debit(b,m) {
    const cost=dot(m,build), mass=sum(m);
    check(b.stock>=mass && b.energy>=cost,'unpaid tissue');
    b.stock-=mass; b.energy-=cost; b.construction+=cost;
  }
  function create(g,id,stock,energy,water) {
    validate(g);
    const b={id:integer(id),age:0,stock:integer(stock,1,1000000),energy:integer(energy),
      water:integer(water),vapour:0,debris:0,construction:0,upkeep:0,heat:0,
      performance:Q,shortfall:0,damage:0,dead:false,capHits:0,zones:[]};
    debit(b,g.seed.mix);
    b.zones.push(zone(null,[0,0,0],'0',g.seed.mix,g.seed.field));
    return b;
  }
  const within=(value,[lo,hi])=>value>=lo && value<=hi;
  function contents(b) {
    const m=zeros();
    for(const z of b.zones) z.tissue.forEach((n,i)=>m[i]+=n);
    return m;
  }
  function release(b,z,i,n) {
    integer(n,0,z.tissue[i]); z.tissue[i]-=n; b.debris+=n;
  }
  function grow(b,g,delta) {
    const rules=schedules.get(g)?.[b.age]??Array.from(g.rules.entries());
    if(!rules.length)return;
    const plans=[],changes=[],reclaims=[],occupied=b.zones.map(z=>z.pos);
    let slots=128-b.zones.length;
    // Previous-interval reads only. Graph insertion order is stable parent birth order.
    for(const z of b.zones) for(const [index,r] of rules) {
      if(z.depth!==r.depth || !within(b.age,r.age) || !within(z.fields[0],r.field)) continue;
      const [op,a,v,m]=r.effect;
      if(op==='bud'||op==='thicken') {
        const bud=op==='bud', copies=pattern(r.pattern,bud?a:[1,0,0]);
        if(bud && (slots<copies.length || z.depth>=4)) { b.capHits++; continue; }
        const positions=copies.map(d=>d.map((x,i)=>x+z.pos[i]));
        const gap=Math.max(1,r.spacing)**2;
        if(bud && positions.some((pos,i)=>occupied.some(o=>dist2(o,pos)<gap) ||
          positions.slice(0,i).some(o=>dist2(o,pos)<gap))) continue;
        const units=bud?m:z.tissue.map(x=>Number(x>0));
        // Linear Q8 taper to a fraction of the first copy, rounded to mass quanta.
        // The group still commits atomically under scarcity.
        const weights=copies.map((_,i)=>r.pattern[0]==='repeat' && copies.length>1
          ? Math.max(1,div(v*(256*(copies.length-1-i)+r.pattern[3]*i),256*(copies.length-1))) : 1);
        const group=units.map(x=>x*sum(weights));
        if(!sum(group)) continue;
        if(bud) { slots-=copies.length; occupied.push(...positions); }
        plans.push({z,index,bud,positions,weights,units,group,axis:a,want:r.pattern[0]==='repeat' && copies.length>1?1:v,cost:dot(group,build),mass:sum(group)});
      } else if(op==='emit') {
        changes.push(()=>{z.fields[a]=Math.min(255,Math.max(0,z.fields[a]+v));});
      } else if(op==='route' && z.tissue[7]) {
        changes.push(()=>{const code=8*a+v;if(!z.routes.includes(code)) z.routes.push(code);});
      } else if(op==='reclaim') {
        const amounts=z.tissue.map(x=>Math.floor(x*a/256));
        reclaims.push(()=>amounts.forEach((n,i)=>release(b,z,i,Math.min(n,z.tissue[i]))));
      } else if(op==='fuse') {
        const neighbor=b.zones.find(o=>o!==z && dist2(z.pos,o.pos)<=a*a);
        if(neighbor) changes.push(()=>{
          if(!z.links.includes(neighbor.path)) {z.links.push(neighbor.path);neighbor.links.push(z.path);}
        });
      }
    }
    // Resolve reclamation on the original tissue only. Overlapping requests
    // cannot debit new growth, and debris never funds another bud here.
    for(const reclaim of reclaims)reclaim();
    if(plans.length)allocate(b,plans,delta);
    for(const p of plans) if(p.count) {
      const paid=p.group.map(x=>x*p.count);
      debit(b,paid);
      if(p.bud) p.positions.forEach((pos,i)=>{
        const path=[p.z.path,b.age,p.index,i].join('.');
        b.zones.push(zone(p.z,pos,path,p.units.map(n=>n*p.count*p.weights[i]),p.z.fields[1]));
      });
      else {
        p.z.axes[p.axis]+=p.count*sum(p.weights);
        paid.forEach((n,i)=>p.z.tissue[i]+=n);
      }
    }
    for(const change of changes) change();
  }
  function allocate(b,plans,delta) {
    // Hold this interval's old rent, heat and water first. New tissue must
    // also be operable. Ignore prospective insulation gains when admitting
    // groups. Charge exact post-growth flux once, in step(), never here.
    const old=contents(b),due=flux(old,delta),insulation=8+old[2];
    let stock=b.stock,energy=b.energy-due.upkeep-due.heat,water=b.water-due.water;
    if(energy<0||water<0)return;
    const heatUnit=delta*8*Q;
    // A tie rounded down can become a tie rounded up after adding an odd
    // integer. Keep that last unit only where the previous value was a tie.
    const tieDown=(old[4]*heatUnit-due.heat*insulation)*2===insulation;
    let mass=0,cost=0,waterCost=0;
    for(const p of plans){
      const extra=p.group[4]*heatUnit;
      p.cost+=dot(p.group,rent)+Math.ceil(extra/insulation)+Number(tieDown&&extra>0);
      p.water=p.group[4]*64;
      mass+=p.mass*p.want;cost+=p.cost*p.want;waterCost+=p.water*p.want;
    }
    // One rational share of all three budgets. Allocate intact symmetry
    // groups by largest remainder, ties in parent and rule order.
    let num=1n,den=1n;
    for(const [have,need] of [[stock,mass],[energy,cost],[water,waterCost]]){
      if(have<need&&BigInt(have)*den<BigInt(need)*num){num=BigInt(have);den=BigInt(need);}
    }
    for(const p of plans){
      const scaled=BigInt(p.want)*num;
      p.count=Number(scaled/den);p.rem=scaled%den;
      stock-=p.count*p.mass;energy-=p.count*p.cost;water-=p.count*p.water;
    }
    for(const p of plans.slice().sort((a,b)=>a.rem===b.rem?0:a.rem>b.rem?-1:1)){
      if(p.rem&&stock>=p.mass&&energy>=p.cost&&water>=p.water){
        p.count++;stock-=p.mass;energy-=p.cost;water-=p.water;
      }
    }
  }
  function flux(m,delta) {
    // Exchange area times imposed temperature difference, attenuated by fibre mass.
    const area=m[4], insulation=8+m[2];
    return {area,heat:div(area*integer(delta,0,255)*8*Q,insulation),
      upkeep:dot(m,rent),water:area*64};
  }
  function damage(b,m) {
    // A repeated deficit loses up to a quarter of living mass per interval
    // (at least one quantum). Retire tips before their parents so remaining
    // sites stay connected. Removed tissue enters the same debris ledger.
    let left=Math.ceil(sum(m)*(Q-b.performance)/(4*Q));
    b.damage+=left;
    while(left){
      const z=b.zones.at(-1);
      for(let i=z.tissue.length-1;i>=0&&left;i--){
        const n=Math.min(left,z.tissue[i]);
        release(b,z,i,n);left-=n;
      }
      if(sum(z.tissue))break;
      b.zones.pop();
      for(const other of b.zones)if(other.links.length)other.links=other.links.filter(p=>p!==z.path);
    }
  }
  function step(b,g,delta) {
    if(b.dead)return;
    integer(delta,0,255);
    if(b.age<64)grow(b,g,delta);
    const m=contents(b),due=flux(m,delta),bill=due.upkeep+due.heat;
    const paid=Math.min(b.energy,due.upkeep);
    b.upkeep+=paid;b.energy-=paid;
    const heat=Math.min(b.energy,due.heat),water=Math.min(b.water,due.water);
    b.energy-=heat;b.heat+=heat;b.water-=water;b.vapour+=water;
    const fraction=(have,need)=>have>=need?Q:Math.min(Q-1,div(have*Q,need));
    b.performance=Math.min(fraction(paid+heat,bill),fraction(water,due.water));
    b.shortfall=b.performance===Q?0:b.shortfall+1;
    if(b.shortfall>1)damage(b,m);
    b.dead=!(b.shortfall>1?contents(b)[4]:due.area);
    b.age++;
  }
  return Object.freeze({Q,tissues:Object.freeze(tissues),compile,create,contents,step,release,flux});
});
