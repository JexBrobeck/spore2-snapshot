const fs = require('node:fs');
const assert = require('node:assert/strict');
const { analyze } = require('./verify');
const original = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const base = analyze(original);
assert.equal(base.failures.length,0);
const controls=[];
function control(name, mutate, compare){
  const input=structuredClone(original);
  mutate(input);
  const result=analyze(input);
  const detail=compare(result);
  controls.push({name, ...detail});
}
function identicalTerrainEdit(input, edit) {
  const {tile,direct}=input.tiles[0];
  edit(direct,tile);
  tile.geometry.position=direct.position.slice();
  tile.world.matrix=direct.world.slice();
}
control('projection-scale', input=>identicalTerrainEdit(input, d=>{
  for(let i=0;i<d.position.length;i+=3)d.position[i]*=1.05;
}), result=>({detected:result.projectionXZ.max>base.projectionXZ.max+0.1,observedMetres:result.projectionXZ.max}));
control('geometry-translation', input=>identicalTerrainEdit(input,d=>{d.world[12]+=1;}),
  result=>({detected:result.projectionXZ.max>base.projectionXZ.max+0.5,observedMetres:result.projectionXZ.max}));
control('vertex-elevation', input=>identicalTerrainEdit(input,d=>{d.position[4]+=0.5;}),
  result=>({detected:result.vertexElevation.max>base.vertexElevation.max+0.25,observedMetres:result.vertexElevation.max}));
control('shared-boundary-elevation', input=>{
  for(let i=0;i<input.tiles[0].direct.position.length;i+=3){
    const position=input.tiles[0].direct.position;
    position[i+1]+=5;
  }
  input.tiles[0].tile.geometry.position=input.tiles[0].direct.position.slice();
},result=>({detected:result.continuity.equal.vertical.max>base.continuity.equal.vertical.max+1,
  observedMetres:result.continuity.equal.vertical.max}));
control('ownership-mask', input=> {
  const withHole=input.tiles.find(row=>row.tile.holes.length);
  withHole.tile.holes=[];
}, result=>({detected:result.failures.some(row=>row.reason.startsWith('ownership quad mismatch')),
  mismatches:result.failures.filter(row=>row.reason.startsWith('ownership quad mismatch')).length}));
control('instance matrix export mismatch', input=>{
  const row=input.tiles.find(row=>row.tile.instances.length);
  row.tile.instances[0].matrix[12]+=1;
},result=>({detected:result.failures.some(row=>row.reason.startsWith('instance matrix mismatch')),
  mismatches:result.failures.filter(row=>row.reason.startsWith('instance matrix mismatch')).length}));
console.log(JSON.stringify(controls,null,2));
if(controls.some(c=>!c.detected))process.exitCode=1;
