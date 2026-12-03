// VISUAL-003 rev 4 (M2 acceptance, A1): what "the same world after a save and a load" actually means.
//
// The R3 evidence recorded `sameAfterLoad: false` beside `identityStable: true`, which reads like two answers to one
// question. They were answers to two different questions, and one of them was asked at the wrong moment:
//
//   before    hash of the world at year 14     (taken before 160 simulation steps)
//   after     hash of the world at year 17     (taken after those steps and a save/load)
//   sameAfterLoad = (before.hash === after.hash)   -> false, because the world had legitimately advanced three years.
//
// The comparison that answers "did the save lose anything" is the advanced state *immediately before* serialization
// against the restored state *immediately after*, with no step in between. This test does exactly that, and keeps three
// layers apart on purpose:
//
//   1. simulation state   what the save carries, and what must be identical across the round trip
//   2. geography identity the seeded world the player is standing on; must survive too, and is not a hash of state
//   3. presentation state what the renderer derives (clock, rotation, texture key); never saved, never compared
//
// It also reproduces the R3 mistake as a regression: a pre-advance hash must NOT equal the post-restore hash, so a future
// run cannot quietly "fix" the evidence by comparing two different vintages and calling them the same.
const path = require('path');
const T = require('./lib.js'), { check, num, done, S } = T;
const Saves = require(path.join(T.GAME, 'saves.js'));
const PRES = require(path.join(T.GAME, 'presentation.js'));

/* Layer 1: the whole simulation state, through the save code's own canonical hash. */
const simHash = p => Saves.hash({ x: p.snapshot() });

/* Layer 2: geography identity, independent of time: the seeded relief and the grid it is sampled on. The biome map is
 * NOT here — biomes are assigned from the running climate, so they are simulation state (layer 1) that legitimately
 * shifts as the world ages. A planet's terrain must not change because it was saved and reopened. */
function geography(p) {
  let h = 2166136261 >>> 0;
  const mix = v => { h ^= (Math.round((Number(v) || 0) * 1000) | 0); h = Math.imul(h, 16777619) >>> 0; };
  const a = p.elev; if (a) for (let i = 0; i < a.length; i += 11) mix(a[i]);
  mix(p.p.seed); mix(p.W); mix(p.H);
  return h >>> 0;
}
/* The biome map, separately: derived from climate, carried by the save, and compared across the load as state. */
function biomes(p) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < p.biome.length; i += 3) { h ^= p.biome[i]; h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

/* Layer 3: presentation, as the renderer sees it: a texture key that names the world, and the clock, which is not saved. */
const texKey = p => PRES.textureKey(p, 'high', 2);

const a = T.planet(12);
/* Bring the world to the vintage the R3 capture used, so the numbers beside this test are comparable. */
while (a.year < 14) T.steps(a, 60);
const hashBeforeAdvance = simHash(a), texBefore = texKey(a), geoBefore = geography(a), biomeHashBeforeAdvance = biomes(a);

/* 160 steps of real simulation: the world moves on, exactly as it did between the R3 capture points. */
T.steps(a, 160);
const advanced = a.snapshot();
const hashAdvanced = Saves.hash({ x: advanced });     // immediately before serialization
const geoAdvanced = geography(a);
const texAdvanced = texKey(a);
const yearAdvanced = a.year, stepAdvanced = a.step_;

/* The save path the game uses: snapshot -> tree -> JSON text -> tree -> planet. */
const bytes = JSON.stringify(Saves.toTree(advanced));
const restored = S.Planet.restore(Saves.fromTree(JSON.parse(bytes), []));
restored.sliced = true;
const hashRestored = Saves.hash({ x: restored.snapshot() }); // immediately after restoration, no step between
const geoRestored = geography(restored);

/* ---- 1. the authoritative comparison ---- */
check('Simulation state is identical immediately before serialization and immediately after restoration',
  hashRestored === hashAdvanced, hashAdvanced, hashRestored);
check('No simulation step separates the two measurements', restored.year === yearAdvanced && restored.step_ === stepAdvanced,
  yearAdvanced + ' / ' + stepAdvanced, restored.year + ' / ' + restored.step_);
check('The restored world is not empty', bytes.length > 1000 && restored.N === a.N, 'a full snapshot', bytes.length + ' bytes');

/* ---- 2. geography identity ---- */
check('Geography is unchanged by the round trip', geoRestored === geoAdvanced, geoAdvanced, geoRestored);
check('Geography is unchanged by 160 steps of simulation (it is the same world, older)', geoAdvanced === geoBefore,
  geoBefore, geoAdvanced);
check('The biome map is carried through the load exactly', biomes(restored) === biomes(a), biomes(a), biomes(restored));
check('The texture key names the same world after the round trip', texKey(restored) === texAdvanced, texAdvanced, texKey(restored));

/* ---- 3. presentation is derived, never saved ---- */
check('The save carries no presentation clock', !Object.prototype.hasOwnProperty.call(advanced, 'presentationSeconds') &&
  !Object.prototype.hasOwnProperty.call(advanced, 'PRES'), 'no presentation field', Object.keys(advanced).length + ' top-level fields');
check('The texture key changes with the year, not with a reload', texBefore !== texAdvanced && texAdvanced === texKey(restored),
  'different vintages, same key across the load', texBefore + ' -> ' + texAdvanced);
check('Presentation time is not part of the simulation hash', (() => {
  const before = simHash(a); PRES.reset(); PRES.advance(12.5); const after = simHash(a);
  return before === after;
})(), 'the same hash after 12.5 s of presentation time', 'unchanged');

/* ---- 4. the R3 discrepancy, reproduced so it cannot be mistaken for a defect or "fixed" by accident ---- */
check('A pre-advance hash does NOT equal the post-restore hash (the R3 comparison, and why it read false)',
  hashBeforeAdvance !== hashRestored, 'different', hashBeforeAdvance + ' vs ' + hashRestored);
check('That difference is explained entirely by the advance, not by the load',
  hashBeforeAdvance !== hashAdvanced && hashAdvanced === hashRestored,
  'pre-advance differs, post-advance matches', hashBeforeAdvance + ' | ' + hashAdvanced + ' | ' + hashRestored);
check('The R3 evidence field compared the wrong two moments', yearAdvanced > 14, 'years 14 vs 17 were compared', 'before year 14, after year ' + yearAdvanced);

/* ---- 5. the restored world has the same future ---- */
const b = S.Planet.restore(Saves.fromTree(JSON.parse(bytes), []));
b.sliced = true;
for (const q of [a, b]) T.steps(q, 40);
check('Forty further steps reach the same state from the original and the restored world',
  Saves.hash({ x: b.snapshot() }) === Saves.hash({ x: a.snapshot() }),
  'equal futures', Saves.hash({ x: a.snapshot() }) + ' / ' + Saves.hash({ x: b.snapshot() }));

num('yearBefore', 14);
num('yearAdvanced', yearAdvanced);
num('hashBeforeAdvance', hashBeforeAdvance);
num('hashAdvanced', hashAdvanced);
num('hashRestored', hashRestored);
num('geography', geoAdvanced);
num('sameVintage', hashAdvanced === hashRestored ? 1 : 0);
num('sameAsPreAdvance', hashBeforeAdvance === hashRestored ? 1 : 0);
num('biomeMapShiftedWithClimate', biomes(a) === biomes(restored) && biomes(a) !== biomeHashBeforeAdvance ? 1 : 0);
done();
