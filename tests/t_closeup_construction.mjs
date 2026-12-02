import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildDescriptorParts,THREE} from '../vis3d-models.js';

test('cancelling a partial descriptor disposes its owned part geometries', ()=>{
  const part={shape:'box',pos:[0,0,0],rot:[0,0,0],scale:[1,1,1],color:[50,120,60]};
  const disposed=[];
  const original=THREE.BufferGeometry.prototype.dispose;
  THREE.BufferGeometry.prototype.dispose=function(){
    disposed.push(this.id);
    return Reflect.apply(original,this,[]);
  };
  const work=buildDescriptorParts({parts:[part,part,part]},0);
  try{
    assert.equal(work.next().done,false);
    assert.equal(work.next().done,false);
    const before=disposed.length;
    assert.equal(work.return().done,true);
    assert.equal(disposed.length,before+2);
    assert.equal(new Set(disposed).size,disposed.length);
    work.return();
    assert.equal(disposed.length,before+2);
  }finally{
    work.return();
    THREE.BufferGeometry.prototype.dispose=original;
  }
});
