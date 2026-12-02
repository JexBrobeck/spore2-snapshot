/* Proposed independent regression probes, AOD-002 biology, frozen d14fe95.
 * Run: node /path/to/aod002-biology-probes.mjs /path/to/spore2-snapshot
 * No writes. Some APIs may require adaptation after a contract revision.
 * These are expected-to-fail regression requirements, not historical test results. */
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]||process.cwd());
const load=n=>import(pathToFileURL(path.join(root,'spike2/procedural',n+'.js')).href);
const [F,A,N,G]=await Promise.all(['flora','fauna','animation','fungi'].map(load));
let pass=0, fail=0;
function check(id,fn){try{fn();console.log('PASS',id);pass++;}catch(e){console.log('FAIL',id,e.message);fail++;}}
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)};
const vec=(buf,i)=>Array.from(buf.slice(i*3,i*3+3));
const face=(g,t)=>{const ids=Array.from(g.indices.slice(t*3,t*3+3));const [a,b,c]=ids.map(i=>vec(g.positions,i));return {ids,n:norm(cross(sub(b,a),sub(c,a))),centre:a.map((x,i)=>(x+b[i]+c[i])/3)}};
const spec=F.treeSpec(4211,{light:0.95,moisture:0.95,wind:0.2});
const tree=F.treeGeometry(spec);
check('FL-01 trunk triangle orientation agrees with vertex normal',()=>{const f=face(tree,0);assert.ok(dot(f.n,vec(tree.normals,f.ids[0]))>0,'inward winding');});
check('FL-02 crossed leaf cards are not coplanar',()=>{assert.ok(spec.leaves.length);const t=spec.stats.woodTriangles;const a=face(tree,t),b=face(tree,t+2);assert.ok(Math.abs(dot(a.n,b.n))<0.95,'leaf cards share one plane');});
check('FL-03 a supported small tree cap is hard',()=>{const s=F.treeSpec(4211,{budget:64,light:0.95,moisture:0.95,wind:0.2});assert.ok(F.treeGeometry(s).triangles<=64,`actual ${F.treeGeometry(s).triangles}`);});
check('FL-03b custom sides cannot overrun the supported cap',()=>{const s=F.treeSpec(4211,{budget:64,trunkSides:12,light:0.95,moisture:0.95});assert.ok(F.treeGeometry(s).triangles<=64,`actual ${F.treeGeometry(s).triangles}`);});
for(const kind of ['fern','grass'])check('FL-04 '+kind+' requested budget is respected or explicitly rejected',()=>{let s;try{s=F.plantSpec('audit',{kind,budget:16,moisture:0.95});}catch(e){assert.match(e.message,/budget|cap/i);return;}assert.ok(F.plantGeometry(s).triangles<=16,`actual ${F.plantGeometry(s).triangles}`);});
check('FA-01 limb lengths match emitted skeleton',()=>{const an=A.anatomy('audit','quadruped',{jitter:0});for(const l of an.limbs)for(let i=0;i<2;i++){const b=A.boneOf(an,l.bones[i]);assert.ok(Math.abs(Math.hypot(...sub(b.tail,b.head))-l.lengths[i])<1e-5,`${b.name}: recorded ${l.lengths[i]}, actual ${Math.hypot(...sub(b.tail,b.head))}`);}});
check('FA-02 torso girth follows declared girth exponent',()=>{const a=A.anatomy('audit','quadruped',{mass:60,jitter:0});const b=A.anatomy('audit','quadruped',{mass:600,jitter:0});const ratio=A.boneOf(b,'pelvis').r0/A.boneOf(a,'pelvis').r0;assert.ok(Math.abs(ratio/Math.pow(10,a.allometry.girthExponent)-1)<0.01,`observed ratio ${ratio}`);});
check('AN-01 collinear IK pole produces valid reachable knee',()=>{const s=N.ikTwoBone([0,0,0],[1,0,0],1,1,[1,0,0]);assert.equal(s.reachable,true);assert.ok(Math.abs(Math.hypot(...s.knee)-1)<1e-7,`knee length ${Math.hypot(...s.knee)}`);assert.ok(s.error<1e-7,`residual ${s.error}`);});
check('AN-02 gait stance and footfall lift agree',()=>{const a=N.gait('walk',0.25);const b=N.footfall('walk',0.25);for(const leg of b.legs){assert.equal(a.legs[leg.id].stance,leg.stance);assert.ok(Math.abs(a.legs[leg.id].lift-leg.lift)<1e-5,`${leg.id}: ${a.legs[leg.id].lift} != ${leg.lift}`);}});
check('FU-01 cap stem faces outward',()=>{const g=G.build({kind:'cap',seed:'audit'},1);const f=face(g,0);const radial=norm([f.centre[0],0,f.centre[2]]);assert.ok(dot(f.n,radial)>0,'inward stem winding');});
check('FU-02 mature descriptor agrees with built mature geometry descriptor',()=>{const s={kind:'cap',seed:'audit',habitat:{humidity:0.7,substrate:0.5,light:0.5}};const d=G.describe(s),b=G.build(s,1).descriptor;for(const k of ['capRadius','stemHeight','stemRadius'])assert.equal(d[k],b[k],`${k} mismatch`);});
check('FU-03 unsupported morphologies rejected explicitly',()=>{assert.throws(()=>G.build({kind:'__unsupported__',seed:'audit'},1),/kind|morphology/i);});
console.log(`${pass} passed, ${fail} failed (independent proposed requirements)`);process.exitCode=fail?1:0;
