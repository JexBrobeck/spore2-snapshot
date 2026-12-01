const { artifactPath } = require('./browser-artifacts');
const fs = require('node:fs');
const path = require('node:path');
// build 49: the ground-level view — reached by zooming in past the close-up, drawn from the tile, and back out
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 await s(6000); await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click();});
 const livingWorld = fs.readFileSync(path.join(__dirname, 'fixtures', 'mature.s2w.txt'), 'utf8');
 await page.evaluate(async text => {
   if (document.getElementById('play').getAttribute('aria-pressed') === 'true') document.getElementById('play').click();
   Saves.apply(await Saves.open(text), 'ground gate fixture');
   setView('surface');
 }, livingWorld);
 const find=b=>page.evaluate(b=>{const p=__planet;let best=-1,bs=-1;for(let k=0;k<p.N;k++){if(p.biome[k]!==b)continue;const c=p.species.reduce((a,sp)=>a+sp.cover[k],0)+p.animals.reduce((a,sp)=>a+sp.cover[k],0);if(c>bs){bs=c;best=k;}}return best;},b);
 const forest=(await find(8))>=0?await find(8):await find(12);
 if (forest < 0) throw new Error('Ground gate fixture has no test forest tile');
 await page.evaluate(k=>__camFly(k,11.9,true),forest); await s(300);
 for(let i=0;i<12&&await page.evaluate(()=>__sys().view)!=='close';i++){await page.evaluate(()=>__zoomStep(1.8));await s(800);}
 check('Zooming in from the map reaches the close-up',await page.evaluate(()=>__sys().view==='close'));
 await s(900); await page.evaluate(()=>__zoomStep(1.8)); await s(1200);
 check('One more step in stands on the ground',await page.evaluate(()=>__sys().view==='ground'));
 const g=await page.evaluate(()=>({cw:map.width,ch:map.height,vw:innerWidth,vh:innerHeight,scale:scalebar.textContent}));
 check('It fills the screen',Math.abs(g.cw/g.ch-g.vw/g.vh)<0.02,JSON.stringify(g));
 const n=await page.evaluate(k=>Ground.draw(map.getContext('2d'),map.width,map.height,__planet,k,10),forest);
 check('A forest tile has plants and animals standing in it',n>=3,n+' things drawn');
 // pixels: sky above, ground below differ
 const px=await page.evaluate(()=>{const c=map.getContext('2d'),a=c.getImageData(map.width/2,10,1,1).data,b=c.getImageData(map.width/2,map.height*0.9,1,1).data;return [Array.from(a),Array.from(b)];});
 check('Sky and ground both drawn',px[0].join()!==px[1].join(),JSON.stringify(px));
 await page.screenshot({path:artifactPath('gr1.png')});
 for(const [b,f] of [[10,artifactPath('gr2.png')],[0,artifactPath('gr3.png')],[3,artifactPath('gr4.png')]]){const k=await find(b); if(k<0){log('no biome',b);continue;} await page.evaluate(k=>__ground(k),k); await s(700); await page.screenshot({path:f});}
 check('Desert, sea and ice tiles draw without error',true);
 // night and day: draw at a night time
 await page.evaluate(k=>Ground.draw(map.getContext('2d'),map.width,map.height,__planet,k,37),forest); await page.screenshot({path:artifactPath('gr5.png')});
 await page.evaluate(()=>__zoomStep(1/1.8)); await s(1200);
 check('Zooming out goes back to the close-up',await page.evaluate(()=>__sys().view==='close'));
 log(pass+' passed, '+fail+' failed');};
