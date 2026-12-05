// build 50: the three-column editor
module.exports=async(page,log)=>{const {openTools}=require('./toolrail.js');const fs=require('fs'),path=require('path');const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 await s(6000); await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click();});
 await openTools(page); await page.click('.fr-add'); await page.click('[data-life="animal"]'); await s(500);
 check('Basic animal opens the editor',await page.evaluate(()=>!document.querySelector('.ed').hidden&&__designer.state().king==='animal'&&__designer.state().parent==='0'));
 const L=await page.evaluate(()=>({grid:document.querySelectorAll('#edgrid button').length,lines:__designer.K().lines.length,card:!!document.querySelector('.ed-evo'),canvas:edcv.getBoundingClientRect().height>100}));
 check('Components grid, card with Evolution list, drawn organism',L.grid===L.lines&&L.card&&L.canvas,JSON.stringify(L));
 const e0=await page.evaluate(()=>__designer.energy().cost);
 await page.click('#edgrid [data-line="limbs"]'); await s(100); await page.click('.ed-btns [data-act="evolve"]'); await s(150);
 const st1=await page.evaluate(()=>({l:__designer.state().L.limbs,e:__designer.energy().cost,txt:edcard.innerText.slice(0,40)}));
 check('Evolve adds one level (fins) and costs energy',st1.l===1&&st1.e>e0,JSON.stringify(st1));
 await page.click('.ed-evo li.next'); await s(150); check('Tapping the next level in the Evolution list evolves too',await page.evaluate(()=>__designer.state().L.limbs===2));
 await page.click('[data-act="undo"]'); await s(150); check('Undo goes back one change',await page.evaluate(()=>__designer.state().L.limbs===1));
 /* Push it over budget. Once the over-budget overlay is up the editor's own controls stop taking taps, and a part
    whose next level does not exist (or whose button the overlay covers) cannot be clicked at all — so pick each part
    in the page, skip the ones the product refuses, and stop as soon as the warning is showing. What is measured is
    the warning, not which parts got us there. */
 for(const line of ['brain','size','eyes','skin','reach','tail']){ if(await page.evaluate(()=>!edover.hidden)) break;
   const picked=await page.evaluate(l=>{const b=document.querySelector(`#edgrid [data-line="${l}"]`); if(!b||b.disabled) return false; b.click(); return true;},line);
   if(!picked) continue;
   for(let i=0;i<4;i++){const b=await page.$('.ed-btns [data-act="evolve"]:not([disabled])'); if(!b)break; await b.click(); await s(40);} }
 const ov=await page.evaluate(()=>({e:__designer.energy(),why:__designer.why(),shown:!edover.hidden,txt:edover.textContent,go:document.querySelector('[data-act="go"]').disabled}));
 check('Over budget: red warning, Set it down disabled',ov.e.cost>ov.e.cap&&ov.shown&&/Energy limit surpassed/.test(ov.txt)&&ov.go,JSON.stringify(ov).slice(0,160));
 await page.screenshot({path:'/tmp/ed1.png'});
 await page.click('[data-act="reset"]'); await s(150); check('Reset returns to the start',await page.evaluate(()=>Object.values(__designer.state().L).every(v=>v===0)));
 // export / import
 await page.click('#edgrid [data-line="limbs"]'); await page.click('.ed-btns [data-act="evolve"]'); await s(80);
 await page.click('[data-act="export"]'); await s(200); const t=await page.evaluate(()=>edtext.value); check('Export gives the design as text',/"limbs":1/.test(t),t.slice(0,80));
 await page.click('[data-act="reset"]'); await page.click('[data-act="import"]'); await page.fill('#edtext',t); await page.click('[data-act="ioapply"]'); await s(150);
 check('Import brings it back',await page.evaluate(()=>__designer.state().L.limbs===1));
 // kingdoms
 await page.click('.ed-king [data-k="plant"]'); await s(200); check('Switching to plants rebuilds the grid',await page.evaluate(()=>__designer.state().king==='plant'&&document.querySelectorAll('#edgrid button').length===__designer.K().lines.length));
 await page.screenshot({path:'/tmp/ed2.png'});
 // set it down
 await page.click('[data-act="go"]'); await s(200); check('Set it down closes the editor and arms the map',await page.evaluate(()=>document.querySelector('.ed').hidden&&dgo.getAttribute('aria-pressed')==='true'));
 /* From the organism card. The world this page opens holds no animals (the test never sets one down), so the old
    version of this check could never run here: it looked for an animal on an empty world. Load a world that has them,
    open a real animal's card through the page's own entry point, and require the editor to come up FROM that animal
    (the parent id), which is the thing the card's Evolve button is for. */
 const fx=fs.readFileSync(path.join(__dirname,'fixtures','living.s2w.txt'),'utf8');
 const org=await page.evaluate(async t=>{const o=await Saves.open(t);Saves.apply(o,'editor-animal');await new Promise(r=>setTimeout(r,400));const a=__planet.animals&&__planet.animals[0];if(!a)return null;__openOrg(a.id);return {id:String(a.id),n:__planet.animals.length};},fx);
 await s(800);
 const card=org?await page.evaluate(()=>{const c=document.getElementById('orgcard');return {open:!!c&&!c.hidden,evolve:!!c&&!!c.querySelector('[data-oc="evolve"]')};}):{open:false,evolve:false};
 if(!org) log('INFO the living fixture has no animal to open from an organism card');
 if(org&&card.open&&card.evolve){ await page.click('#orgcard [data-oc="evolve"]'); await s(900);
   const from=await page.evaluate(()=>({open:!document.querySelector('.ed').hidden,king:__designer.state().king,parent:String(__designer.state().parent),name:edname.textContent}));
   check('Evolve on an organism card opens it in the editor, from that animal',from.open&&from.king==='animal'&&from.parent===org.id,`parent ${org.id} of ${org.n} animals`,'parent '+from.parent+', '+from.name);
 } else check('Evolve on an organism card opens it in the editor, from that animal',false,`a card for animal ${org?org.id:'(none)'}`,JSON.stringify(card));
 log(pass+' passed, '+fail+' failed');};
