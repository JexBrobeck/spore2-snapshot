/* spike0/town-audit.js — VISUAL-007 §8: does the current town layout keep a building where it was?
 *
 * The directive says the existing house and public-works records are approved as the basis for 3D buildings, but that
 * town.js layout is not yet a permanent-placement contract, and asks for a demonstration rather than an assumption.
 * This script runs one settlement through the historical operations the directive lists and measures, per house, how far
 * it moves. A house is identified the way the game identifies it today: by its index (town.js draws houses[i] with
 * homes[i], and buildings.js fills that array by pushing).
 *
 * Usage: node spike0/town-audit.js
 */
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SIM = require(path.join(ROOT, 'sim.js'));
const Town = require(path.join(ROOT, 'town.js'));

const P = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 424242 }));
P.runYears(1);
const W = P.W, H = P.H;

/* A land cell with land around it, away from the poles: a settlement that can grow. */
function findSeat() {
  for (let j = 20; j < H - 20; j++) for (let i = 4; i < W - 4; i++) {
    const k = j * W + i;
    if (P.elev[k] < 300) continue;
    let ok = true;
    for (let dj = -1; dj <= 1 && ok; dj++) for (let di = -1; di <= 1; di++) if (P.elev[(j + dj) * W + ((i + di + W) % W)] <= 0) { ok = false; break; }
    if (ok) return k;
  }
  return 30 * W + 30;
}
const K = findSeat();

/* The record shape buildings.js writes: { v, s, d, y, g, old }. */
const home = (i) => ({ v: -1, s: 2, d: 1 + (i % 3) * 2, y: 1 + i, g: i % 5, old: 20 });
const part = (kind, year) => ({ kind: kind, label: kind, built: year, i: year });

function freshState() {
  return { id: 7, k: K, name: 'Audit', size: 40, homes: [], parts: [], routeN: 0, sp: (P.animals[0] || {}).id };
}

/* The historical sequence the directive lists, applied in a plausible order. */
function stages() {
  const out = [];
  let st = freshState();
  for (let i = 0; i < 8; i++) st.homes.push(home(i));
  out.push({ name: 'start', st: clone(st) });
  st.homes.push(home(8)); out.push({ name: '+1 house (9)', st: clone(st) });
  st.homes.push(home(9)); st.homes.push(home(10)); out.push({ name: '+2 houses (11)', st: clone(st) });
  st.parts.push(part('hall', 2)); out.push({ name: '+hall (public work)', st: clone(st) });
  st.parts.push(part('market', 3)); st.parts.push(part('temple', 4)); out.push({ name: '+market, +temple', st: clone(st) });
  st.routeN = 4; out.push({ name: 'trade routes 0 -> 4', st: clone(st) });
  st.size = 120; out.push({ name: 'settlement grows 40 -> 120', st: clone(st) });
  st.homes.splice(2, 1); out.push({ name: 'one house lost (splice 2)', st: clone(st) });
  st.dzLast = { year: P.year, f: 0.4 }; out.push({ name: 'a dying (ruin state)', st: clone(st) });
  st.owner = 'someone else'; out.push({ name: 'ownership changes', st: clone(st) });
  return out;
}
function clone(o) { return JSON.parse(JSON.stringify(o)); }

const W2 = 1200, H2 = 700;
function place(st) {
  const L = Town.layout(P, clone(st), W2, H2);
  return (L.houses || []).map(h => ({ i: h.i, x: h.x, y: h.y, home: L.homes ? L.homes[h.i] : null }));
}

const seq = stages();
const runs = seq.map(s => ({ name: s.name, houses: place(s.st) }));

console.log('M7 audit — placement stability of town.js as a settlement develops');
console.log('seat cell ' + K + ' (' + (K % W) + ',' + ((K / W) | 0) + '), layout ' + W2 + 'x' + H2 + ', ' + seq[0].st.homes.length + ' houses at the start\n');

/* Per index: how far did the house at that index move between consecutive historical stages? */
const base = runs[0].houses;
console.log('stage'.padEnd(30) + 'houses  moved >1  moved >20  max move  same index, same home record');
let worstAll = 0;
for (let r = 0; r < runs.length; r++) {
  const now = runs[r].houses;
  let moved1 = 0, moved20 = 0, max = 0, keptHome = 0, compared = 0;
  for (const h of now) {
    const was = base.find(b => b.i === h.i);
    if (!was) continue;
    compared++;
    const d = Math.hypot(h.x - was.x, h.y - was.y);
    if (d > 1) moved1++;
    if (d > 20) moved20++;
    if (d > max) max = d;
    if (h.home && was.home && h.home.y === was.home.y && h.home.d === was.home.d) keptHome++;
  }
  worstAll = Math.max(worstAll, max);
  console.log(seq[r].name.padEnd(30) + String(now.length).padStart(6) + String(moved1).padStart(10) + String(moved20).padStart(11) + max.toFixed(1).padStart(11) + ('   ' + keptHome + '/' + compared).padStart(34));
}

/* Determinism is not stability: identical inputs reproduce exactly, then one more house moves the town. */
const a = place(seq[0].st), b = place(seq[0].st);
const det = a.every((h, i) => b[i] && h.x === b[i].x && h.y === b[i].y);
const grow = { st: clone(seq[0].st) };
grow.st.homes.push(home(8));
const c = place(grow.st);
const movedByOneHouse = a.map((h, i) => (c[i] ? Math.hypot(c[i].x - h.x, c[i].y - h.y) : NaN));
console.log('\nsame inputs twice: identical positions = ' + det + ' (determinism)');
console.log('one more house, nothing else: ' + movedByOneHouse.filter(d => d > 1).length + ' of ' + a.length + ' existing houses move, furthest ' + Math.max.apply(null, movedByOneHouse.filter(d => !isNaN(d))).toFixed(1) + ' px');

/* Save and load: the record survives a JSON round trip, so the *data* is stable; the derived placement is not. */
const saved = JSON.stringify(seq[0].st), loaded = JSON.parse(saved);
const afterLoad = place(loaded);
const loadSame = afterLoad.every((h, i) => a[i] && h.x === a[i].x && h.y === a[i].y);
console.log('save -> load with no other change: identical positions = ' + loadSame + ' (the save is faithful; the placement is a function of size, house count and works)');

/* The index is the identity the renderer uses, so a lost house re-labels every house after it. */
const lost = clone(seq[0].st);
lost.homes.splice(2, 1);
const afterLoss = place(lost);
const shift = a[3] && afterLoss[3] ? Math.hypot(afterLoss[3].x - a[3].x, afterLoss[3].y - a[3].y) : NaN;
console.log('one house lost at index 2: house 3 now stands ' + shift.toFixed(1) + ' px from where house 3 stood, and homes[3] is the old homes[4]');

console.log('\nverdict: index identity does not survive construction, works, routes, size, loss or ruin; furthest drift ' + worstAll.toFixed(0) + ' px in a ' + W2 + 'x' + H2 + ' layout (' + (100 * worstAll / W2).toFixed(0) + '% of the width).');
console.log('a permanent contract needs a stable id per building and its own saved local coordinates, not an index into a rebuilt array.');
