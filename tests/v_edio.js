// build 53: editor import checked atomically (12 bad designs change nothing), honest export messages, design library
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 await s(6000); await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click(); localStorage.removeItem('spore2.designs'); __editor.open();}); await s(400);
 const good=await page.evaluate(()=>{const st=__designer.state();return JSON.stringify({spore2:1,king:st.king,L:st.L,type:st.type});});
 const g=JSON.parse(good); const lines=Object.keys(g.L); const L0=lines[0];
 const animalK=await page.evaluate(()=>{const K=__designer.kings('animal');return {lines:K.lines.map(l=>[l.id,l.levels.length]),type0:K.type0,types:Object.keys(K.types)};});
 const maxed={};animalK.lines.forEach(([id,n])=>maxed[id]=n-1);
 const bads=[['not JSON','hello'],['an array','[1,2]'],['wrong marker',JSON.stringify(Object.assign({},g,{spore2:2}))],['made-up kingdom',JSON.stringify(Object.assign({},g,{king:'dragon'}))],['prototype kingdom',JSON.stringify(Object.assign({},g,{king:'__proto__'}))],
  ['no parts',JSON.stringify({spore2:1,king:g.king,type:g.type})],['unknown part',JSON.stringify(Object.assign({},g,{L:Object.assign({},g.L,{wings9:1})}))],['missing part',JSON.stringify(Object.assign({},g,{L:Object.fromEntries(lines.slice(1).map(k=>[k,g.L[k]]))}))],
  ['level too high',JSON.stringify(Object.assign({},g,{L:Object.assign({},g.L,{[L0]:99})}))],['fractional level',JSON.stringify(Object.assign({},g,{L:Object.assign({},g.L,{[L0]:0.5})}))],['unknown type',JSON.stringify(Object.assign({},g,{type:'laser'}))],
  ['over budget',JSON.stringify({spore2:1,king:'animal',L:maxed,type:animalK.type0})]];
 const before=await page.evaluate(()=>JSON.stringify(__designer.state()));
 for(const [n,t] of bads){const r=await page.evaluate(t=>{document.querySelector('.ed [data-act="import"]').click();document.getElementById('edtext').value=t;document.querySelector('.ed [data-act="ioapply"]').click();return {imp:window.__edImport,msg:document.getElementById('edmsg').textContent,st:JSON.stringify(__designer.state())};},t);
  check('Bad design refused: '+n,r.imp&&!r.imp.ok&&/Nothing was changed/.test(r.msg)&&r.st===before,r.msg);}
 check('After 12 bad designs the editor is unchanged',await page.evaluate(b=>JSON.stringify(__designer.state())===b,before));
 // a good design of another kingdom applies in one go
 const fung=await page.evaluate(()=>{const K=__designer.kings('fungus');const L={};K.lines.forEach(l=>L[l.id]=0);return JSON.stringify({spore2:1,king:'fungus',L,type:K.type0});});
 const r2=await page.evaluate(t=>{document.querySelector('.ed [data-act="import"]').click();document.getElementById('edtext').value=t;document.querySelector('.ed [data-act="ioapply"]').click();return {imp:window.__edImport,king:__designer.state().king,hidden:document.getElementById('edio').hidden};},fung);
 check('A good design (another kingdom) is applied',r2.imp.ok&&r2.king==='fungus'&&r2.hidden,JSON.stringify(r2));
 // export messages
 await page.evaluate(()=>document.querySelector('.ed [data-act="export"]').click()); await s(800);
 const ex=await page.evaluate(()=>window.__edExport);
 check('Export reports the copy and the save separately, as they happened',ex&&/(Copied\.|clipboard is not allowed)/.test(ex.msg)&&/Saved on this device/.test(ex.msg)&&(ex.copied?/^Copied/.test(ex.msg):/not allowed/.test(ex.msg)),JSON.stringify(ex));
 const ex2=await page.evaluate(async()=>{const st=Storage.prototype.setItem;Storage.prototype.setItem=function(k){if(k==='spore2.designs')throw new Error('quota');return st.apply(this,arguments);};document.querySelector('.ed [data-act="export"]').click();await new Promise(r=>setTimeout(r,800));Storage.prototype.setItem=st;return window.__edExport;});
 check('When the device refuses to store, export says so',ex2&&/Could not save on this device/.test(ex2.msg),JSON.stringify(ex2));
 // library
 await page.evaluate(()=>{document.querySelector('.ed [data-act="library"]').click();}); await s(200);
 const n1=await page.evaluate(()=>document.querySelectorAll('#edlist .ed-li').length);
 check('Library lists saved designs',n1===1,n1);
 await page.evaluate(()=>document.querySelector('.ed [data-act="libsave"]').click()); await s(100);
 await page.evaluate(()=>document.querySelector('#edlist .ed-li [data-lib="dup"]').click()); await s(100);
 check('Save this design and Duplicate add entries',await page.evaluate(()=>document.querySelectorAll('#edlist .ed-li').length)===3);
 await page.evaluate(()=>{document.querySelector('#edlist .ed-li [data-lib="rename"]').click();const i=document.querySelector('#edlist .ed-li input');i.value='Moss mat';i.dispatchEvent(new Event('change',{bubbles:true}));}); await s(100);
 check('Rename works',await page.evaluate(()=>document.querySelector('#edlist .ed-li b').textContent==='Moss mat'));
 await page.evaluate(()=>document.querySelector('#edlib [data-lf="animal"]').click()); await s(100);
 const fa=await page.evaluate(()=>document.querySelectorAll('#edlist .ed-li').length);
 await page.evaluate(()=>document.querySelector('#edlib [data-lf="fungus"]').click()); await s(100);
 const ff=await page.evaluate(()=>document.querySelectorAll('#edlist .ed-li').length);
 check('Filter by kingdom',fa===0&&ff===3,fa+' animals, '+ff+' fungi');
 await page.evaluate(()=>{const b=document.querySelector('#edlist .ed-li [data-lib="del"]');b.click();}); await s(600); await page.evaluate(()=>{const b=document.querySelector('#edlist .ed-li [data-lib="del"]');b.click();}); await s(200);
 check('Delete (with a second tap) removes one',await page.evaluate(()=>document.querySelectorAll('#edlist .ed-li').length)===2);
 // load from library: switch to plant, then load a fungus design
 await page.evaluate(()=>{document.querySelector('.ed [data-act="libclose"]').click();document.querySelector('.ed [data-k="plant"]').click();document.querySelector('.ed [data-act="library"]').click();document.querySelector('#edlib [data-lf="all"]').click();document.querySelector('#edlist .ed-li [data-lib="load"]').click();}); await s(200);
 check('Load from the library applies the design',await page.evaluate(()=>__designer.state().king==='fungus'&&document.getElementById('edlib').hidden));
 log(pass+' passed, '+fail+' failed');};
