// WORLD-PERSISTENCE-001 R4. Research only. Single authoritative experimental ledger;
// no game globals, no historical identity inference, no renderer or simulation integration.
import { createHash } from 'node:crypto';
import { endianness } from 'node:os';
const MAX=2_000_000, I32MAX=2147483647, U32MAX=4294967295;
const schema={settlement:Uint32Array,family:Uint32Array,lineage:Uint32Array,parentA:Uint32Array,parentB:Uint32Array,birth:Int32Array,death:Int32Array,home:Uint32Array,occupation:Uint16Array};
export const BYTES_PER_RECORD=Object.values(schema).reduce((n,T)=>n+T.BYTES_PER_ELEMENT,0);
const keys=Object.keys(schema), digest=b=>createHash('sha256').update(b).digest();
function requireThat(ok,msg){if(!ok)throw new Error(msg)}
function int(v,min,max,label){requireThat(Number.isSafeInteger(v)&&v>=min&&v<=max,`invalid ${label}`);return v}
const u32=(v,k)=>int(v,0,U32MAX,k), yr=v=>int(v,0,I32MAX,'year');
function worldId(v){requireThat(typeof v==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(v),'invalid world namespace');return v}

// Apportion only counts, never identities. Family weights are not people or household counts.
// Sorting ties by canonical family ID ensures order-independent rounding. Missing weights are unassigned.
export function apportion(population, lines){
  int(population,0,MAX,'population');requireThat(Array.isArray(lines)&&lines.length<=10000,'invalid lines');
  const seen=new Set(), rows=lines.map(l=>{const id=int(l.id,1,U32MAX,'family id');requireThat(!seen.has(id),'duplicate family');seen.add(id);requireThat(Number.isFinite(l.weight)&&l.weight>=0,'invalid weight');return {id,weight:l.weight}}).sort((a,b)=>a.id-b.id);
  const total=rows.reduce((s,l)=>s+l.weight,0);requireThat(Number.isFinite(total),'weight sum overflow');
  if(total===0)return {population,counts:rows.map(l=>({family:l.id,count:0})),unassigned:population};
  const shares=rows.map(l=>{const q=(l.weight/total)*population;return {family:l.id,count:Math.floor(q),rem:q-Math.floor(q)}});
  const left=population-shares.reduce((s,l)=>s+l.count,0);requireThat(left>=0&&left<=shares.length,'rounding residual invalid');
  shares.sort((a,b)=>b.rem-a.rem||a.family-b.family);for(let i=0;i<left;i++)shares[i].count++;
  return {population,counts:shares.sort((a,b)=>a.family-b.family).map(({family,count})=>({family,count})),unassigned:0};
}
export function projectLegacy(extract){
  requireThat(Array.isArray(extract.settlements),'invalid legacy extract');const seen=new Set();
  return extract.settlements.map(s=>{const settlement=int(s.id,1,U32MAX,'settlement');requireThat(!seen.has(settlement),'duplicate settlement');seen.add(settlement);return {settlement,lineage:int(s.sp,1,U32MAX,'lineage'),...apportion(s.size,(s.hh??[]).map(l=>({id:l.id,weight:l.k}))),provenance:'experimental-count-allocation-not-recorded-individuals'};});
}

// Capacity includes deaths; never reuse an ID. World namespace supplied by caller, not derived from seed.
// Each mutable record has a single authoritative slot. Active agents never own another copy of population.
export class Population {
  #columns;#used=0;#alive=0;#year=0;#revision=0;#settlements;#world;#capacity;
  constructor({world,capacity,settlements,year=0}){
    this.#world=worldId(world);this.#capacity=int(capacity,1,MAX,'capacity');this.#year=yr(year);
    requireThat(Array.isArray(settlements)&&settlements.length>0&&settlements.length<=100000,'invalid settlements');this.#settlements=new Map();
    for(const s of settlements){const id=int(s.id,1,U32MAX,'settlement'),lineage=int(s.lineage,1,U32MAX,'lineage');requireThat(!this.#settlements.has(id),'duplicate settlement');requireThat(Array.isArray(s.families)&&s.families.length<=10000,'invalid families');const fam=new Set([0]);for(const f of s.families){int(f,1,U32MAX,'family');requireThat(!fam.has(f),'duplicate family');fam.add(f)}this.#settlements.set(id,{lineage,families:fam})}
    this.#columns=Object.fromEntries(keys.map(k=>[k,new schema[k](this.#capacity)]));this.#columns.death.fill(-1);
  }
  get world(){return this.#world}get capacity(){return this.#capacity}get used(){return this.#used}get alive(){return this.#alive}get year(){return this.#year}get revision(){return this.#revision}
  get allocatedBytes(){return this.#capacity*BYTES_PER_RECORD}
  #idx(id){return int(id,1,this.#used,'person id')-1}
  #group(s,f,lineage){const t=this.#settlements.get(s);requireThat(t&&t.lineage===lineage&&t.families.has(f),'unknown/incompatible settlement or family');return t}
  #live(id){const i=this.#idx(id);requireThat(this.#columns.death[i]===-1,'person deceased');return i}
  #time(y){yr(y);requireThat(y>=this.#year,'backdated event');requireThat(this.#revision<Number.MAX_SAFE_INTEGER,'revision exhausted')}
  #advance(y){this.#year=y;this.#revision++}
  isAlive(id){return Number.isInteger(id)&&id>0&&id<=this.#used&&this.#columns.death[id-1]===-1}
  get(id){const i=this.#idx(id);return Object.freeze({id,identity:`${this.#world}:${id}`,...Object.fromEntries(keys.map(k=>[k,this.#columns[k][i]]))})}
  // Founders are hypothetical, never assigned inferred ancestry. Birth events use the current supplied year.
  birth({settlement,family=0,lineage,parentA=0,parentB=0,year=this.#year}){
    this.#time(year);requireThat(this.#used<this.#capacity,'capacity exhausted');this.#group(settlement,family,lineage);requireThat(parentA===0||parentA!==parentB,'duplicate parent');
    for(const p of [parentA,parentB])if(p!==0){const i=this.#live(p);requireThat(this.#columns.birth[i]<year&&this.#columns.lineage[i]===lineage,'invalid parent age or lineage')}
    const i=this.#used, row={settlement,family,lineage,parentA,parentB,birth:year,death:-1,home:0,occupation:0};for(const k of keys)this.#columns[k][i]=row[k];this.#used++;this.#alive++;this.#advance(year);return i+1;
  }
  die(id,year=this.#year){this.#time(year);const i=this.#live(id);this.#columns.death[i]=year;this.#columns.home[i]=0;this.#columns.occupation[i]=0;this.#alive--;this.#advance(year)}
  migrate(id,settlement,family=0,year=this.#year){this.#time(year);const i=this.#live(id);this.#group(settlement,family,this.#columns.lineage[i]);this.#columns.settlement[i]=settlement;this.#columns.family[i]=family;this.#columns.home[i]=0;this.#advance(year)}
  assign(id,{home=0,occupation=0,year=this.#year}){this.#time(year);const i=this.#live(id);u32(home,'home');int(occupation,0,65535,'occupation');this.#columns.home[i]=home;this.#columns.occupation[i]=occupation;this.#advance(year)}
  // home/occupation are experimental numeric references; no housing capacity or job registry yet.
  census(){const by=new Map(),c=this.#columns;let alive=0;for(let i=0;i<this.#used;i++)if(c.death[i]===-1){const k=`${c.settlement[i]}:${c.family[i]}`;by.set(k,(by.get(k)||0)+1);alive++}return {alive,dead:this.#used-alive,groups:[...by].sort((a,b)=>a[0].localeCompare(b[0],'en'))}}
  ancestry(id,{limit=64}={}){this.#idx(id);int(limit,1,10000,'ancestry limit');const seen=new Set(),queue=[id],ids=[];let cursor=0;while(cursor<queue.length&&ids.length<limit){const p=queue[cursor++];if(seen.has(p))continue;seen.add(p);ids.push(p);const i=p-1;for(const k of ['parentA','parentB'])if(this.#columns[k][i]&&!seen.has(this.#columns[k][i]))queue.push(this.#columns[k][i])}return {ids,truncated:queue.slice(cursor).some(p=>!seen.has(p))}}
  #metadata(){return {version:1,world:this.#world,capacity:this.#capacity,used:this.#used,alive:this.#alive,year:this.#year,revision:this.#revision,settlements:[...this.#settlements].map(([id,s])=>({id,lineage:s.lineage,families:[...s.families].filter(f=>f!==0)}))}}
  // Compact binary snapshot. SHA-256 is integrity, not authentication. Only little-endian hosts supported.
  save(){requireThat(endianness()==='LE','unsupported byte order');const head=Buffer.from(JSON.stringify(this.#metadata())),prefix=Buffer.alloc(8);prefix.write('WPI4',0);prefix.writeUInt32LE(head.length,4);const body=Buffer.concat([prefix,head,...keys.map(k=>Buffer.from(this.#columns[k].buffer,0,this.#used*schema[k].BYTES_PER_ELEMENT))]);return Buffer.concat([body,digest(body)])}
  fingerprint(){return this.save().subarray(-32).toString('hex')}
  static load(buffer){requireThat(endianness()==='LE','unsupported byte order');requireThat(Buffer.isBuffer(buffer)&&buffer.length>=40&&buffer.length<=MAX*BYTES_PER_RECORD+10_000_040,'invalid snapshot size');const body=buffer.subarray(0,-32);requireThat(digest(body).equals(buffer.subarray(-32)),'checksum mismatch');requireThat(body.toString('ascii',0,4)==='WPI4','wrong magic');const n=body.readUInt32LE(4);requireThat(n>0&&n<=10_000_000&&8+n<=body.length,'invalid header size');const m=JSON.parse(body.toString('utf8',8,8+n));requireThat(m.version===1,'unsupported version');int(m.capacity,1,MAX,'capacity');int(m.used,0,m.capacity,'used');int(m.alive,0,m.used,'alive');int(m.revision,m.used,Number.MAX_SAFE_INTEGER,'revision');requireThat(body.length===8+n+m.used*BYTES_PER_RECORD,'wrong payload length');const p=new Population(m);let off=8+n;
    for(const k of keys){const bytes=m.used*schema[k].BYTES_PER_ELEMENT;body.copy(Buffer.from(p.#columns[k].buffer),0,off,off+bytes);off+=bytes}p.#used=m.used;p.#revision=m.revision;let alive=0;const c=p.#columns;
    for(let i=0;i<m.used;i++){p.#group(c.settlement[i],c.family[i],c.lineage[i]);yr(c.birth[i]);requireThat(c.birth[i]<=p.#year,'future birth');const d=c.death[i];requireThat(d===-1||(d>=c.birth[i]&&d<=p.#year),'invalid death');if(d===-1)alive++;else requireThat(c.home[i]===0&&c.occupation[i]===0,'deceased assignment');requireThat(c.parentA[i]===0||c.parentA[i]!==c.parentB[i],'duplicate parent');for(const k of ['parentA','parentB']){const parent=c[k][i];if(!parent)continue;requireThat(parent<=i,'invalid parent id or cycle');const j=parent-1;requireThat(c.birth[j]<c.birth[i]&&c.lineage[j]===c.lineage[i]&&(c.death[j]===-1||c.death[j]>=c.birth[i]),'invalid parent history')}}requireThat(alive===m.alive,'census mismatch');p.#alive=alive;return p;
  }
}

// Bounded observational selection. Supplied candidate feed is NOT a spatial index; R5 must supply it.
// No copies of authoritative state; membership is just IDs, cleared on world/incarnation change.
export class ActiveView {
  #population;#ids=[];#cap;#candidateCap;
  constructor(population,{cap=200,candidateCap=5000}={}){requireThat(population instanceof Population,'invalid population');this.#population=population;this.#cap=int(cap,0,10000,'active cap');this.#candidateCap=int(candidateCap,1,100000,'candidate cap')}
  select(candidates){requireThat(Array.isArray(candidates)&&candidates.length<=this.#candidateCap,'candidate budget exceeded');const seen=new Map();for(const v of candidates){requireThat(Number.isFinite(v.priority),'invalid priority');if(!this.#population.isAlive(v.id))continue;seen.set(v.id,Math.max(seen.get(v.id)??-Infinity,v.priority))}const ids=[...seen].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,this.#cap).map(x=>x[0]);this.#ids=ids;return this.ids()}
  ids(){return this.#ids.filter(id=>this.#population.isAlive(id))}
  records(){return this.ids().map(id=>this.#population.get(id))}
  clear(){this.#ids=[]}
  replace(population){requireThat(population instanceof Population,'invalid population');this.#population=population;this.clear()}
}
