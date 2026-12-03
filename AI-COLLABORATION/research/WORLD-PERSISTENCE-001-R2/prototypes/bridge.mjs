// Research only. Read-only projection of a single canonical snapshot; no persistent house IDs.
import {createHash} from 'node:crypto';
const STATES=['occupied','vacant','ruin','footing'];
const FIELDS=['form','roof','wall','rooms','storeys','hearth','floor','window','gutter','store'];
const need=(b,m)=>{if(!b)throw Error(m)};
const int=Number.isSafeInteger, finite=Number.isFinite;
const id=x=>int(x)&&x>0;
const tok=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const optional=(x)=>{need(x==null||typeof x==='string'||finite(x),'invalid scalar field');return x??null};
const arr=(x,m)=>{need(Array.isArray(x),m);return x};
const records=(x,m)=>x==null?[]:arr(x,m);
const key=(...x)=>JSON.stringify(x);
const copyFields=(x,fields)=>Object.fromEntries(fields.filter(k=>typeof x?.[k]==='string').map(k=>[k,x[k]]));
function unique(records,what){const m=new Map();for(const x of records){need(x&&id(x.id)&&!m.has(x.id),`invalid or duplicate ${what} id`);m.set(x.id,x)}return m}
function resolveStyle(sp,h){
  const A=sp?.arch, styles=records(A?.styles,'styles not array');
  if(h.v===-1)return {status:'prior-culture-unknown',recorded:null,display:null};
  if(!styles.length)return {status:'missing-architecture',recorded:null,display:null};
  // Mirror styleOf's ordered fallback, without claiming it is the historical version.
  let previous=-1;for(const s of styles){need(s&&int(s.v)&&s.v>=0&&s.v>previous,'invalid style version sequence');previous=s.v}
  let chosen=styles[0];for(const s of styles)if(s.v<=h.v)chosen=s;
  const status=chosen.v===h.v?'exact-version':'fallback-version';
  const recorded=copyFields(chosen,FIELDS),display={...recorded};
  if(!display.form)display.form='hut';
  Object.assign(display,copyFields(h.c===0?A.poor:h.c===2?A.rich:null,FIELDS));
  return {status,resolvedVersion:chosen.v,recorded,display,displayUsesCurrentClassOverlay:h.c===0||h.c===2};
}
export function projectSnapshot(P,{worldId,snapshotId}={}){
  need(tok(worldId)&&tok(snapshotId),'explicit world and snapshot namespaces required');
  need(P&&int(P.W)&&P.W>0&&int(P.H)&&P.H>0&&int(P.W*P.H)&&finite(P.year)&&P.year>=0,'invalid grid/year');
  const towns=unique(arr(P.settlements,'settlements not array'),'settlement');
  const species=unique(arr(P.animals,'animals not array'),'animal lineage');
  const settlements=[],houses=[],lines=[],ruins=[],warnings=[];
  const counts={occupied:0,vacant:0,ruin:0,footing:0,unknown:0};
  for(const st of [...towns.values()].sort((a,b)=>a.id-b.id)){
    need(int(st.k)&&st.k>=0&&st.k<P.W*P.H&&finite(st.size)&&st.size>=0&&id(st.sp),'invalid settlement location/population/lineage');
    const settlementKey=key(worldId,'settlement',st.id);
    const lineMap=unique(records(st.hh,'households not array'),'household line');
    const sourceHomes=records(st.homes,'homes not array');
    const sp=species.get(st.sp);if(!sp)warnings.push({code:'MISSING_LINEAGE',settlementKey});
    settlements.push({key:settlementKey,localId:st.id,name:typeof st.name==='string'?st.name:null,cell:{i:st.k%P.W,j:Math.floor(st.k/P.W),k:st.k},lineageId:st.sp,realm:optional(st.realm),population:st.size,homeRecords:sourceHomes.length,householdLines:lineMap.size,homeListStatus:st.homes==null?'absent':'recorded'});
    for(const l of [...lineMap.values()].sort((a,b)=>a.id-b.id)){
      need(finite(l.k)&&l.k>=0,'invalid household weight');
      lines.push({key:key(worldId,'settlement',st.id,'line',l.id),settlementKey,localId:l.id,name:typeof l.nm==='string'?l.nm:null,householdWeight:l.k,wealth:finite(l.w)?l.w:null});
    }
    for(const [ordinal,h] of sourceHomes.entries()){
      need(h&&typeof h==='object'&&int(h.s)&&int(h.v)&&h.v>=-1&&finite(h.d)&&h.d>=0,'invalid house record');
      const recordKey=key(worldId,snapshotId,'home-record',st.id,ordinal),state=STATES[h.s]??'unknown';counts[state]++;
      let ownerStatus='not-applicable',ownerKey=null;
      if(state==='occupied'){
        if(h.o==null||h.o===0)ownerStatus='unassigned';else if(lineMap.has(h.o)){ownerStatus='resolved';ownerKey=key(worldId,'settlement',st.id,'line',h.o)}else ownerStatus='dangling';
      }else if(h.o)ownerStatus='unexpected-nonoccupied-owner';
      if(['dangling','unexpected-nonoccupied-owner'].includes(ownerStatus))warnings.push({code:ownerStatus,recordKey});
      if(state==='unknown')warnings.push({code:'UNKNOWN_HOME_STATE',recordKey,raw:h.s});
      const style=resolveStyle(sp,h);
      if(style.status!=='exact-version')warnings.push({code:style.status,recordKey});
      // Source y/g can be construction OR renovation. A house record represents several households.
      houses.push({recordKey,settlementKey,ordinal,recordScope:'snapshot-only',state,rawState:h.s,styleVersion:h.v,condition:h.d,recordedBuildOrRenovationYear:finite(h.y)?h.y:null,recordedGeo:finite(h.g)?h.g:null,vacatedYear:finite(h.e)?h.e:null,vacatedGeo:finite(h.eg)?h.eg:null,renovated:h.ren===true,wealthClass:optional(h.c),rawOwner:optional(h.o),ownerStatus,ownerKey,oldPeople:typeof h.old==='string'?h.old:null,style,siteId:null,structureId:null,footprint:null,physicalDwellingCount:null});
    }
  }
  for(const [ordinal,r] of records(P.ruins,'ruins not array').entries()){
    need(r&&int(r.k)&&r.k>=0&&r.k<P.W*P.H&&int(r.n)&&r.n>=0,'invalid ruin summary');
    ruins.push({recordKey:key(worldId,snapshotId,'ruin-summary',ordinal),cell:{k:r.k,i:r.k%P.W,j:Math.floor(r.k/P.W)},reportedHomeRecords:r.n,name:typeof r.name==='string'?r.name:null,people:typeof r.people==='string'?r.people:null,wall:typeof r.wall==='string'?r.wall:null,roof:typeof r.roof==='string'?r.roof:null,year:finite(r.year)?r.year:null,geo:finite(r.geo)?r.geo:null,cause:typeof r.why==='string'?r.why:null,decay:finite(r.d)?r.d:null,individualStructuresKnown:false});
  }
  return {schema:'wpi-r2-projection-1',worldId,snapshotId,year:P.year,grid:{W:P.W,H:P.H},settlements,houses,householdLines:lines,ruinSummaries:ruins,warnings,counts:{settlements:settlements.length,homeRecords:houses.length,householdLines:lines.length,ruinSummaries:ruins.length,states:counts,population:settlements.reduce((a,s)=>a+s.population,0),ruinReportedHomeRecords:ruins.reduce((a,r)=>a+r.reportedHomeRecords,0)},persistence:{canImportAsR1Structures:false,reason:'canonical house record lacks stable ID, physical footprint and literal dwelling multiplicity; ruin summaries lack individual history'}};
}
export function snapshotDigest(projection){return createHash('sha256').update(JSON.stringify(projection)).digest('hex')}
// Fail closed: R1 requires true sites and structures. No invented migration or synthetic layout.
export function requirePersistentImport(projection){need(projection?.persistence?.canImportAsR1Structures===true,'persistent import blocked: authoritative site/structure metadata missing');throw Error('R2 does not implement persistent import')}
