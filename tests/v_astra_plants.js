module.exports=async(page,log)=>{
  let passed=0, failed=0;
  const check=(name,ok,d='')=>{ok?passed++:failed++;log(ok?'PASS':'FAIL',name,JSON.stringify(d));};
  const wait=ms=>page.waitForTimeout(ms);
  await page.waitForFunction(()=>window.__lsShell&&window.__planet);
  const click=async (sel,trial=false)=>{
    try{await page.locator(sel).first().click({trial,timeout:1800});check(sel,true);await wait(220);}
    catch(e){check(sel,false,e.message.slice(0,140));}
  };
  for(const [w,h] of [[430,932],[1400,850]]){
    const a=await page.evaluate(([w,h])=>{
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const g=c.getContext('2d'),P=Object.create(__planet), k=P.elev.findIndex(e=>e>0);
      const cover={[k]:.8};
      P.animals=[]; P.settlements=[];
      P.species=[{id:7101,cover,color:[65,142,75],leafType:'broad',L:{stem:3,branches:2,leaves:2,repro:1}}];
      P.fungi=[{id:7102,cover,color:[191,74,38],mode:'sap',L:{stalk:1,cap:3,roots:0,digest:1}}];
      const times=[];
      for(let i=0;i<72;i++){
        const t=performance.now();Ground.draw(g,w,h,P,k,25+i*.016);
        if(i>=12)times.push(performance.now()-t);
      }
      times.sort((a,b)=>a-b);
      const hits=Ground.hits().filter(o=>o.pic);
      function pick(kind,lo,hi){
        for(const o of hits.slice().reverse()){
          if(o.kind!==kind)continue;
          const p=o.pic,s=o.r/(kind==='plant'?.9:1.2),ctx=p.cv.getContext('2d');
          const {width:W,height:H}=p.cv, data=ctx.getImageData(0,0,W,H).data;
          for(let j=0;j<H;j++){
            const dy=j+.5-p.oy;if(-dy/s<lo||-dy/s>hi)continue;
            for(let i=0;i<W;i++){
              if(data[(j*W+i)*4+3]<230)continue;
              const x=p.x+i+.5-p.ox+p.k*dy,y=p.y+dy;
              if(x>0&&x<w&&y>0&&y<h&&Ground.hit(x,y)===o)return [o.id,x,y];
            }
          }
        }
      }
      return {count:hits.length,median:times[29],p95:times[56],crown:pick('plant',.77,1.2),trunk:pick('plant',.12,.3),cap:pick('fungus',.31,.46)};
    },[w,h]);
    log(w+' draw ms',JSON.stringify(a));
    check(w+' sprites',a.count===11);
    for(const kind of ['crown','trunk','cap'])check(w+' '+kind,a[kind]?.[0]===(kind==='cap'?7102:7101));
  }
  return {passed,failed};
};
