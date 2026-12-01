const { artifactPath } = require('./browser-artifacts');
// build 53: saves — slots, round trip, export/import, refusals, upgrade of a v89 save, determinism through save/load
const fs=require('fs'),path=require('path');const FP=require('./fp.js');
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 await s(6000); await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click(); const pl=document.getElementById('play'); if(pl.getAttribute('aria-pressed')==='true') pl.click();}); await s(300);
 check('Paused for the test',await page.evaluate(()=>document.getElementById('play').getAttribute('aria-pressed')!=='true'));
 await page.evaluate(()=>{__restart(Object.assign({},PlanetSim.DEFAULTS,{seed:4242}));__runSteps(48*6+20);}); // mid-year, year work waiting
 check('Saves module loaded, version 2',await page.evaluate(()=>window.Saves&&Saves.SAVE_VERSION===2));
 check('Three named slots and the autosave are listed',await page.evaluate(()=>{document.querySelector('#tabs [data-tab="game"]').click();return document.querySelectorAll('#svslots .sv-slot').length===4;}));
 // determinism through save/load: straight vs save→load mid-year
 const straight=await page.evaluate(src=>{__restart(Object.assign({},PlanetSim.DEFAULTS,{seed:4242}));__runSteps(48*6+20);__runSteps(48*4);return eval(src).hash;},FP);
 const viaSave=await page.evaluate(async src=>{__restart(Object.assign({},PlanetSim.DEFAULTS,{seed:4242}));__runSteps(48*6+20);const jd=JSON.stringify(__planet._jd);await Saves.saveTo('slot2');await Saves.loadFrom('slot2');__runSteps(48*4);return {h:eval(src).hash,jd};},FP);
 check('A save made mid-year, loaded and run on, matches the straight run',straight===viaSave.h,straight+' vs '+viaSave.h+' (year work at save: '+viaSave.jd+')');
 const noLook=await page.evaluate(async src=>{__restart(Object.assign({},PlanetSim.DEFAULTS,{seed:4242}));__runSteps(48*6+20);await Saves.saveTo('slot3');__runSteps(48*4);return eval(src).hash;},FP);
 const paused=await page.evaluate(async src=>{__restart(Object.assign({},PlanetSim.DEFAULTS,{seed:4242}));__runSteps(48*6+20);await new Promise(r=>setTimeout(r,1500));__runSteps(48*4);return eval(src).hash;},FP);
 check('Waiting while paused does not change the future',paused===straight,paused+' vs '+straight);
 check('Saving does not change the future',noLook===straight,noLook+' vs '+straight);
 check('Manual save reads back exactly (round-trip check)',await page.evaluate(()=>window.__lastRoundTrip&&__lastRoundTrip.ok),await page.evaluate(()=>JSON.stringify(window.__lastRoundTrip)));
 check('Save message is honest',await page.evaluate(()=>/Saved to Slot 3: .*Checked: it reads back exactly/.test(document.getElementById('savemsg').textContent)),await page.evaluate(()=>document.getElementById('savemsg').textContent));
 // slots list content
 await page.evaluate(()=>Saves.refresh()); await s(300);
 check('Slot rows show planet, year, size and when',await page.evaluate(()=>/year .*KB|MB/.test(document.querySelector('#svslots [data-slot="slot3"] small').textContent)),await page.evaluate(()=>document.querySelector('#svslots [data-slot="slot3"] small').textContent));
 // rename
 await page.evaluate(()=>{document.querySelector('#svslots button[data-sv="name"][data-slot="slot2"]').click();const i=document.querySelector('#svslots input[data-slot="slot2"]');i.value='Before the ice';i.dispatchEvent(new Event('change',{bubbles:true}));}); await s(400);
 check('A slot can be named',await page.evaluate(()=>document.querySelector('#svslots [data-slot="slot2"] b').textContent==='Before the ice'));
 // export → import in a fresh state gives an identical fingerprint
 const ex=await page.evaluate(async()=>{await Saves.exportWorld();const g=Saves.snapshot();return {text:__lastExport.text,name:__lastExport.name,size:__lastExport.size,hash:Saves.hash(g),msg:document.getElementById('svexpmsg').textContent};});
 check('Export names the file and is honest about downloads',/^spore2-.*-year\d+\.s2w$/.test(ex.name)&&/download/i.test(ex.msg),ex.name+' · '+ex.msg);
 check('Export starts with S2W: and is compressed',ex.text.startsWith('S2W:')&&ex.size<3e6,(ex.size/1024|0)+' KB');
 fs.writeFileSync(artifactPath('b53-export.txt'),ex.text);
 await page.evaluate(()=>{__restart(Object.assign({},PlanetSim.DEFAULTS,{seed:77}));__runSteps(48*2);});
 const im=await page.evaluate(async t=>{const o=await Saves.open(t);Saves.apply(o,'test');const g=Saves.snapshot();return {hash:Saves.hash(g),pv:o.preview};},ex.text);
 check('Import of the export gives an identical fingerprint',im.hash===ex.hash,ex.hash+' vs '+im.hash);
 // the import UI: paste → preview → load
 await page.evaluate(()=>{__restart(Object.assign({},PlanetSim.DEFAULTS,{seed:77}));document.getElementById('svimport').click();});
 await page.evaluate(t=>{document.getElementById('svpaste').value=t;document.getElementById('svcheck').click();},ex.text); await s(2500);
 const card=await page.evaluate(()=>document.querySelector('#svprev .sv-card')?document.querySelector('#svprev .sv-card').textContent:document.getElementById('svprev').textContent);
 check('Preview card shows planet, year, species and peoples before anything changes',/year/.test(card)&&/plants/.test(card)&&/people/.test(card)&&await page.evaluate(()=>__planet.p.seed===77),card);
 await page.evaluate(()=>document.getElementById('svload').click()); await s(1500);
 check('Load this world loads it',await page.evaluate(h=>Saves.hash(Saves.snapshot())===h,ex.hash));
 // refusals: the world must stay untouched
 const before=await page.evaluate(()=>Saves.hash(Saves.snapshot()));
 const bads=[['truncated',ex.text.slice(0,Math.floor(ex.text.length*0.6))],['not base64','S2W:@@@@!!!!'],['random text','hello world'],['empty',''],
  ['wrong version',JSON.stringify({v:99,format:'spore2-world'})],['no version',JSON.stringify({format:'spore2-world'})],
  ['wrong map size',null],['NaN in a map',null],['planet missing',null],['huge',null]];
 const msgs=await page.evaluate(async({bads,good})=>{const out=[];const g0=(await Saves.decode(good));
  const mut=(f)=>{const g=Saves.fromTree(JSON.parse(JSON.stringify(Saves.toTree(g0))),[]);f(g);return 'S2W:'+'';};
  const variants={
   'wrong map size':g=>{const p=g.system.bodies[g.cur].planet;p.elev=p.elev.slice(0,100);},
   'NaN in a map':g=>{const p=g.system.bodies[g.cur].planet;p.T[5]=NaN;},
   'planet missing':g=>{g.system.bodies[g.cur].planet=null;},
  };
  for(const [name,txt] of bads){let input=txt;
   if(variants[name]){const g=Saves.fromTree(JSON.parse(JSON.stringify(Saves.toTree(g0))),[]);variants[name](g);input=JSON.stringify(Saves.toTree(g));}
   if(name==='huge'){input=new Blob([new Uint8Array(51e6)]);}
   try{await Saves.open(input);out.push([name,'ACCEPTED']);}catch(e){out.push([name,e.message]);}}
  return out;},{bads,good:ex.text});
 for(const [n,m] of msgs) check('Refused: '+n,m!=='ACCEPTED'&&m.length>8,m);
 check('The running world is untouched after all refusals',await page.evaluate(h=>Saves.hash(Saves.snapshot())===h,before));
 // UI refusal message
 await page.evaluate(()=>{document.getElementById('svimport').click();document.getElementById('svpaste').value='S2W:AAAA';document.getElementById('svcheck').click();}); await s(800);
 check('The panel says why a file was refused and that nothing changed',await page.evaluate(()=>/Refused: .*Nothing was changed/.test(document.getElementById('svprev').textContent)),await page.evaluate(()=>document.getElementById('svprev').textContent));
 // v89 fixture upgrade
 const fx=path.join(__dirname,'fixtures','v89.s2w.txt');
 if(fs.existsSync(fx)){const t=fs.readFileSync(fx,'utf8');const r=await page.evaluate(async t=>{const o=await Saves.open(t);Saves.apply(o,'v89 fixture');__runSteps(48);return {from:o.from,v:o.g.v,msg:document.getElementById('savemsg').textContent,year:__planet.year,ok:isFinite(__planet.T[10])};},t);
  check('A version-1 save made by v89 loads, upgrades and says so',r.from===1&&r.v===2&&/Upgraded from version 1/.test(r.msg)&&r.ok,JSON.stringify(r));}
 else check('v89 fixture present',false,fx);
 // old raw save in the IndexedDB 'manual' key (as v89 wrote it) shows as slot 1 and loads
 const leg=await page.evaluate(async()=>{const g=__save.snapshotGame();g.v=1;delete g.format;delete g.settings;g.system.bodies.forEach(b=>delete b.roamer);await __save.idb('readwrite',s=>s.delete('slot1'));await __save.idb('readwrite',s=>s.put(g,'manual'));await Saves.refresh();const txt=document.querySelector('#svslots [data-slot="slot1"] small').textContent;const ok=await Saves.loadFrom('slot1');return {txt,ok,msg:document.getElementById('savemsg').textContent};});
 check('An old save from before build 53 still shows and loads (upgraded)',leg.ok&&/older save/.test(leg.txt)&&/Upgraded from version 1/.test(leg.msg),JSON.stringify(leg));
 // autosave before irreversible action
 const au=await page.evaluate(async()=>{const t0=Saves.lastAuto().at;const b=document.getElementById('wipe');b.click();await new Promise(r=>setTimeout(r,600));b.click();await new Promise(r=>setTimeout(r,1500));return {t0,a:Saves.lastAuto()};});
 check('Autosaved before wiping out all life',au.a.at>au.t0&&/before wipe/.test(au.a.why),JSON.stringify(au));
 const eq=await page.evaluate(async()=>{const o=await Saves.open(await (await fetch('tests/fixtures/mature.s2w.txt')).text());Saves.apply(o,'eq');__runSteps(30);const g=Saves.snapshot();const a=JSON.stringify(Saves.toTree(g));const t0=performance.now();const b=await Saves.freezeAsync(g);return {same:a===b,len:a.length,ms:Math.round(performance.now()-t0)};});
 check('The sliced writer (build 57) gives exactly the same text as the one-shot one',eq.same,JSON.stringify(eq));
 log(pass+' passed, '+fail+' failed');};
