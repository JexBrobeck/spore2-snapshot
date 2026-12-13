const assert = require('node:assert/strict'), score = require('./score.cjs');
const rows=[];
for(let i=0;i<4;i++) for(let side=0;side<3;side++) for(const size of [24,48,96]) {
  const flip=size===48;
  const expected=[(side===1)!==flip?'Left':'Right',i%2?'Swim':'Walk',i%2?'Dorsal fin':'Beak'];
  const values=i<2?[expected[0],'Fly','Unsure']:expected.slice();
  rows.push({i,side,size,flip,values,expected,score:i<2?['correct','wrong','unsure']:Array(3).fill('correct')});
}
const run=a=>score(JSON.stringify(a));
const result=run(rows);
assert.equal(result.pairs.length,18);
assert.equal(result.transitions.direction['correct -> correct'],18);
assert.equal(result.transitions.movement['wrong -> correct'],18);
assert.equal(result.transitions.feature['unsure -> correct'],18);
assert.deepEqual(result,run([...rows].reverse()));
console.log('PASS coverage, direction, movement, uncertainty and order');
for(const [name,edit] of Object.entries({
  missing:a=>a.pop(),duplicate:a=>a[1]=a[0],metadata:a=>a[0].name='synthetic',
  freeText:a=>a[0].values[0]='synthetic',key:a=>a[0].expected[0]='Left',
  mark:a=>a[0].score[1]='correct',reflection:a=>a[0].flip=1,size:a=>a[0].size=42
})){
  const a=structuredClone(rows);edit(a);
  assert.throws(()=>run(a),/Invalid field study export/);
  console.log('PASS rejection',name);
}
