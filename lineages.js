import {mount} from './wild.js'
const $=s=>document.querySelector(s), dialog=$('dialog')
const labels={
 limbs:['No limbs','Fins','Legs','Wings'],ends:['Plain tips','Feet','Hooves','Hands'],skin:['Thin skin','Scales','Fur'],
 eyes:['No eyes','Pinhole eyes','Complex eyes'],tail:['No tail','Tail','Grasping tail'],size:['Small','Medium','Large'],
 reach:['Plain mouth','Beak','Trunk','Grasping arms'],social:['Solitary','Family groups','Packs','Bands'],
 breath:['Gills','Lungs'],brain:['Nerve net','Ganglia','Small brain','Large brain'],digest:['Cavity','Simple gut','Digestive system']
}
async function load(file){const r=await fetch(file);if(!r.ok)throw Error(file);return r.json()}
async function start(){
 const [scene,record,R]=await Promise.all([mount($('canvas')),load('atlas.json'),load('resources.json')])
 let A=record, S=A.species, worker=null, freshSeed=12
 const sel=$('select'),slider=$('#slider')
 let mode,year,id,a,site,planet=false,town,timer
 function stop(){clearInterval(timer);timer=null;$('#play').textContent='Play years'}
 function write(s,v){$(s).textContent=v}
 function show(){
   const towns=mode==='towns',frame=towns?R.frames[year-148]:null
   const list=towns?frame.towns.map(t=>[t.id,t.name]):A.years[year-1].map(([k])=>[k,S[k].name])
   if(!list.some(([k])=>k===id)){
     const child=!towns&&list.find(([k])=>S[k].parent===id)
     id=(child||list[0])[0]
   }
   sel.replaceChildren(...list.map(([k,n])=>new Option(n,k,false,id===k)))
   a=towns?R.species:S[id]
   const l=a.L,parent=S[a.parent]
   let story
   if(towns){
     town=frame.towns.find(t=>t.id===id);site=town.site
     story=!town.output?'This settlement disappears before the next production record. No output or closing inventory was recorded.':'Across '+town.output.tiles+' cells, local output includes '+town.output.timber.toFixed(2)+' timber and '+town.output.stone.toFixed(2)+' stone. See stores and the lineage’s tool history.'
   }else{
     site=A.years[year-1].find(([k])=>k===id)[2]
     const diff=parent?Object.keys(labels).filter(k=>l[k]!==parent.L[k]).map(k=>labels[k][l[k]]):[]
     story=parent?'From '+parent.name+' · '+(diff.length?diff.join(' + '):'Same body plan')+'. Thermal optimum '+parent.g.tOpt.toFixed(2)+' → '+a.g.tOpt.toFixed(2)+' °C.':'A founding lineage. Its thermal optimum is '+a.g.tOpt.toFixed(1)+' °C. Choose another lineage to compare.'
   }
   write('#seed','Seed '+(towns?R.seed:A.seed)+(A===record?' · Replay':' · New world'))
   write('#year','Year '+year)
   write('#climate',site.temp+' °C  ·  '+Math.abs(site.height)+' m '+(site.height<0?'deep':'elevation'))
   write('#label',towns?town.name+' · Settlement':(a.land?'Land':'Water')+' · '+({carn:'Hunter',herb:'Plant eater',omni:'Omnivore'})[a.diet]+' · '+list.length+' lineages')
   write('h1',a.name);write('#traits',['size','limbs',...(l.limbs===2?['ends']:[]),'skin','tail'].map(k=>labels[k][l[k]]).join(' · '))
   write('#story',planet?('Drag to turn. Tap a cell to survey it. The dot marks '+(towns?town.name+' · '+town.site.veg+'% vegetation.':a.name+'’s highest cover.')):story)
   write('#details',towns?'Stores & tools':'Ancestry')
   write('#planet',planet?'See creature':'View planet')
   write('#prev',towns?'← Prior year':'← Previous')
   write('#next',towns?'Next year →':'Next lineage →')
   $('#prev').disabled=towns&&year===148;$('#next').disabled=towns&&year===153
   slider.value=year
   scene.update(a,site,towns?frame.map:A.maps[year-1],towns?R.W:A.W,planet)
 }
 function choose(m){
   stop();mode=m;planet=false
   worker?.terminate();worker=null
   A=record;S=A.species
   $('#grow').hidden=m!=='young'
   write('#grow','Grow a fresh planet')
   $('#grow').disabled=false
   const towns=m==='towns'
   slider.min=towns?148:A.years.findIndex(f=>f.length)+1
   slider.max=towns?153:A.years.length
   year=towns?148:m==='young'?50:80
   id=towns?1:m==='young'?84:148
   for(const k of ['young','drift','towns'])$('#'+k).setAttribute('aria-pressed',m===k)
   show()
 }
 for(const k of ['young','drift','towns'])$('#'+k).onclick=()=>choose(k)
 $('#planet').onclick=()=>{planet=!planet;show()}
 sel.onchange=()=>{stop();id=+sel.value;show()}
 slider.oninput=()=>{stop();year=+slider.value;show()}
 function move(n){
   stop()
   if(mode==='towns')year+=n
   else id=+sel.options[(sel.selectedIndex+n+sel.length)%sel.length].value
   show()
 }
 $('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1)
 $('#play').onclick=()=>{
   if(timer)return stop()
   if(year===+slider.max)year=+slider.min
   show();write('#play','Pause')
   timer=setInterval(()=>{year++;show();if(year>=+slider.max)stop()},1100)
 }
 function notes(title,html){
   stop();write('h2',title);$('#notes').innerHTML=html;dialog.showModal()
 }
 $('#info').onclick=()=>notes(a.name+' · Traits','<p>Simulation record '+a.id+' · optimum '+a.g.tOpt.toFixed(2)+' °C · tolerance '+a.g.tW.toFixed(2)+' °C</p><table>'+
 Object.entries(labels).map(([k,v])=>'<tr><th>'+k+'</th><td>'+v[a.L[k]]+'</td></tr>').join('')+
 '</table><p>Ear shape and markings interpret these traits. Motion is a model preview. The landscape illustrates the selected cell.</p><p>Globe marker · '+(mode==='towns'?'town centre':'highest cover cell')+' '+site.k+' · '+site.veg+'% vegetation · '+site.rain+' mm rain.</p>')
 $('#details').onclick=()=>{
   if(mode==='towns'){
     notes(town.name,'<p>Year '+year+' → '+(year+1)+' · Local production and stores in simulation units. Trade, decay and use can change the balance.</p><table><tr><th>Good</th><th>Start</th><th>Local</th><th>End</th></tr>'+
       ['stone','timber','flint','shells','ore','salt'].map(k=>'<tr><td>'+k+'</td>'+[town.before,town.output,town.after].map(o=>'<td>'+(o?.[k]?.toFixed(2)??'—')+'</td>').join('')+'</tr>').join('')+
       '</table><strong>'+a.name+' · Digging tools</strong>'+R.history.map(t=>'<p>Year '+t.year+' · '+t.name+'</p>').join('')+'<p>These are earlier lineage records. The simulation does not trace one stone into a particular tool.</p>')
     return
   }
   const chain=[]
   for(let x=a;x;x=S[x.parent])chain.unshift(x)
   const children=Object.values(S).filter(x=>x.parent===a.id)
   const button=x=>'<button data-k="'+x.id+'">'+x.name+' · '+x.born+' · '+labels.limbs[x.L.limbs]+(x.L.ends?' / '+labels.ends[x.L.ends]:'')+'</button>'
   notes('Line of descent','<p>Visit each relative in its first recorded year.</p>'+chain.map(button).join('')+
     (children.length?'<p>Direct descendants in this run</p>'+children.map(button).join(''):'')+
     '<p>Each frame includes the full planet. The viewer draws one lineage at a time. Scrubbing can switch focus when a lineage disappears.</p>')
   for(const b of dialog.querySelectorAll('[data-k]'))b.onclick=()=>{
     id=+b.dataset.k;year=A.years.findIndex(f=>f.some(([k])=>k===id))+1
     dialog.close();planet=false;show()
   }
 }
 $('#grow').onclick=()=>{
   stop()
   const button=$('#grow')
   button.disabled=true
   button.textContent='Starting planet…'
   worker=new Worker('./grow-world.js')
   const fail=message=>{
     worker.terminate();worker=null;button.disabled=false
     button.textContent='Retry planet'
     notes('World unavailable','<p>Simulation stopped. The previous world is intact.</p>')
     console.warn(message)
   }
   worker.onerror=e=>fail(e.message)
   worker.onmessage=({data})=>{
     if(data.error)return fail(data.error)
     if(data.year){button.textContent='Growing · '+data.year+' / 80 years';return}
     const w=data.world,first=w.years.findIndex(x=>x.length)
     if(first<0||w.years.slice(first).some(x=>!x.length))return fail('No continuous animal record')
     stop();worker.terminate();worker=null;button.disabled=false
     button.textContent='Grow another planet'
     A=w;S=A.species;slider.min=first+1;slider.max=w.years.length
     year=w.years.length;id=w.years.at(-1)[0][0];planet=true;show()
   }
   worker.postMessage(freshSeed++)
 }
 choose('drift');$('#status').hidden=true
}
start().catch(e=>{console.error(e);$('#status').textContent='Could not load the 3D world. Check WebGL and reload.'})

