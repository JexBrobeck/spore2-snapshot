'use strict';
// Diagnostic only (DIR-D135). Same fixture, switches and stepping as divergence_dump.js. Writes:
//  - town 9 wages/owed bits and key list after every row 1..12
//  - every exported Works.pay call (internal works.js pay() calls are not visible here) (caller stack top, town id, amount bits, prior wages/owed bits, household weight sum, result bits) for rows 1..12
//  - a lossless structural record of every town at rows 10, 11, 12: Saves.toTree plus explicit signed-zero, undefined-key and alias markers.
// Usage: node tests/cal/wages_trace.js <out.json>
const fs = require('fs'), path = require('path');
const {GAME,S,Saves,openFixture} = require('../lib.js');
const file = process.argv[2]; if (!file) throw Error('Usage: node tests/cal/wages_trace.js <out.json>');
const Works = require(path.join(GAME,'works.js'));
const sw = {herds:S.OFF, hunt:require(path.join(GAME,'society.js')).OFF, allDiplomacy:require(path.join(GAME,'diplomacy.js')).OFF, allTellings:require(path.join(GAME,'tellings.js')).OFF, shape:Works.OFF};
sw.herds.herds = sw.hunt.hunt = sw.allDiplomacy.all = sw.allTellings.all = sw.shape.shape = true;
for (const n of ['NEED','SPLIT','TOWNS','SPREAD','TONGUE','NAMES']) S.Planet['OFF_'+n] = true;
const bits = x => { if (typeof x !== 'number') return x === undefined ? 'absent' : String(x); const b = Buffer.alloc(8); b.writeDoubleBE(x); return b.toString('hex') + (Object.is(x,-0) ? ':-0' : ''); };
const p = openFixture('mature.s2w.txt').cur; p.sliced = false;
const start = p.step_; let row = 0; const calls = [];
const orig = Works.pay;
Works.pay = function (st, amt) {
  const hh = st.hh || [], kt = hh.reduce((t,h)=>t+(h.k||1),0);
  const rec = {row, town: st.id, caller: (new Error().stack.split('\n')[2]||'').trim().replace(/\(.*[\\/]/,'('), amt: bits(amt), amtDec: amt, wagesBefore: bits(st.wages), owedBefore: bits(st.owed), hhWeight: kt, hhCount: hh.length};
  const r = orig.apply(this, arguments);
  rec.wagesAfter = bits(st.wages); rec.owedAfter = bits(st.owed); calls.push(rec); return r;
};
function lossless(v) {
  const seen = new Map(); let id = 0;
  const walk = (x, at) => {
    if (typeof x === 'number') return {n: bits(x)};
    if (x === undefined) return {u: 1};
    if (x === null || typeof x !== 'object') return x;
    if (seen.has(x)) return {alias: seen.get(x)};
    seen.set(x, at);
    if (ArrayBuffer.isView(x)) return {typed: x.constructor.name, v: Array.from(x, bits)};
    if (Array.isArray(x)) return {a: x.map((y,i)=>walk(y, at+'['+i+']'))};
    const o = {}; for (const k of Object.keys(x)) o[k] = walk(x[k], at+'.'+k); return {o, keys: Object.keys(x)};
  };
  return walk(v, '$');
}
const out = {runtime: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch, rows: {}};
for (row = 1; row <= 12;) { if (p.step() === false) continue; if (p.step_ !== start + row) throw Error('Unexpected successful step index'); const t9 = p.settlements.find(t => t.id === 9); (out.t9 = out.t9 || []).push({row, wages: t9 && bits(t9.wages), owed: t9 && bits(t9.owed), hh: t9 && (t9.hh||[]).length, keys: t9 && Object.keys(t9)}); if (row >= 10) out.rows['row'+row] = lossless(p.settlements); row++; }
out.calls = calls;
fs.writeFileSync(file, JSON.stringify(out));
console.log('wrote', file, 'pay calls:', calls.length);
