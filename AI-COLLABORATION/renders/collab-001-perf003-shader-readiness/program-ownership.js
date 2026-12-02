const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {loadFixture,pause,findTile}=require(path.join(process.env.ISOLATION_TOOLS,'lib/page'));
module.exports=async(page,log)=>{
  await require(process.env.ISOLATION_BOOTSTRAP).waitForBootstrap(page);
  await page.evaluate(pause);
  const loaded=await page.evaluate(loadFixture,{text:fs.readFileSync('tests/fixtures/settled.s2w.txt','utf8')});
  assert.equal(loaded.ok,true);
  const tile=await page.evaluate(findTile);
  assert.equal(tile.ok,true);
  const result=await page.evaluate(async ({i,j})=>{
    const {create}=await import('/vis3d.js');
    const proto=WebGL2RenderingContext.prototype;
    const originalCreate=proto.createProgram,originalDelete=proto.deleteProgram;
    const live=new Set();
    const rows=[];
    let gl, created=0, deleted=0;
    proto.createProgram=function(){
      const program=Reflect.apply(originalCreate,this,[]);
      if(this===gl&&program){live.add(program);created++;}
      return program;
    };
    proto.deleteProgram=function(program){
      if(this===gl&&live.delete(program))deleted++;
      return Reflect.apply(originalDelete,this,[program]);
    };
    const canvas=document.createElement('canvas');
    const api=create(canvas,{dpr:2});
    gl=canvas.getContext('webgl2');
    const sn={planet:__planet,system,focus:j*__planet.W+i,tier:'low',biomes:BIOMES,patch:{agents:[]}};
    const read=()=>({created,deleted,live:live.size,shader:api.info().shaderReadiness,geometry:api.info().geometries,textures:api.info().textures});
    try{
      const baseline=read();
      for(let i=0;i<8;i++){
        api.setMode('surface');
        api.frame(sn,0.016);
        api.frame(sn,0.016);
        const during=read();
        api.surfaceExit();
        rows.push({during,after:read()});
      }
      api.dispose();
      return {baseline,rows,final:read()};
    }finally{
      api.dispose();
      proto.createProgram=originalCreate;
      proto.deleteProgram=originalDelete;
    }
  },tile);
  log(JSON.stringify(result));
  assert.ok(result.rows.every(row=>row.during.live>0&&row.after.live===result.baseline.live&&row.after.shader.state==='cancelled'));
  assert.equal(result.final.created,result.final.deleted);
  log('PASS all observed WebGL program handles returned to baseline over eight pending-exit cycles');
  return {passed:1,failed:0};
};
