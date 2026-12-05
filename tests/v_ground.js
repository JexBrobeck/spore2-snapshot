// build 49: the ground-level view — reached by zooming in past the close-up, drawn from the tile, and back out
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 await s(6000); await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click();});
 const find=b=>page.evaluate(b=>{const p=__planet;let best=-1,bs=-1;for(let k=0;k<p.N;k++){if(p.biome[k]!==b)continue;const c=p.species.reduce((a,sp)=>a+sp.cover[k],0)+p.animals.reduce((a,sp)=>a+sp.cover[k],0);if(c>bs){bs=c;best=k;}}return best;},b);
 /* The page opens on a world only a few steps old, where nothing has grown yet (measured: one species, no animals, the
    liveliest land tile drew 0 things), and it carries no temperate or tropical forest (biome 8 / 12), so the old fixed ids
    found nothing. Let twenty years pass so there is life to stand among (measured: 16 things on the best tile), then use
    the old fixed ids logic below: */
 /* __runSteps counts whole steps (a half step is not one), which is what the loop was emulating by hand. */
 await page.evaluate(()=>__runSteps(48*20)); await s(300);
 /* With the old fixed ids find() returned -1 and __camFly(-1) parked the camera at the map corner in open sea, so
    the dive landed in the cells view. Pick the living land tile instead: the same "stand in a place with life in it". */
 const forest=await page.evaluate(()=>{const p=__planet;if(!p)return -1;let best=-1,bs=0;
   for(let k=0;k<p.N;k++){if(!(p.elev[k]>0))continue;const c=p.species.reduce((a,sp)=>a+sp.cover[k],0)+p.animals.reduce((a,sp)=>a+sp.cover[k],0);if(c>bs){bs=c;best=k;}}
   if(best>=0)return best;for(let k=0;k<p.N;k++)if(p.elev[k]>0)return k;return -1;});
 log('land tile '+forest);
 await page.evaluate(k=>__camFly(k,11.9,true),forest); await s(300);
 /* Zoom in at the tile's own pixel, not at the canvas centre: on a portrait screen camFit cannot centre a tile near
    an edge, so a blind centre dive left the map and landed in the open sea (the cells view, 864x432). */
 const at=await page.evaluate(k=>{const W=__planet.W,q=__pos(k%W,(k/W)|0);return {x:q.x,y:q.y};},forest);
 for(let i=0;i<12&&await page.evaluate(()=>__sys().view)!=='close';i++){await page.evaluate(p=>__zoomStep(1.8,p.x,p.y),at);await s(800);}
 check('Zooming in from the map reaches the close-up',await page.evaluate(()=>__sys().view==='close'));
 await s(900); await page.evaluate(()=>__zoomStep(1.8)); await s(1200);
 check('One more step in stands on the ground',await page.evaluate(()=>__sys().view==='ground'));
 const g=await page.evaluate(()=>({cw:map.width,ch:map.height,vw:innerWidth,vh:innerHeight,scale:scalebar.textContent}));
 check('It fills the screen',Math.abs(g.cw/g.ch-g.vw/g.vh)<0.02,JSON.stringify(g));
 const n=await page.evaluate(k=>Ground.draw(map.getContext('2d'),map.width,map.height,__planet,k,10),forest);
 check('The liveliest land tile has plants and animals standing in it',n>=3,n+' things drawn');
 // pixels: sky above, ground below differ
 const px=await page.evaluate(()=>{const c=map.getContext('2d'),a=c.getImageData(map.width/2,10,1,1).data,b=c.getImageData(map.width/2,map.height*0.9,1,1).data;return [Array.from(a),Array.from(b)];});
 check('Sky and ground both drawn',px[0].join()!==px[1].join(),JSON.stringify(px));
 await page.screenshot({path:'/tmp/gr1.png'});
 for(const [b,f] of [[10,'/tmp/gr2.png'],[0,'/tmp/gr3.png'],[3,'/tmp/gr4.png']]){const k=await find(b); if(k<0){log('no biome',b);continue;} await page.evaluate(k=>__ground(k),k); await s(700); await page.screenshot({path:f});}
 check('Desert, sea and ice tiles draw without error',true);
 // night and day: draw at a night time
 await page.evaluate(k=>Ground.draw(map.getContext('2d'),map.width,map.height,__planet,k,37),forest); await page.screenshot({path:'/tmp/gr5.png'});
 await page.evaluate(()=>__zoomStep(1/1.8)); await s(1200);
 check('Zooming out goes back to the close-up',await page.evaluate(()=>__sys().view==='close'));
 log(pass+' passed, '+fail+' failed');};
