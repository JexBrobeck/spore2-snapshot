module.exports = async (page,log) => {
  let passed=0,failed=0;
  const check=(name,ok,detail='')=>{if(ok)passed++;else failed++;log(ok?'PASS':'FAIL',name,JSON.stringify(detail));};
  const ready=()=>page.waitForFunction(()=>window.__planet&&window.__startScreen&&window.__lsShell&&window.__save&&window.Saves);
  await ready();
  const data=await page.evaluate(()=>{
    const output=document.createElement('canvas');output.width=800;output.height=420;
    const g=output.getContext('2d');g.fillStyle='#203a45';g.fillRect(0,0,800,420);
    const results=[];
    for(const swim of [false,true])for(const side of [true,false]){
      const c=document.createElement('canvas');c.width=400;c.height=210;
      const ctx=c.getContext('2d');ctx.translate(200,side?(swim?100:174):100);
      (side?Ground.sideCreature:Art.creature)(ctx,swim?{limbs:1,eyes:1}:{limbs:2,ends:1,eyes:1,tail:2,reach:1},
        swim?[34,139,152]:[184,92,46],52,.3,{studio:true,sea:swim,moving:0,vary:swim?802:801,hitOnly:true});
      g.drawImage(c,swim?400:0,side?0:210);
      const a=ctx.getImageData(0,0,400,210).data, parts=[];
      for(let i=3;i<a.length;i+=4){
        if(a[i]<32)continue;
        let n=0;const todo=[i];
        while(todo.length){
          const j=todo.pop();if(!(a[j]>=32))continue;
          a[j]=0;n++;todo.push(j-4,j+4,j-1600,j+1600);
        }
        if(n>12)parts.push(n);
      }
      results.push([(swim?'swimmer':'walker')+(side?' side':' above'),parts]);
    }
    return {results,png:output.toDataURL()};
  });
  for(const [name,parts] of data.results)check(name,parts.length===1,parts);
  require('node:fs').writeFileSync('AI-COLLABORATION/astra/overnight/outline.png',Buffer.from(data.png.split(',')[1],'base64'));
  return {passed,failed};
};
