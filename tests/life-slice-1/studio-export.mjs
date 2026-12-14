// Generate exactly the same packed mesh data used by the browser study.
// This is a one-way studio export. Blender never writes simulation inputs.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import G from '../../life-growth.js';
import {growthSource,grownBody} from '../../life/programs.mjs';
import {genealogy} from '../../life/origins.mjs';
import {sculpt} from '../../life/skin.mjs';

const output=process.argv[2];
if(!output)throw Error('Usage: node tests/life-slice-1/studio-export.mjs OUTPUT_DIR');
mkdirSync(output,{recursive:true});
for(const variant of [0,1,2]){
  const graph=grownBody(G,32,variant);
  const {key,...data}=sculpt(graph);
  const hash=createHash('sha256');
  for(const name of ['position','normal','color','site','finish','index']){
    hash.update(data[name]);
    data[name]=Array.from(data[name]);
  }
  const record={variant,sha256:hash.digest('hex'),graph,origins:genealogy(graph),
    program:growthSource(variant),tissues:G.tissues,...data};
  writeFileSync(join(output,'growth-'+variant+'.json'),JSON.stringify(record),{flag:'wx'});
  console.log(variant,graph.zones.length,data.triangles,data.bytes,record.sha256);
}
