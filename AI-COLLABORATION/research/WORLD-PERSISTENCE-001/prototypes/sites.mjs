// WORLD-PERSISTENCE-001 R1: isolated research, NOT game integration.
// Coordinates: integer normalized cell fractions, not metres or real terrain.
export const Q = 1_000_000;
const fail = (m) => { throw new Error(m); };
const need = (ok,m) => { if (!ok) fail(m); };
const token = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(x);
const integer = x => Number.isSafeInteger(x);
const clone = x => structuredClone(x);
const has = (o,k) => Object.hasOwn(o,k);
const ordered = o => Object.keys(o).sort().map(k => o[k]);
function key(w,kind,n) { return `${w}/${kind}/${n}`; }
function validBox(b,w) {
  return b && ['i','j','u0','v0','u1','v1'].every(k=>integer(b[k])) &&
    b.i>=0 && b.i<w.width && b.j>=0 && b.j<w.height &&
    b.u0>=0 && b.v0>=0 && b.u1<=Q && b.v1<=Q && b.u0<b.u1 && b.v0<b.v1;
}
function overlap(a,b) {return a.i===b.i && a.j===b.j && a.u0<b.u1 && b.u0<a.u1 && a.v0<b.v1 && b.v0<a.v1;}
export function newWorld({worldId,seed,width=144,height=72}) {
  need(token(worldId)&&integer(seed)&&integer(width)&&width>0&&integer(height)&&height>0,'invalid world');
  return {version:1,worldId,seed,width,height,year:0,seq:{site:0,structure:0,event:0},settlements:{},sites:{},structures:{},events:[]};
}
const get=(o,k,label)=>{need(typeof k==='string'&&has(o,k),`unknown ${label}`);return o[k];};
const live = (s,id)=>{const b=get(s.structures,id,'structure');need(b.state!=='destroyed','structure destroyed');return b;};
const allocate=(s,kind)=>{need(integer(s.seq[kind]+1),'sequence exhausted');return key(s.worldId,kind,++s.seq[kind]);};
// All mutation happens on a scratch copy. Caller must publish only successful transactions.
// No camera/LOD/time-of-observation argument is accepted by the simulation API.
export function apply(before,cmd) {
  need(cmd&&integer(cmd.year)&&cmd.year>=before.year,'nonmonotonic year');
  const s=clone(before); s.year=cmd.year; let subject,detail={};
  switch(cmd.type){
    case 'found': {
      need(token(cmd.localId)&&token(cmd.realm),'invalid settlement');
      subject=key(s.worldId,'settlement',cmd.localId);need(!has(s.settlements,subject),'duplicate settlement');
      s.settlements[subject]={id:subject,realm:cmd.realm,active:true}; break;
    }
    case 'reserve': {
      const t=get(s.settlements,cmd.settlement,'settlement');need(t.active,'inactive settlement');
      need(validBox(cmd.box,s),'invalid or cross-cell footprint');
      need(!ordered(s.sites).some(x=>overlap(x.box,cmd.box)),'overlapping site');
      subject=allocate(s,'site');s.sites[subject]={id:subject,settlement:t.id,box:clone(cmd.box),created:cmd.year,current:null};break;
    }
    case 'build': {
      const site=get(s.sites,cmd.site,'site'), t=get(s.settlements,site.settlement,'settlement');need(t.active,'inactive settlement');
      need(site.current===null,'site already has a structure');need(token(cmd.style),'invalid style');
      subject=allocate(s,'structure'); s.structures[subject]={id:subject,site:site.id,built:cmd.year,style:cmd.style,state:'vacant',occupant:null,renovated:null,destroyed:null};site.current=subject;detail={site:site.id};break;
    }
    case 'occupy': {
      const b=live(s,cmd.structure);need(b.state==='vacant','not vacant');need(token(cmd.line),'invalid line');
      const site=s.sites[b.site],t=s.settlements[site.settlement];need(t.active,'inactive settlement');
      b.state='occupied';b.occupant=`${t.id}/line/${cmd.line}`;subject=b.id;detail={occupant:b.occupant};break;
    }
    case 'vacate': {
      const b=live(s,cmd.structure);need(b.state==='occupied','not occupied');subject=b.id;detail={former:b.occupant};b.state='vacant';b.occupant=null;break;
    }
    case 'renovate': {
      const b=live(s,cmd.structure);need(b.state==='occupied'||b.state==='vacant','not standing');need(token(cmd.style),'invalid style');subject=b.id;detail={old:b.style,new:cmd.style};b.style=cmd.style;b.renovated=cmd.year;break;
    }
    case 'decay': {
      const b=live(s,cmd.structure);need(b.state==='vacant'||b.state==='ruin','not eligible to decay');subject=b.id;detail={from:b.state};b.state=b.state==='vacant'?'ruin':'footing';break;
    }
    case 'destroy': {
      const b=live(s,cmd.structure);need(token(cmd.cause),'invalid cause');subject=b.id;detail={cause:cmd.cause,former:b.occupant};b.state='destroyed';b.occupant=null;b.destroyed=cmd.year;s.sites[b.site].current=null;break;
    }
    case 'transfer': {
      const t=get(s.settlements,cmd.settlement,'settlement');need(token(cmd.realm),'invalid realm');subject=t.id;detail={from:t.realm,to:cmd.realm};t.realm=cmd.realm;break;
    }
    case 'abandon': {
      const t=get(s.settlements,cmd.settlement,'settlement');need(t.active,'already abandoned');t.active=false;subject=t.id;
      for(const site of ordered(s.sites).filter(x=>x.settlement===t.id)) if(site.current){const b=s.structures[site.current];if(b.state==='occupied'){b.state='vacant';b.occupant=null;}}
      break;
    }
    case 'reclaim': {
      const site=get(s.sites,cmd.site,'site'),t=get(s.settlements,cmd.settlement,'settlement');need(t.active,'inactive settlement');need(!s.settlements[site.settlement].active,'previous settlement active');subject=site.id;detail={from:site.settlement,to:t.id};site.settlement=t.id;break;
    }
    default: fail('unknown command');
  }
  const event={id:allocate(s,'event'),year:cmd.year,type:cmd.type,subject,detail};s.events.push(event);
  validate(s);return {state:s,id:subject,event:clone(event)};
}
export function validate(s) {
  need(s.version===1&&token(s.worldId)&&integer(s.seed)&&integer(s.width)&&s.width>0&&integer(s.height)&&s.height>0&&integer(s.year)&&s.year>=0,'world invalid');
  const sites=ordered(s.sites), buildings=ordered(s.structures), settlements=ordered(s.settlements);
  for(const [k,t] of Object.entries(s.settlements)) need(k===t.id&&k.startsWith(`${s.worldId}/settlement/`)&&token(k.split('/').at(-1))&&token(t.realm)&&typeof t.active==='boolean','settlement invalid');
  const idOk=(id,kind)=>{const prefix=`${s.worldId}/${kind}/`;if(!id.startsWith(prefix))return false;const n=Number(id.slice(prefix.length));return integer(n)&&n>0&&n<=s.seq[kind]&&id===key(s.worldId,kind,n);};
  for(const k of ['site','structure','event'])need(integer(s.seq[k])&&s.seq[k]>=0,'sequence invalid');
  need(s.seq.site===sites.length&&s.seq.structure===buildings.length&&s.seq.event===s.events.length,'sequence/record mismatch');
  for(const [k,p] of Object.entries(s.sites)) {
    need(k===p.id&&idOk(k,'site')&&validBox(p.box,s)&&has(s.settlements,p.settlement)&&integer(p.created)&&p.created>=0&&p.created<=s.year,'site invalid');
    if(p.current!==null){const b=get(s.structures,p.current,'structure');need(b.site===p.id&&b.state!=='destroyed','site current mismatch');}
  }
  for(let i=0;i<sites.length;i++)for(let j=i+1;j<sites.length;j++)need(!overlap(sites[i].box,sites[j].box),'overlapping sites');
  for(const [k,b] of Object.entries(s.structures)) {
    need(k===b.id&&idOk(k,'structure')&&has(s.sites,b.site)&&token(b.style)&&['occupied','vacant','ruin','footing','destroyed'].includes(b.state),'structure invalid');
    const site=s.sites[b.site];need(integer(b.built)&&b.built>=site.created&&b.built<=s.year,'build date invalid');
    need(b.renovated===null||(integer(b.renovated)&&b.renovated>=b.built&&b.renovated<=s.year),'renovation date invalid');
    need(b.state==='destroyed'?site.current!==k&&integer(b.destroyed)&&b.destroyed>=b.built&&b.destroyed<=s.year:site.current===k&&b.destroyed===null,'structure current mismatch');
    need(b.state==='occupied'?typeof b.occupant==='string'&&b.occupant.startsWith(`${site.settlement}/line/`)&&token(b.occupant.split('/').at(-1))&&s.settlements[site.settlement].active:b.occupant===null,'occupancy mismatch');
  }
  let last=0;for(const [i,e] of s.events.entries()){need(e.id===key(s.worldId,'event',i+1)&&integer(e.year)&&e.year>=last&&e.year<=s.year,'event invalid');last=e.year;}
  return true;
}
// Read-only projection: copies only. LOD may change representation, never site identity or location.
export function project(s,{cells,lod='near'}={}) {
  need(['near','mid','far'].includes(lod),'invalid lod');const allowed=cells?new Set(cells.map(([i,j])=>`${i},${j}`)):null;
  return ordered(s.sites).filter(p=>p.current!==null&&(!allowed||allowed.has(`${p.box.i},${p.box.j}`))).map(p=>{const b=s.structures[p.current];return {site:p.id,structure:b.id,box:clone(p.box),state:b.state,style:b.style,representation:lod,realm:s.settlements[p.settlement].realm};});
}
export function save(s){validate(s);return JSON.stringify(s);}
export function restore(text){const s=JSON.parse(text);validate(s);return s;}
