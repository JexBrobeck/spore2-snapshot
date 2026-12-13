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
  const fs=require('node:fs');
  for(const [width,height] of [[430,932],[1400,850]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(500);
    const result=await page.evaluate(([w,h])=>{
      const P=__planet,c=document.createElement('canvas');c.width=w;c.height=h;
      const g=c.getContext('2d',{willReadFrequently:true});
      const models=[
        {id:801,land:true,L:{limbs:2,ends:1,reach:1,eyes:1,tail:2,size:1},color:[184,92,46]},
        {id:802,land:false,L:{limbs:1,eyes:1,size:1},color:[34,139,152]}
      ];
      const results=[],cost=[];
      const measure=(fn,context=g)=>{
        const times=[];
        for(let i=0;i<24;i++){
          const start=performance.now();fn(i);context.getImageData(0,0,1,1);
          if(i>=4)times.push(performance.now()-start);
        }
        times.sort((a,b)=>a-b);
        return [times[9],times[18]].map(n=>+n.toFixed(3));
      };
      const contact=document.createElement('canvas');contact.width=800;contact.height=420;
      const ctx=contact.getContext('2d');ctx.fillStyle='#203a45';ctx.fillRect(0,0,800,420);
      for(const [i,m] of models.entries()){
        const k=P.elev.findIndex(e=>(e>0)===m.land);
        const world=Object.create(P);
        Object.assign(world,{animals:[{...m,cover:{[k]:1}}],settlements:[],species:[],fungi:[]});
        const side=t=>Ground.draw(g,w,h,world,k,22+t/60);
        cost.push(['ground '+m.id,measure(side)]);
        let found=false;
        for(let t=0;t<60&&!found;t++){
          side(t);
          for(const a of Ground.hits()){
            if(!a.pose)continue;
            const p=a.pose,x=p.x,y=p.y-(m.land?1.1:0)*p.r;
            if(x<0||x>=w||y<0||y>=h)continue;
            found=Art.bodyPixel(Ground.sideCreature,p,x,y)&&Ground.hit(x,y)?.id===m.id;
            if(found)break;
          }
        }
        results.push(['ground painted body '+m.id,found]);
        for(const sideView of [true,false]){
          ctx.save();ctx.translate(200+400*i,sideView?(i?100:174):310);
          (sideView?Ground.sideCreature:Art.creature)(ctx,m.L,m.color,52,.3,{studio:true,sea:!m.land,moving:0,vary:m.id});ctx.restore();
        }
      }
      const original=patch;
      try{
        const k=P.elev.findIndex(e=>e>0);
        patch=new CloseUp.Patch(P,k);
        patch.food=[];patch.links=[];patch.bubbles=[];patch.calls=[];patch.fungi=[];
        patch.agents=Array.from({length:24},(_,j)=>({alive:true,age:10,id:j+1,sp:models[j%2],r:14,
          x:patch.W*(j%6+.5)/6,y:patch.H*(Math.floor(j/6)+.5)/4,e:1,max:1,th:j*.31}));
        cost.push(['close 24 bodies',measure(t=>{patch.t=t/60;drawPatch();},document.querySelector('#map').getContext('2d'))]);
        for(const a of patch.agents.slice(0,2)){
          results.push(['close body '+a.sp.id,bodyAt(patch,a.x,a.y)===a]);
        }
        const [back,front]=patch.agents;
        front.x=back.x;front.y=back.y;drawPatch();
        results.push(['frontmost close body',bodyAt(patch,back.x,back.y)===front]);
      }finally{patch=original;__draw();}
      const fruit=P.species.find(s=>s.parts?.fruit&&s.cover.some((v,k)=>v>.04&&P.elev[k]>0));
      let plant=false;
      if(fruit){
        const k=fruit.cover.findIndex((v,k)=>v>.04&&P.elev[k]>0);
        const world=Object.create(P);
        Object.assign(world,{animals:[],species:[fruit],fungi:[],settlements:[]});
        Ground.draw(g,w,h,world,k,22);
        for(const a of Ground.hits()){
          if(!a.pic)continue;
          const p=a.pic,xx=p.cv.getContext('2d'),data=xx.getImageData(0,0,p.cv.width,p.cv.height).data;
          for(let n=3;n<data.length;n+=28){
            if(data[n]<128)continue;
            const px=(n>>2)%p.cv.width-p.ox,py=Math.floor((n>>2)/p.cv.width)-p.oy;
            const x=p.x+px+(p.k||0)*py,y=p.y+py;
            if(x>0&&x<w&&y>0&&y<h&&Ground.hit(x,y)?.id===fruit.id){plant=true;break;}
          }
          if(plant)break;
        }
      }
      results.push(['painted fruit tree still picks',plant]);
      return {cost,results,canvas:[document.querySelector('#map').width,document.querySelector('#map').height],preview:contact.toDataURL()};
    },[width,height]);
    log('viewport',width,height,'map',JSON.stringify(result.canvas),'median and p95 ms',JSON.stringify(result.cost));
    for(const [name,ok] of result.results)check(name+' '+width,ok);
    if(width===430)fs.writeFileSync('AI-COLLABORATION/astra/overnight/bodies.png',Buffer.from(result.preview.split(',')[1],'base64'));
  }
  return {passed,failed};
};
