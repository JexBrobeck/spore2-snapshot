// WPI R5 research: fixed-cohort, staged causal agency; no production imports.
import {createHash} from 'node:crypto';
import {Population} from './population-r4.mjs';
export const ACTION=Object.freeze({NONE:0,EAT:1,WORK:2,REST:3,SOCIAL:4,WAIT:5});
export const DENIAL=Object.freeze({NONE:0,FOOD:1,JOB:2,PARTNER:3});
export const STRIDE=6; // hunger, energy, isolation, bond, last action, denial
export const MAX_SLICE=10000, MAX_GROUPS=128;
const MAX_STOCK=1_000_000_000_000, DEAD=65535, MAX_EPOCH=0xffffffff;
const hash=b=>createHash('sha256').update(b).digest();
const req=(v,m)=>{if(!v)throw Error(m)};
const integer=(v,min,max,label)=>{req(Number.isSafeInteger(v)&&v>=min&&v<=max,`invalid ${label}`);return v};
const clamp=n=>Math.max(0,Math.min(100,n));
const mix=x=>{x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0};
const seedOf=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
function validateState(s,groups,partners){
  req(s instanceof Uint8Array&&s.length===groups.length*STRIDE,'invalid state length');
  for(let i=0;i<groups.length;i++){
    const o=i*STRIDE;for(let k=0;k<4;k++)req(s[o+k]<=100,'invalid need or bond');
    req(s[o+4]<=ACTION.WAIT&&s[o+5]<=DENIAL.PARTNER,'invalid action or denial');
    if(groups[i]===DEAD)for(let k=0;k<STRIDE;k++)req(s[o+k]===0,'deceased agency');
    if(partners[i]===0)req(s[o+3]===0,'unpaired bond');
    else req(s[o+3]===s[(partners[i]-1)*STRIDE+3],'asymmetric bond');
  }
}
// Pairing is synthetic, deterministic and fixed for this experiment, not a historical kinship claim.
// Both partners must independently choose SOCIAL in the same committed prior state.
export class Agency {
  #ledger;#ledgerBytes;#groups;#groupBySlot;#partners;#workers;#state;#draft;#epoch=0;#pending=null;#last=null;
  constructor(population,{settlements,initial=null,epoch=0}={}){
    req(population instanceof Population,'invalid R4 population');
    this.#ledgerBytes=population.save();this.#ledger=Population.load(this.#ledgerBytes);
    this.#epoch=integer(epoch,0,MAX_EPOCH,'epoch');
    req(Array.isArray(settlements)&&settlements.length>0&&settlements.length<=MAX_GROUPS,'invalid resource groups');
    this.#groups=settlements.map(g=>({id:integer(g.id,1,0xffffffff,'settlement id'),stock:integer(g.stock,0,MAX_STOCK,'stock'),storage:integer(g.storage,0,MAX_STOCK,'storage'),jobs:integer(g.jobs,0,2_000_000,'jobs')})).sort((a,b)=>a.id-b.id);
    const index=new Map();this.#groups.forEach((g,i)=>{req(!index.has(g.id)&&g.stock<=g.storage,'duplicate group or stock beyond storage');index.set(g.id,i)});
    const n=this.#ledger.used;this.#groupBySlot=new Uint16Array(n);this.#groupBySlot.fill(DEAD);this.#partners=new Uint32Array(n);this.#workers=new Uint8Array(n);
    const waiting=new Uint32Array(this.#groups.length);const worldSeed=seedOf(this.#ledger.world);
    this.#state=new Uint8Array(n*STRIDE);this.#draft=new Uint8Array(n*STRIDE);
    for(let i=0;i<n;i++){
      const id=i+1;if(!this.#ledger.isAlive(id))continue;
      const rec=this.#ledger.get(id),g=index.get(rec.settlement);req(g!==undefined,'missing resource group');this.#groupBySlot[i]=g;
      // Occupation 1 is an experimental food-producing job, not canonical occupation numbering.
      this.#workers[i]=rec.occupation===1?1:0;
      if(waiting[g]){this.#partners[i]=waiting[g];this.#partners[waiting[g]-1]=id;waiting[g]=0}else waiting[g]=id;
      const h=mix(worldSeed^id),o=i*STRIDE;this.#state[o]=20+h%51;this.#state[o+1]=45+(h>>>8)%56;this.#state[o+2]=(h>>>16)%81;
    }
    if(initial!==null){validateState(initial,this.#groupBySlot,this.#partners);this.#state.set(initial)}
  }
  get epoch(){return this.#epoch} get world(){return this.#ledger.world} get population(){return this.#ledger.alive} get slots(){return this.#ledger.used}
  get memoryBytes(){return this.#state.byteLength+this.#draft.byteLength+this.#groupBySlot.byteLength+this.#partners.byteLength+this.#workers.byteLength}
  // Excludes R4 ledger, its serialized snapshot, JS object overhead, resource groups, temporary snapshot allocations.
  get resources(){return this.#groups.map(g=>({...g}))}
  get last(){return this.#last?structuredClone(this.#last):null}
  person(id){integer(id,1,this.slots,'id');const i=id-1,o=i*STRIDE,s=this.#state;return {...this.#ledger.get(id),partner:this.#partners[i],hunger:s[o],energy:s[o+1],isolation:s[o+2],bond:s[o+3],lastAction:s[o+4],denial:s[o+5],provenance:'synthetic-agency'};}
  observe(ids){req(Array.isArray(ids)&&ids.length<=5000,'observation cap exceeded');return ids.map(id=>this.person(id))}
  progress(){return this.#pending?{epoch:this.#epoch,processed:this.#pending.cursor,total:this.slots}:null}
  #want(i){const o=i*STRIDE,s=this.#state;if(s[o]>=60)return ACTION.EAT;if(s[o+1]<=25)return ACTION.REST;if(s[o+2]>=60&&this.#partners[i]&&s[o+1]>=35)return ACTION.SOCIAL;if(this.#workers[i]&&s[o+1]>=35)return ACTION.WORK;return s[o+1]<75?ACTION.REST:ACTION.WAIT}
  begin(){req(!this.#pending,'epoch already pending');req(this.#epoch<MAX_EPOCH,'epoch exhausted');this.#pending={cursor:0,start:this.slots?this.#epoch%this.slots:0,groups:this.#groups.map(g=>({id:g.id,initial:g.stock,available:g.stock,jobs:g.jobs,meals:0,worked:0,produced:0,waste:0,foodDenied:0,jobDenied:0,partnerDenied:0,actions:[0,0,0,0,0,0]})),visited:0};return this.progress()}
  cancel(){if(!this.#pending)return false;this.#pending=null;return true}
  #step(i,p){const o=i*STRIDE,s=this.#state,d=this.#draft,gidx=this.#groupBySlot[i];if(gidx===DEAD){d.fill(0,o,o+STRIDE);return}const g=p.groups[gidx];p.visited++;
    let action=this.#want(i),denial=DENIAL.NONE;
    if(action===ACTION.EAT){if(g.available>0){g.available--;g.meals++}else{g.foodDenied++;denial=DENIAL.FOOD;action=this.#workers[i]&&s[o+1]>=35&&g.worked<g.jobs?ACTION.WORK:ACTION.REST}}
    if(action===ACTION.WORK){if(g.worked<g.jobs){g.worked++;g.produced+=3}else{g.jobDenied++;denial=DENIAL.JOB;action=ACTION.REST}}
    if(action===ACTION.SOCIAL){const j=this.#partners[i]-1;if(j<0||this.#want(j)!==ACTION.SOCIAL){g.partnerDenied++;denial=DENIAL.PARTNER;action=ACTION.WAIT}}
    let h=s[o]+8,e=s[o+1]-3,l=s[o+2]+6,b=s[o+3];
    if(action===ACTION.EAT)h-=45;else if(action===ACTION.WORK)e-=20;else if(action===ACTION.REST)e+=28;else if(action===ACTION.SOCIAL){l-=40;e-=5;b+=5}
    d[o]=clamp(h);d[o+1]=clamp(e);d[o+2]=clamp(l);d[o+3]=clamp(b);d[o+4]=action;d[o+5]=denial;g.actions[action]++;
  }
  // One slot is one bounded work unit; this is not a wall-clock guarantee.
  pump(maxSlots){integer(maxSlots,1,MAX_SLICE,'slice budget');req(this.#pending,'no pending epoch');const p=this.#pending,n=this.slots;let done=0;
    while(p.cursor<n&&done<maxSlots){this.#step((p.start+p.cursor)%n,p);p.cursor++;done++}
    if(p.cursor<n)return {done,committed:false,processed:p.cursor};
    // Only at the barrier is any causal state visible. No earlier production can feed another citizen this epoch.
    const groups=p.groups.map((g,i)=>{const stock=Math.min(this.#groups[i].storage,g.available+g.produced);return {...g,stock,waste:g.available+g.produced-stock}});
    const next=this.#groups.map((g,i)=>({...g,stock:groups[i].stock}));
    const summary={epoch:this.#epoch+1,visited:p.visited,slots:n,groups};
    [this.#state,this.#draft]=[this.#draft,this.#state];this.#groups=next;this.#epoch++;this.#pending=null;this.#last=summary;
    return {done,committed:true,processed:n};
  }
  // Offline boundary snapshot. Pending epochs are refused; cancel/restart is explicit.
  save(){req(!this.#pending,'cannot save pending epoch');const head=Buffer.from(JSON.stringify({version:1,epoch:this.#epoch,settlements:this.#groups,ledgerBytes:this.#ledgerBytes.length}));const prefix=Buffer.alloc(8);prefix.write('WPI5');prefix.writeUInt32LE(head.length,4);const body=Buffer.concat([prefix,head,this.#ledgerBytes,Buffer.from(this.#state)]);return Buffer.concat([body,hash(body)])}
  fingerprint(){return this.save().subarray(-32).toString('hex')}
  static load(buffer){req(Buffer.isBuffer(buffer)&&buffer.length>=40&&buffer.length<=96_000_000,'invalid snapshot size');const body=buffer.subarray(0,-32);req(hash(body).equals(buffer.subarray(-32)),'checksum mismatch');req(body.toString('ascii',0,4)==='WPI5','wrong magic');const n=body.readUInt32LE(4);req(n>0&&n<=100000&&8+n<=body.length,'invalid header');const m=JSON.parse(body.toString('utf8',8,8+n));req(m.version===1,'unsupported version');integer(m.ledgerBytes,40,body.length-8-n,'ledger length');const off=8+n+m.ledgerBytes;const ledger=Population.load(body.subarray(8+n,off));req(body.length-off===ledger.used*STRIDE,'invalid state length');return new Agency(ledger,{settlements:m.settlements,epoch:m.epoch,initial:new Uint8Array(body.subarray(off))})}
}
