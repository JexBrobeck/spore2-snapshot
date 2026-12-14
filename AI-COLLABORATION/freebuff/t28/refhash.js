// T28-HASH-F2: the reference-world hash, and the first field that moved.
//
// The three exact-world assertions (t_herds, t_knowhow, t_towns) hash the mature fixture after ten years with every
// leap switch off, minus the ledger, the stage clock and the cutoff. T28's reconcileSize changes world state whenever a
// calamity or a relocation moves a town's population after its household lines were weighted, so the hash can move.
// This script dumps that world (hash and snapshot) from any checkout, and compares two dumps field by field so the
// first differing field is named instead of guessed.
//
//   node AI-COLLABORATION/freebuff/t28/refhash.js dump <out.json>
//   node AI-COLLABORATION/freebuff/t28/refhash.js compare <before.json> <after.json>
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const T = require(path.join(ROOT, 'tests/lib.js'));
const { S, Saves, openFixture } = T;
const So = require(path.join(ROOT, 'society.js'));
const OFF = [['herds', () => S.OFF.herds, v => { S.OFF.herds = v; }],
  ['hunt', () => So.OFF.hunt, v => { So.OFF.hunt = v; }],
  ['need', () => S.Planet.OFF_NEED, v => { S.Planet.OFF_NEED = v; }],
  ['split', () => S.Planet.OFF_SPLIT, v => { S.Planet.OFF_SPLIT = v; }],
  ['towns', () => S.Planet.OFF_TOWNS, v => { S.Planet.OFF_TOWNS = v; }],
  ['spread', () => S.Planet.OFF_SPREAD, v => { S.Planet.OFF_SPREAD = v; }],
  ['diplomacy', () => require(path.join(ROOT, 'diplomacy.js')).OFF.all, v => { require(path.join(ROOT, 'diplomacy.js')).OFF.all = v; }],
  ['tellings', () => require(path.join(ROOT, 'tellings.js')).OFF.all, v => { require(path.join(ROOT, 'tellings.js')).OFF.all = v; }],
  ['tongue', () => S.Planet.OFF_TONGUE, v => { S.Planet.OFF_TONGUE = v; }],
  ['names', () => S.Planet.OFF_NAMES, v => { S.Planet.OFF_NAMES = v; }],
  ['shape', () => require(path.join(ROOT, 'works.js')).OFF.shape, v => { require(path.join(ROOT, 'works.js')).OFF.shape = v; }]];
const strip = p => { const s = p.snapshot(); delete s.ledger; delete s.stageMs; delete s.cutoff; return s; };

function world() {
  const p = openFixture(process.env.REF_FIXTURE || 'mature.s2w.txt').cur; p.sliced = false;
  const leapsOff = process.env.REF_LEAPS !== 'on';
  if (leapsOff) for (const [, , set] of OFF) set(true);
  try { p.runYears(Number(process.env.REF_YEARS || 10)); } finally { if (leapsOff) for (const [, , set] of OFF) set(false); }
  const s = strip(p);
  return { hash: Saves.hash({ x: s }), snapshot: s };
}

/* the first path at which two values differ, in key order, with both values */
function firstDiff(a, b, at) {
  if (a === b) return null;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const num = k => /^\d+$/.test(k);
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])]
      .sort((x, y) => (num(x) && num(y) ? +x - +y : x.localeCompare(y)));
    for (const k of keys) { const d = firstDiff(a[k], b[k], at + '.' + k); if (d) return d; }
    return null;
  }
  return { path: at.replace(/^\./, ''), before: a, after: b };
}

const mode = process.argv[2];
if (mode === 'dump') {
  const out = path.resolve(process.argv[3]);
  const w = world();
  const recipe = { fixture: process.env.REF_FIXTURE || 'mature.s2w.txt', leaps: process.env.REF_LEAPS === 'on' ? 'on' : 'off', years: Number(process.env.REF_YEARS || 10) };
  fs.writeFileSync(out, JSON.stringify({ node: process.version, platform: process.platform, recipe, hash: w.hash, snapshot: w.snapshot }));
  console.log(JSON.stringify({ recipe, hash: w.hash, out, keys: Object.keys(w.snapshot).length }));
} else if (mode === 'compare') {
  const A = JSON.parse(fs.readFileSync(path.resolve(process.argv[3]), 'utf8'));
  const B = JSON.parse(fs.readFileSync(path.resolve(process.argv[4]), 'utf8'));
  const d = firstDiff(A.snapshot, B.snapshot, '');
  console.log(JSON.stringify({ recipe: A.recipe, before: { node: A.node, platform: A.platform, hash: A.hash }, after: { node: B.node, platform: B.platform, hash: B.hash }, moved: A.hash !== B.hash, firstDiff: d }, null, 1));
} else {
  console.log('usage: refhash.js dump <out.json> | compare <before.json> <after.json>');
  process.exit(2);
}
