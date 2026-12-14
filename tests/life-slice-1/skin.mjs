import assert from 'node:assert/strict';
import G from '../../life-growth.js';
import {growthSource,grownBody} from '../../life/programs.mjs';
import {sculpt} from '../../life/skin.mjs';
function topo(data){
 const {index,normal:normals,position:p}=data;
 const edges=new Map();
 let flip=0,zero=0,nonmanifold=0,norm=0;
 for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2],x=a*3,y=b*3,z=c*3;
   const ux=p[y]-p[x],uy=p[y+1]-p[x+1],uz=p[y+2]-p[x+2],vx=p[z]-p[x],vy=p[z+1]-p[x+1],vz=p[z+2]-p[x+2];
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
   if(nx*nx+ny*ny+nz*nz<1e-22)zero++;
   const n=normals;
   const dot=nx*(n[x]+n[y]+n[z])+ny*(n[x+1]+n[y+1]+n[z+1])+nz*(n[x+2]+n[y+2]+n[z+2]);
   if(dot<=0)flip++;
   if(Math.abs(1-n[x]**2-n[x+1]**2-n[x+2]**2)>.01)norm++;
   for(let j=0;j<3;j++){
     const u=index[i+j],v=index[i+(j+1)%3];
     const key=Math.min(u,v)*65536+Math.max(u,v);
     edges.set(key,(edges.get(key)||0)+(u<v?1:65536));
   }
 }
 for(const value of edges.values())if(value!==65537)nonmanifold++;
 return {flip,zero,nonmanifold,norm};
}

for(const tier of ['focus','near','far']){
  const stats={tier,frames:0,triangles:0,largest:0,bytes:0,cells:0,repairs:0,tufts:0};
  for(let variant=0;variant<3;variant++)for(let age=0;age<=32;age++)for(const cut of [false,true]){
    const b=grownBody(G,age,variant);
    if(cut)for(const z of b.zones)G.release(b,z,2,z.tissue[2]);
    const before=structuredClone(b);
    const mesh=sculpt(b,tier);
    assert.deepEqual(before,b);
    const {position,normal,color,site,finish,index}=mesh;
    assert.equal(mesh.bytes,[position,normal,color,site,finish,index].reduce((s,a)=>s+a.byteLength,0));
    assert.equal(index.length,mesh.triangles*3);
    for(const a of [position,normal,color]){
      assert.equal(a.length,site.length*3);
      assert(a.every(Number.isFinite));
    }
    assert(index.every(i=>i<site.length));
    assert.equal(new Set(index).size,site.length);
    assert.equal(new Set(site).size,b.zones.length);
    assert.equal(site.length,finish.length);
    for(let j=0;j<site.length;j++){
      const z=b.zones[site[j]];
      assert(z && z.tissue.some(Boolean));
      if(finish[j]===2)assert(z.tissue[7]);
      if(finish[j]===3){
        assert(!cut&&tier==='focus'&&z.tissue[2]);
        stats.tufts++;
      }
    }
    assert.deepEqual(topo(mesh),{flip:0,zero:0,nonmanifold:0,norm:0},JSON.stringify({tier,variant,age,cut}));
    stats.frames++;stats.triangles+=mesh.triangles;stats.repairs+=mesh.repairs;
    stats.largest=Math.max(stats.largest,mesh.triangles);
    stats.bytes=Math.max(stats.bytes,mesh.bytes);
    stats.cells=Math.max(stats.cells,mesh.gridCells);
  }
  if(tier==='focus')assert(stats.tufts>0);
  console.log(JSON.stringify(stats));
}

const body=grownBody(G);
const mesh=sculpt(body);
assert.deepEqual(mesh,sculpt(structuredClone(body)));
assert.throws(()=>sculpt(body,'focus',{bytes:mesh.bytes-1}),/byte budget/);
assert.throws(()=>sculpt(body,'focus',{triangles:mesh.triangles-1}),/triangle budget/);
assert.throws(()=>sculpt(body,'far',{triangles:2051}),/invalid skin budget/);
assert.throws(()=>sculpt(body,'toString'),/unknown skin tier/);
assert.throws(()=>sculpt({zones:[]}),/empty shape/);
assert.throws(()=>sculpt({zones:[body.zones[0],body.zones[0]]}),/invalid growth site/);
assert.throws(()=>sculpt({zones:Array(1)}),/invalid growth site/);
const huge=structuredClone(body);
huge.zones[1].pos[0]=100000;
assert.throws(()=>sculpt(huge),/grid budget/);
const gaps=structuredClone(body);
gaps.zones[1].tissue.fill(0);
assert.throws(()=>sculpt(gaps),/disconnected/);
const genome=growthSource(),other=structuredClone(genome.rules[5]);
genome.rules[2].effect[3][2]++;
assert.deepEqual(genome.rules[5],other);
assert.deepEqual(mesh,sculpt(body));
console.log('PASS all tiers through growth and fibre removal, topology, provenance, isolation and rejection controls');
