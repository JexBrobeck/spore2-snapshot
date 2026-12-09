/* COGNITION-001 R1a — lesion deltas, improvements as well as impairments.
 *
 * Reads the R1a experiment results (B1 now uses the corrected injury boundary) and the R1 results
 * for comparison. A lesion that raises a score is recorded as an improvement, not hidden.
 *
 * Diagnostic only: the seeds are the R1 held-out set, no hyperparameter is selected with them, and
 * nothing here is a new comparative claim. Run: node research/cognition-001/lib/lesion-report.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'results');
const r1a = JSON.parse(fs.readFileSync(path.join(dir, 'experiment-results-r1a.json'), 'utf8'));
let r1 = null;
try { r1 = JSON.parse(fs.readFileSync(path.join(dir, 'experiment-results.json'), 'utf8')); } catch (e) { r1 = null; }

const rows = [];
for (const cell of r1a.cells) {
  const intact = r1a.lesions.find(l => l.net === cell.net && l.task === cell.task && l.lesion === 'intact');
  for (const l of r1a.lesions.filter(x => x.net === cell.net && x.task === cell.task && x.lesion !== 'intact')) {
    const delta = l.mean - intact.mean;
    const old = r1 ? r1.lesions.find(x => x.net === cell.net && x.task === cell.task && x.lesion === l.lesion) : null;
    rows.push({
      net: cell.net, task: cell.task, lesion: l.lesion,
      intact: +intact.mean.toFixed(3), lesioned: +l.mean.toFixed(3), delta: +delta.toFixed(3),
      effect: delta > 0.0005 ? 'improvement' : delta < -0.0005 ? 'impairment' : 'none',
      r1Lesioned: old ? +old.mean.toFixed(3) : null,
      r1Delta: old ? +(old.mean - r1.lesions.find(x => x.net === cell.net && x.task === cell.task && x.lesion === 'intact').mean).toFixed(3) : null
    });
  }
}

const improvements = rows.filter(r => r.effect === 'improvement');
const impairments = rows.filter(r => r.effect === 'impairment');
const none = rows.filter(r => r.effect === 'none');
console.log('COGNITION-001 R1a lesion deltas — ' + new Date().toISOString());
console.log('held-out seeds ' + r1a.meta.heldSeeds.join(',') + '; diagnostic only, no tuning on these seeds\n');
for (const net of ['B0', 'B1']) {
  for (const task of ['food', 'danger', 'memory']) {
    const rs = rows.filter(r => r.net === net && r.task === task);
    console.log(net + ' ' + task + ': ' + rs.map(r => r.lesion + ' ' + (r.delta >= 0 ? '+' : '') + r.delta.toFixed(2)).join(' | '));
  }
}
console.log('\nimprovements: ' + improvements.length + ' of ' + rows.length);
for (const r of improvements) console.log('  + ' + r.net + ' ' + r.task + ' ' + r.lesion + ' ' + r.intact + ' -> ' + r.lesioned + ' (' + r.delta + ')');
console.log('impairments: ' + impairments.length + ', no measurable effect: ' + none.length);
if (r1) {
  const changed = rows.filter(r => r.r1Lesioned !== null && r.r1Lesioned !== r.lesioned);
  console.log('\nB1 lesion rows that changed with the corrected injury boundary: ' + changed.length + ' of ' + rows.filter(r => r.r1Lesioned !== null).length);
  for (const c of changed) console.log('  ' + c.net + ' ' + c.task + ' ' + c.lesion + ': R1 ' + c.r1Lesioned + ' -> R1a ' + c.lesioned);
}

fs.writeFileSync(path.join(dir, 'lesions-r1a.json'), JSON.stringify({ run: new Date().toISOString(), rows, counts: { total: rows.length, improvements: improvements.length, impairments: impairments.length, none: none.length } }, null, 2));
console.log('\nwrote results/lesions-r1a.json');
