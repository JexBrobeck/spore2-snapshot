'use strict';
// Exact, single-match response edits. All product files on disk remain untouched.
const assert = require('node:assert/strict');
function swap(s,needle,value){
  assert.equal(s.split(needle).length,2,needle);
  return s.replace(needle,()=>value);
}
function surface(source){
  let s=source;
  for(const [needle,key] of [
    ['updateAnimals(dt);','poseFill'],['updatePlants(dt);','flora'],
    ['const slotA = recorder.agent(a);','record'],
    ['const pose = S.agentPose(st, a, snapDt, win);','pose'],
    ['const d = specFor(a.sp);','descriptor'],
    ['recorder.submit(slotA, a.id, pi, p.shape, cat, i, partM.elements, m.instanceMatrix.array, i);','record']
  ]) s=swap(s,needle,"if(window.probe) probe.begin(); "+needle+" if(window.probe) probe.end('"+key+"');");
  s=swap(s,'outM.multiplyMatrices(group,','if(window.probe) probe.begin(); outM.multiplyMatrices(group,');
  s=swap(s,'counts[cat] = i + 1;', "counts[cat] = i + 1; if(window.probe) probe.end('matrix');");
  s=swap(s,"if (wrote) { renderedAnimals++;","if (wrote) { renderedAnimals++; if(window.probe && renderedAnimals===1) probe.plant();");
  s=swap(s,'renderer.render(scene, cam);', 'if(window.probe) probe.renderStart(); renderer.render(scene, cam); if(window.probe) probe.renderEnd();');
  return s;
}
function snapshot(loader){
  // Share only snapshot inputs. No second RAF, pointer handling or production UI.
  const a=loader.indexOf('  function snapshot()'), b=loader.indexOf('  function size()');
  assert.ok(a>0 && b>a);
  return "(()=>{const M=Vis3DMath, tier=()=> 'high', curView=()=> 'close', noteWorld=()=>{};\n"+
    loader.slice(a,b)+"window.readSnapshot=snapshot;})();";
}
module.exports={surface,snapshot};
