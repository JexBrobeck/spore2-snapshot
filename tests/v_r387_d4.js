module.exports = async (page,log) => {
  let passed=0,failed=0;
  const check=(name,ok,detail='')=>{if(ok)passed++;else failed++;log(ok?'PASS':'FAIL',name,JSON.stringify(detail));};
  const ready=()=>page.waitForFunction(()=>window.__planet&&window.__startScreen&&window.__lsShell&&window.__save&&window.Saves);
  await ready();
  await page.evaluate(async()=>{
    __startScreen.close();
    if(!document.querySelector('#welcome').hidden)document.querySelector('#welcomeok').click();
    Saves.apply(await Saves.open(await (await fetch('/tests/fixtures/mature.s2w.txt')).text()),'Design probe');
    if(playing)document.querySelector('#play').click();
    __lsShell.setTray(null);
  });
  await page.waitForTimeout(1000);
  await page.evaluate(()=>document.querySelector('#views [data-v=close]').click());
  await page.waitForTimeout(900);
  const tall=await page.evaluate(()=>{
    const p=__sys().patch,c=document.querySelector('#map'),r=c.getBoundingClientRect();
    const s=c.width/p.W,oy=Math.max(0,(c.height-p.H*s)/2);
    const a=p.agents.find(a=>a.alive);
    if(!a)throw Error('No live fixture agent');
    p.agents=[a];p.selected=null;
    Object.assign(a,{x:p.W/2,y:p.H*.22,r:56,th:0,age:10,sick:false});
    drawPatch();
    const x=Math.round(r.left+(a.x+40)*s*r.width/c.width);
    const y=Math.round(r.top+(a.y*s+oy)*r.height/c.height);
    // Find an exposed row with the same off-centre offset while paused.
    let row=y;
    for(let dy=0;dy<r.height;dy++){
      const py=y+dy;
      if(document.elementFromPoint(x,py)!==c)continue;
      const centre=viewXY({clientX:x,clientY:py},p.W,p.H);
      if(centre.y<0||centre.y>p.H)continue;
      a.y=centre.y;row=py;drawPatch();break;
    }
    const hit=document.elementFromPoint(x,row);
    const q=viewXY({clientX:x,clientY:row},p.W,p.H);
    const exact=bodyAt(p,q.x,q.y)===a;
    const shifted=bodyAt(p,q.x,q.y-oy/s)===a;
    return {x,y:row,element:hit?.localName+"#"+hit?.id,oy,id:a.id,exact,shifted,distance:Math.hypot(q.x-a.x,q.y-a.y),
      exposed:hit===c};
  });
  check('F5 letterbox and exposed target beyond fallback',tall.oy>0&&tall.distance>34&&tall.exposed,tall);
  check('F5 direct body pixel hit',tall.exact);
  check('F5 subtracting the origin twice misses',!tall.shifted);
  if(tall.exposed)await page.touchscreen.tap(tall.x,tall.y);
  const id=await page.evaluate(()=>__sys().patch.selected?.id);
  check('F5 actual tap returns same animal',id===tall.id,id);
  await page.evaluate(()=>document.querySelector('#views [data-v=surface]').click());
  for(const [width,height] of [[430,932],[1400,850]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(450);
    const report=await page.evaluate(([width,height])=>{
      const c=document.createElement('canvas');c.width=width;c.height=height;
      const P=__planet,k=P.elev.findIndex(e=>e>0),world=Object.create(P);
      const animals=Array.from({length:24},(_,i)=>({id:700+i,land:true,
        L:{limbs:2,tail:2,eyes:1,ends:1,reach:1,size:1},color:[186,90,45],cover:{[k]:1}}));
      Object.assign(world,{animals,species:[],fungi:[],settlements:[]});
      Ground.draw(c.getContext('2d'),width,height,world,k,23);
      const bodies=Ground.hits().filter(h=>h.pose);
      const targets=bodies.map(h=>[h.x,h.pose.y-h.pose.r*1.1]).filter(([x,y])=>x>=0&&x<width&&y>0&&y<height);
      const timings=[],hits=[];
      for(let i=0;i<110;i++){
        const point=targets[i%targets.length],t=performance.now();
        const hit=Ground.hit(...point);
        const elapsed=performance.now()-t;
        if(i>=10){timings.push(elapsed);hits.push(hit?.kind==='animal');}
      }
      timings.sort((a,b)=>a-b);
      return {width,bodies:bodies.length,targets:targets.length,samples:hits.length,hits:hits.filter(Boolean).length,
        medianMs:timings[49],p95Ms:timings[94],maxMs:timings[99]};
    },[width,height]);
    check('F6 crowded Ground.hit '+width,report.bodies===72&&report.targets>10&&report.hits===100,report);
  }
  return {passed,failed};
};
