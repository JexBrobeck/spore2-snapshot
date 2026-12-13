// One original browser export on stdin. No network, filenames, raw rows or identifiers in output.
const questions = ['direction','movement','feature'];
const allowed = [['Left','Right'],['Walk','Swim','Fly'],['Beak','Dorsal fin','Horns']];
function requireValid(ok) {
  if (!ok) throw Error('Invalid field study export');
}
function score(text) {
  requireValid(text.length < 65536);
  const rows = JSON.parse(text);
  requireValid(Array.isArray(rows) && rows.length === 36 && JSON.stringify(rows) === text.trim());
  const cells = new Map();
  for (const row of rows) {
    requireValid(row && Object.keys(row).sort().join() === 'expected,flip,i,score,side,size,values');
    const {i,side,size,flip,values,expected,score} = row;
    requireValid([0,1,2,3].includes(i) && [0,1,2].includes(side) &&
      [24,48,96].includes(size) && typeof flip === 'boolean');
    requireValid([values,expected,score].every(a=>Array.isArray(a) && a.length===3));
    const left = flip ? side !== 1 : side === 1;
    const key = [left?'Left':'Right',i%2?'Swim':'Walk',i%2?'Dorsal fin':'Beak'];
    const marks = values.map((v,j)=>{
      requireValid(allowed[j].includes(v) || v === 'Unsure');
      const mark = v === 'Unsure' ? 'unsure' : v === key[j] ? 'correct' : 'wrong';
      requireValid(expected[j] === key[j] && score[j] === mark);
      return mark;
    });
    const id = [i,side,size].join('/');
    requireValid(!cells.has(id));
    cells.set(id,marks);
  }
  const totals = {}, transitions = {}, pairs = [];
  for (const question of questions) {
    totals[question] = {baseline:{correct:0,wrong:0,unsure:0},candidate:{correct:0,wrong:0,unsure:0}};
    transitions[question] = {};
  }
  for (const i of [0,1]) for (const side of [0,1,2]) for (const size of [24,48,96]) {
    const baseline = cells.get([i,side,size].join('/'));
    const candidate = cells.get([i+2,side,size].join('/'));
    pairs.push({model:i?'swimmer':'walker',view:['sideA','sideB','above'][side],size,baseline,candidate});
    questions.forEach((q,j)=>{
      totals[q].baseline[baseline[j]]++;
      totals[q].candidate[candidate[j]]++;
      const change = baseline[j]+' -> '+candidate[j];
      transitions[q][change] = (transitions[q][change] || 0)+1;
    });
  }
  return {questions,totals,transitions,pairs};
}
module.exports = score;
if (require.main === module) {
  try {
    console.log(JSON.stringify(score(require('node:fs').readFileSync(0,'utf8')),null,2));
  } catch {
    console.error('Rejected. Use one original unmodified 36-trial export. No results produced.');
    process.exitCode = 1;
  }
}
