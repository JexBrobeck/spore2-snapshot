// Run from the W6-derived F9 branch root. Diagnostic variants exist only in child memory.
'use strict';
const fs = require('node:fs');
const {spawnSync} = require('node:child_process');
const assert = require('node:assert/strict');
const original = fs.readFileSync('tests/t_vis3d_pool.js','utf8');
const split = original.replace('let checksum=0;', 'let checksum=0,whole=0;')
  .replace('checksum+=a.total;', 'checksum+=a.total; if(checksum>=100000000){whole++;checksum-=100000000;}')
  .replace('return checksum;', 'return whole*100000000+checksum;');
assert.ok(split.includes('return whole*100000000+checksum;'));
const planted = split.replace('let checksum=0,whole=0;', 'let checksum=0,whole=0; const keep=[];')
  .replace('checksum+=a.total;', 'keep.push({total:a.total});checksum+=a.total;')
  .replace('return whole*', 'global.keep=keep;return whole*');
assert.ok(planted.includes('global.keep=keep'));
console.log(process.platform,process.version,process.versions.v8);
for(const [name,source] of Object.entries({original,split,planted})) {
  // Use identical compilation and measurement in each child. The original thresholds,
  // full fixtures, two windows, allocator and arithmetic result are preserved.
  const separated = source.replace('console.log({growth,repeatGrowth,checksum});',
    'console.error({growth,repeatGrowth,checksum});');
  const code = `process.argv.push('--probe');new Function('require',${JSON.stringify(separated)})(require('module').createRequire(require('path').resolve('tests/t_vis3d_pool.js')))`;
  const r = spawnSync(process.execPath,['--expose-gc','--trace-gc','-e',code],{encoding:'utf8'});
  if (r.error) throw r.error;
  const log = r.stdout;
  const summary = r.stderr.match(/\{ growth: (-?\d+), repeatGrowth: (-?\d+), checksum: (\d+) \}/);
  assert.ok(summary,log+r.stderr);
  assert.equal(Number(summary[3]),55450000000);
  assert.ok(log.includes('testing;'));
  const events = log.split('testing;').pop().match(/Scavenge|Mark-Compact|Minor Mark-Sweep/g) || [];
  console.log(name,summary[0], 'collections',events.length,'child exit',r.status);
  if(name==='planted') assert.ok(events.length>0 && r.status===1,'missed planted allocation');
  if(name==='split' && (events.length || r.status!==0)) process.exitCode=1;
}
