// Embedded after game001.mjs in the offline HTML. All data is local and fictional.
let state=createState();let panel='inspector';let announcement='Choose a location on the atlas to begin.';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
function button(label,fn,cls=''){const n=el('button',label,cls);n.type='button';n.onclick=fn;return n;}
function dispatch(a,message){try{state=reduce(state,a);announcement=message||'';render();}catch(e){announcement=e.message;render();}}
function append(parent,...nodes){parent.append(...nodes);}
const lookup=(arr,id)=>arr.find(x=>x.id===id);
const fmt=(value,unit)=>unit==='cover fraction'?Math.round(value*100)+'%':typeof value==='number'?value.toLocaleString('en-US'):value;
function render(){
 $('date').textContent='Year '+state.year;
 $('trail').textContent=state.view==='atlas'?'System / Thalassa / Atlas':'System / Thalassa / '+lookup(SITES,state.site).name;
 $('atlasBtn').disabled=state.view==='atlas';$('returnBtn').disabled=!state.bookmark;
 $('bookmarkBtn').disabled=state.view!=='surface';$('status').textContent=announcement;
 $('years').replaceChildren(...WORLD.years.map(year=>{const b=button(String(year),()=>dispatch({type:'year',year},'Viewing the recorded snapshot at year '+year+'.'),'year');b.setAttribute('aria-pressed',String(year===state.year));return b;}));
 $('mapTitle').textContent=state.view==='atlas'?'Thalassa · Regional atlas':lookup(SITES,state.site).name;
 $('mapSub').textContent=state.view==='atlas'?'Five sites · select a marker to descend':lookup(SITES,state.site).biome+' · illustrated site view';
 $('atlasMap').hidden=state.view!=='atlas';$('surfaceMap').hidden=state.view!=='surface';
 document.querySelectorAll('[data-site]').forEach(b=>b.setAttribute('aria-label','Visit '+lookup(SITES,b.dataset.site).name));
 if(state.view==='surface')renderSurface();
 $('questionList').replaceChildren();for(const q of QUESTIONS){const p=questionProgress(state,q);const b=button('',()=>dispatch({type:'question',id:q.id},'Investigation selected: '+q.title),'quest');b.setAttribute('aria-pressed',String(state.question===q.id));append(b,el('span',q.title),el('small',p.complete?'Complete · '+p.done+'/'+p.total:p.done+'/'+p.total+' observations'));$('questionList').append(b);if(state.question===q.id) $('questionList').append(el('p',q.description,'questhint'));}
 $('journalCount').textContent=state.journal.length+' notes';
 for(const tab of ['inspector','chronicle','journal'])$('tab-'+tab).setAttribute('aria-selected',String(panel===tab));
 const body=$('panel');body.replaceChildren();
 if(panel==='inspector')renderInspector(body);if(panel==='chronicle')renderChronicle(body);if(panel==='journal')renderJournal(body);
}
function renderSurface(){const s=lookup(SITES,state.site);$('siteDescription').textContent=s.summary;$('landscape').dataset.biome=s.id;$('sceneLabel').textContent=s.name+' / '+state.year;$('sceneEntities').replaceChildren();for(const e of observations(state)){const b=button('',()=>{panel='inspector';dispatch({type:'inspect',id:e.id},'Selected '+e.name+'.');},'entity-marker');b.setAttribute('aria-pressed',String(state.focus===e.id));append(b,el('span',({plant:'PLANT',animal:'ANIMAL',fungus:'FUNGI',building:'STRUCTURE',settlement:'COMMUNITY'})[e.kind],'tag'),el('strong',e.name),el('small',fmt(observation(e,state.year).value,e.unit)+' · '+e.unit));$('sceneEntities').append(b);}}
function renderInspector(body){if(!state.focus){append(body,el('h2',state.site?lookup(SITES,state.site).name:'Your field station'),el('p',state.site?'Select an organism or a structure in the site view.':'Descend to any site to inspect its recorded life and history.','muted'),el('p','The atlas and journal are observation tools. No simulation is advanced or modified.','hint'));return;}
 const e=lookup(ENTITIES,state.focus),o=observation(e,state.year);append(body,el('span',e.kind.toUpperCase(),'eyebrow'),el('h2',e.name),el('div',e.provenance,'pill'),el('div',fmt(o.value,o.unit),'value'),el('p',o.unit+' · year '+state.year,'muted'),el('h3','Traits'),el('p',e.traits),el('p',e.story,'muted'));
 if(e.parent){const p=lookup(ENTITIES,e.parent);append(body,el('h3','Recorded ancestry'),button('Inspect parent: '+p.name,()=>{state=reduce(state,{type:'visit',id:p.site});dispatch({type:'inspect',id:p.id},'Parent lineage selected.');},'secondary'));}
 const children=ENTITIES.filter(c=>c.parent===e.id&&available(c,state.year));for(const c of children)append(body,button('Inspect descendant: '+c.name,()=>{state=reduce(state,{type:'visit',id:c.site});dispatch({type:'inspect',id:c.id},'Descendant lineage selected.');},'secondary'));
 append(body,el('h3','Recorded history'));const history=el('div',null,'history');for(const y of WORLD.years.filter(y=>y<=state.year)){const o2=observation(e,y);if(o2)history.append(el('div',y+'  ·  '+fmt(o2.value,o2.unit)));}body.append(history);
 const key=`entity:${e.id}:${state.year}`;const record=button(state.seen.includes(key)?'Observation recorded':'Record observation',()=>dispatch({type:'record'},'Observation added to field journal.'),'primary');record.disabled=state.seen.includes(key);body.append(record);
 const related=visibleEvents(state).filter(ev=>ev.links.includes(e.id));if(related.length){append(body,el('h3','Related events'));for(const ev of related)body.append(button(ev.year+' · '+ev.title,()=>{panel='chronicle';dispatch({type:'event',id:ev.id},'Event evidence recorded.');},'secondary'));}}
function renderChronicle(body){append(body,el('h2','Chronicle'),el('p','Events available at the selected historical date.','muted'));const events=visibleEvents(state);if(!events.length)body.append(el('p','No earlier events in this fixture. Try year 340 or later.','hint'));for(const ev of [...events].reverse()){const c=el('article',null,'event');append(c,el('span','YEAR '+ev.year+' · '+lookup(SITES,ev.site).name,'eyebrow'),el('h3',ev.title),el('strong','Observed'),el('p',ev.observed),el('strong','Possible explanation'),el('p',ev.hypothesis),el('p',ev.confidence,'hint'));const b=button(state.seen.includes('event:'+ev.id)?'Evidence recorded':'Record evidence',()=>dispatch({type:'event',id:ev.id},'Event recorded in journal.'),'secondary');b.disabled=state.seen.includes('event:'+ev.id);c.append(b);body.append(c);}}
function renderJournal(body){append(body,el('h2','Field journal'),el('p','Your observations are separate from the fictional world records.','muted'));if(!state.journal.length)body.append(el('p','No notes yet. Record an observation or chronicle event.','hint'));for(const j of [...state.journal].reverse()){const c=el('article',null,'event');append(c,el('span','YEAR '+j.year+' · '+lookup(SITES,j.site).name,'eyebrow'),el('h3',j.name),el('p',j.key.startsWith('entity:')?fmt(j.value,j.unit)+' · '+j.unit:j.observed),button('Return to observation',()=>{panel='inspector';dispatch({type:'openJournal',key:j.key},'Returned to recorded date and site.');},'secondary'));body.append(c);}}
$('atlasBtn').onclick=()=>dispatch({type:'atlas'},'Returned to atlas.');$('returnBtn').onclick=()=>{panel='inspector';dispatch({type:'return'},'Returned to bookmarked observation.');};$('bookmarkBtn').onclick=()=>dispatch({type:'bookmark'},'Site, date and focus bookmarked.');
$('exportBtn').onclick=()=>{const a=document.createElement('a');const u=URL.createObjectURL(new Blob([exportJournal(state)],{type:'application/json'}));a.href=u;a.download='thalassa-journal.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);announcement='Journal export requested.';render();};
$('resetBtn').onclick=()=>{if(confirm('Clear this prototype session and journal?')){panel='inspector';dispatch({type:'reset'},'New observation session.');}};
for(const t of ['inspector','chronicle','journal'])$('tab-'+t).onclick=()=>{panel=t;render();};
for(const b of document.querySelectorAll('[data-site]'))b.onclick=()=>{panel='inspector';dispatch({type:'visit',id:b.dataset.site},'Entered '+lookup(SITES,b.dataset.site).name+'.');};
render();
