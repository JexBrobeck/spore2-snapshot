/* GAME-001 R1. Synthetic read-only observation prototype, not simulation. */
export const WORLD = Object.freeze({id:'demo:thalassa',name:'Thalassa',system:'Kepler Reach (fictional)',years:[320,340,360,380]});
export const SITES = Object.freeze([
 {id:'forest',name:'Verdant Basin',biome:'River forest',x:31,y:39,summary:'A floodplain crossed by a winding river.'},
 {id:'marsh',name:'Glasswater Marsh',biome:'Wetland',x:53,y:65,summary:'Shallow waters and shifting reed beds.'},
 {id:'ridge',name:'Ember Ridge',biome:'Dry uplands',x:72,y:26,summary:'Exposed stone and a dry-adapted plant community.'},
 {id:'town',name:'Riverhaven',biome:'Settlement',x:43,y:49,summary:'A fictional river settlement with a recorded history.'},
 {id:'coast',name:'Moonfall Coast',biome:'Coastal shelf',x:18,y:74,summary:'A coastal refuge for aquatic life.'}
]);
export const ENTITIES = Object.freeze([
 {id:'reed',name:'Silver reed',kind:'plant',site:'marsh',provenance:'representative lineage',parent:null,traits:'Flexible stems · shallow roots',series:[.78,.38,.22,.61],unit:'cover fraction',story:'A wetland plant lineage. Individual stems are not recorded.'},
 {id:'grazer',name:'Marsh grazer',kind:'animal',site:'marsh',provenance:'representative lineage',parent:null,traits:'Four legs · herbivore',series:[840,610,230,510],unit:'estimated population',story:'A synthetic population record, not an individually tracked animal.'},
 {id:'ridgegrazer',name:'Ridge grazer',kind:'animal',site:'ridge',provenance:'representative lineage',parent:'grazer',traits:'Four legs · browsing diet',series:[null,null,45,96],unit:'estimated population',story:'A recorded fictional descendant lineage first observed in year 360.'},
 {id:'rotcap',name:'Copper rotcap',kind:'fungus',site:'forest',provenance:'representative lineage',parent:null,traits:'Cap · decomposer',series:[.42,.48,.69,.52],unit:'cover fraction',story:'Fungal abundance changes with available substrate.'},
 {id:'canopy',name:'Veilwood',kind:'plant',site:'forest',provenance:'representative lineage',parent:null,traits:'Woody stem · broad leaves',series:[.62,.58,.47,.64],unit:'cover fraction',story:'The forest canopy persists through a dry period.'},
 {id:'shellfin',name:'Shellfin',kind:'animal',site:'coast',provenance:'representative lineage',parent:null,traits:'Fins · aquatic',series:[320,335,350,328],unit:'estimated population',story:'An aquatic lineage in the coastal shelf.'},
 {id:'drythorn',name:'Drythorn',kind:'plant',site:'ridge',provenance:'representative lineage',parent:null,traits:'Sparse leaves · woody stem',series:[.23,.34,.41,.36],unit:'cover fraction',story:'A dry-adapted lineage in the uplands.'},
 {id:'hall',name:'Riverhaven meeting hall',kind:'building',site:'town',provenance:'fictional recorded structure',parent:null,traits:'Public building · persistent site',series:['Standing','Standing','Damaged','Repaired'],unit:'condition',story:'The same structure persists across the four recorded dates.'},
 {id:'townpop',name:'Riverhaven community',kind:'settlement',site:'town',provenance:'fictional recorded settlement',parent:null,traits:'River trade · agriculture',series:[240,210,165,260],unit:'population',story:'A settlement record, not an individual citizen.'}
]);
export const EVENTS = Object.freeze([
 {id:'dry',year:340,title:'The river retreats',site:'marsh',observed:'Wetland cover declined from 78% to 38%; recorded rainfall was lower.',hypothesis:'Reduced rainfall may have limited wetland habitat.',confidence:'Supported association, not isolated causation',links:['reed','grazer']},
 {id:'decline',year:360,title:'A population bottleneck',site:'marsh',observed:'Marsh grazer estimate fell from 610 to 230; silver reed cover fell to 22%.',hypothesis:'Food scarcity may have contributed. Migration and mortality are not separately recorded.',confidence:'Tentative explanation',links:['grazer','reed']},
 {id:'branch',year:360,title:'A new upland lineage',site:'ridge',observed:'Ridge grazer first appears in the fictional lineage record, with Marsh grazer as parent.',hypothesis:'A distinct browsing niche may have supported divergence; mechanism is not recorded.',confidence:'Ancestry recorded; cause unknown',links:['ridgegrazer','grazer']},
 {id:'damage',year:360,title:'The hall is damaged',site:'town',observed:'Meeting hall condition changed from Standing to Damaged.',hypothesis:'The cause of damage was not recorded.',confidence:'Unknown cause',links:['hall']},
 {id:'recover',year:380,title:'Water returns',site:'marsh',observed:'Reed cover rose from 22% to 61%; grazer estimate rose from 230 to 510.',hypothesis:'Improved wetland habitat may support recovery; a controlled test is absent.',confidence:'Supported association, not isolated causation',links:['reed','grazer']},
 {id:'repair',year:380,title:'Riverhaven rebuilds',site:'town',observed:'Meeting hall returned to Repaired status. Community population reached 260.',hypothesis:'The work is recorded, but its funding and workers are unknown.',confidence:'Outcome recorded; process unknown',links:['hall','townpop']}
]);
export const QUESTIONS = Object.freeze([
 {id:'wetland',title:'What changed in the wetland?',description:'Observe the silver reed at years 320 and 360; record the bottleneck evidence.',requires:['entity:reed:320','entity:reed:360','event:decline']},
 {id:'kinship',title:'Where did the ridge grazer come from?',description:'Observe the parent lineage, its descendant, and the recorded branching event.',requires:['entity:grazer:360','entity:ridgegrazer:360','event:branch']},
 {id:'history',title:'What survived the difficult years?',description:'Observe the same meeting hall in its standing, damaged and repaired conditions.',requires:['entity:hall:320','entity:hall:360','entity:hall:380']}
]);
const site=id=>SITES.find(x=>x.id===id);
const entity=id=>ENTITIES.find(x=>x.id===id);
const event=id=>EVENTS.find(x=>x.id===id);
export function createState(){return {world:WORLD.id,year:320,view:'atlas',site:null,focus:null,journal:[],seen:[],bookmark:null,question:null};}
export function available(e,year){return WORLD.years.includes(year)&&e.series[WORLD.years.indexOf(year)]!==null;}
export function observation(e,year){if(!e||!available(e,year))return null; return {id:e.id,year,site:e.site,name:e.name,kind:e.kind,provenance:e.provenance,value:e.series[WORLD.years.indexOf(year)],unit:e.unit};}
export function observations(s){return ENTITIES.filter(e=>e.site===s.site&&available(e,s.year));}
export function visibleEvents(s){return EVENTS.filter(e=>e.year<=s.year);}
export function questionProgress(s,q){const done=q.requires.filter(k=>s.seen.includes(k));return {done:done.length,total:q.requires.length,complete:done.length===q.requires.length};}
function addSeen(s,key){return s.seen.includes(key)?s.seen:[...s.seen,key];}
function selectYear(s,year){if(!WORLD.years.includes(year))throw Error('unknown recorded year'); const e=s.focus&&entity(s.focus);return {...s,year,focus:e&&available(e,year)?e.id:null};}
export function reduce(s,a){if(s.world!==WORLD.id)throw Error('wrong world');switch(a.type){
 case 'year':return selectYear(s,a.year);
 case 'atlas':return {...s,view:'atlas',site:null,focus:null};
 case 'visit':if(!site(a.id))throw Error('unknown site');return {...s,view:'surface',site:a.id,focus:null};
 case 'inspect':{const e=entity(a.id);if(s.view!=='surface'||!e||e.site!==s.site||!available(e,s.year))throw Error('not observable here');return {...s,focus:e.id};}
 case 'record':{const e=entity(s.focus);if(!e||e.site!==s.site||!available(e,s.year))throw Error('no current observation');const key=`entity:${e.id}:${s.year}`;if(s.seen.includes(key))return s;return {...s,seen:addSeen(s,key),journal:[...s.journal,{key,kind:'entity',...observation(e,s.year)}]};}
 case 'event':{const e=event(a.id);if(!e||e.year>s.year)throw Error('event unavailable');const key=`event:${e.id}`;if(s.seen.includes(key))return s;return {...s,seen:addSeen(s,key),journal:[...s.journal,{key,kind:'event',id:e.id,year:e.year,site:e.site,name:e.title,observed:e.observed,hypothesis:e.hypothesis,confidence:e.confidence}]};}
 case 'question':if(!QUESTIONS.some(q=>q.id===a.id))throw Error('unknown question');return {...s,question:a.id};
 case 'bookmark':if(s.view!=='surface')throw Error('visit a site first');return {...s,bookmark:{world:s.world,year:s.year,site:s.site,focus:s.focus}};
 case 'return':{const b=s.bookmark;if(!b||b.world!==s.world)throw Error('no valid bookmark');return {...s,view:'surface',year:b.year,site:b.site,focus:b.focus};}
 case 'openJournal':{const j=s.journal.find(j=>j.key===a.key);if(!j)throw Error('unknown journal entry');return {...s,view:'surface',site:j.site,year:j.year,focus:j.key.startsWith('entity:')?j.id:null};}
 case 'reset':return createState();
 default:throw Error('unknown action');}}
export function exportJournal(s){return JSON.stringify({schema:1,world:s.world,entries:s.journal},null,2);}
