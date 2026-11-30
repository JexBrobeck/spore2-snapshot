/* Diagnostic (untracked, read-only on disk): what a plant/fungi extinction could honestly report.
 * 1. how often each kingdom's lineages die over 100 years on two fixtures, and by which call site;
 * 2. what is available at the moment of death (share, suit, habitat fraction);
 * 3. what one habitat pass over the map costs.
 *   node tests/cal/extinct_cause_probe.js
 */
const T = require('../lib.js'), { S, openFixture, Saves } = T;

function wrap(P, tally) {
  const orig = P.recordDeath.bind(P);
  P.recordDeath = function (sp, kind, group) {
    const suit = sp.suit, cover = sp.cover;
    let land = 0, fits = 0, suitsum = 0, occupied = 0;
    if (suit instanceof Float32Array) for (let k = 0; k < P.N; k++) {
      if (P.elev[k] <= 0) continue;
      const w = P.cosLat[(k / P.W) | 0];
      land += w;
      if (suit[k] >= 0.15) fits += w;
      suitsum += suit[k] * w;
      if (cover && cover[k] > 0) occupied++;
    }
    tally.push({ kind, name: sp.name, share: sp.share, low: sp.low, born: sp.born, year: P.year,
      suitMax: suit ? Math.max(0, ...Array.from(suit.slice(0, P.N)).filter(v => v > 0)) : null,
      fits: land ? fits / land : null, meanSuit: land ? suitsum / land : null, occupied, hadCover: !!cover });
    return orig(sp, kind, group);
  };
}

function run(fixture, years) {
  const P = openFixture(fixture).cur; P.sliced = false;
  const tally = []; wrap(P, tally);
  const t0 = Date.now(); P.runYears(years); const ms = Date.now() - t0;
  const by = {};
  for (const d of tally) by[d.kind] = (by[d.kind] || 0) + 1;
  return { fixture, years: P.year, ms, deaths: tally.length, by,
    samples: tally.filter(d => d.kind !== 'animal').slice(0, 6) };
}

function costOfPass() {
  const P = openFixture('ancient.s2w.txt').cur, sp = P.species[0];
  if (!sp || !sp.suit) return { note: 'no plant suit to measure' };
  const N = P.N, t0 = process.hrtime.bigint();
  for (let it = 0; it < 200; it++) {
    let land = 0, fits = 0;
    for (let k = 0; k < N; k++) { if (P.elev[k] <= 0) continue; const w = P.cosLat[(k / P.W) | 0]; land += w; if (sp.suit[k] >= 0.15) fits += w; }
    if (!land) throw new Error('no land');
  }
  return { map: P.W + 'x' + P.H, cells: N, perPassMs: Number(process.hrtime.bigint() - t0) / 1e6 / 200 };
}

console.log(JSON.stringify({ realm: run('realms.s2w.txt', 100), ancient: run('ancient.s2w.txt', 100), cost: costOfPass() }, null, 1));
