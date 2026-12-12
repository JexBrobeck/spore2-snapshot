// From repo root: node AI-COLLABORATION/astra/tools/precision.js
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const u = new Uint32Array(1), f = new Float32Array(u.buffer);
function spacing(x) {
  assert(x > 0 && Number.isFinite(Math.fround(x)));
  f[0] = x;
  const lo = f[0];
  u[0]++;
  return f[0] - lo;
}
function camera(file, name) {
  const line = fs.readFileSync(file, 'utf8').split('\n').find(l => l.includes('const ' + name + ' = new THREE.PerspectiveCamera('));
  const [angle,,near,far] = line.split('(')[1].split(')')[0].split(',').map(Number);
  return {angle, near, far};
}
const surface = camera('vis3d-surface.js','cam');
const globe = camera('vis3d.js','globeCam');
const system = camera('vis3d.js','sysCam');
const k = 44 * 128 / (9 * 2 * Math.PI);
const wpp = d => 2 * Math.tan(surface.angle * Math.PI / 360) * d / 850;
const pixels = (x,d,scale,m) => spacing(x) * 0.5 * scale * m / wpp(d);
const dz = (z,n) => z*z/(n*2**24);
for (const [cam,ratio,depths] of [[globe,1200,[1.35,3.1,8]],[surface,2250,[7,30,180]],
  [system,4000,[4.5,15,60]],[{near:.01,far:400},40000,[.07,2,60]]]) {
  assert.equal(cam.far/cam.near,ratio);
  console.log(cam,ratio,depths.map(z=>dz(z,cam.near)));
}
console.log({k, wpp7:wpp(7), marginA:.032/dz(30,surface.near), marginB:.032/k/dz(30/k,.01)});
for (const x of [30,1.44,3.2,14.4,86,1038]) console.log(x,spacing(x)/2,pixels(x,7,x===30?1:k,1));
function first(target,d,m) {
  for(let r=1;r<=10000;r++) if(pixels(1.44*r,d,k,m)>=target) return r;
  throw Error('outside scan');
}
for(const [d,target,a,b] of [[7,.5,712,356],[7,1,1423,712],[10,.5,712,712],[20,.5,1423,1423],[30,.5,2845,1423]]) {
  const result = [first(target,d,1),first(target,d,Math.sqrt(3))];
  console.log({d,target,result});
  assert.deepEqual(result,[a,b]);
}
