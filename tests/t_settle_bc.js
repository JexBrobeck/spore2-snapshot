const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { GAME } = require('./lib.js');
const { Planet } = globalThis.PlanetSim;
const D = require(path.join(GAME, 'demog.js'));

const checkpoints = [0, 1, 5, 10, 30];
const definitions = [
  { extent: 'small', row: 6, columns: [20, 27] },
  { extent: 'large', row: 30, columns: [12, 19, 26, 33, 40, 47, 54, 61] },
];
const fixtures = ['forager', 'farmer'].flatMap(way => definitions.map(definition => ({
  ...definition, way, id: way + '-' + definition.extent,
})));
const lowNet = { foragerNet: 0.0005, farmerNet: 0.005 };
const highNet = { foragerNet: 0.005, farmerNet: 0.015 };
const OFAT = [
  ['default', {}],
  ['density-low', { foragerDensity: 0.01, farmerDensity: 1 }],
  ['density-high', { foragerDensity: 0.1, farmerDensity: 2 }],
  ['cover-squared', { squareCover: true }],
  ['net-low', lowNet], ['net-high', highNet],
  ['mortality-low', { mortality: 0.02 }], ['mortality-high', { mortality: 0.04 }],
  ['party-low', { party: 25 }], ['party-high', { party: 50 }],
];

function build(fixture) {
  const W = 120, H = 60, N = W * H;
  const p = Object.assign(Object.create(Planet.prototype), {
    W, H, N, year: 0, p: { geo: 1 }, _rs: new Uint32Array([19, 23, 29, 31]),
    settlements: [], animals: [], species: [], elev: new Float32Array(N),
    npp: new Float32Array(N), flow: new Float32Array(N),
  });
  // Use the same RNG seed and initialization for every arm.
  let seed = 0x4ad3b991;
  p.rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const people = {
    id: 1, name: 'Fixture lineage', land: true, wits: 1, social: 1, share: 0.2, cFood: 1,
    skills: { shelter: {}, language: {} }, cover: new Float32Array(N), log: [],
  };
  if (fixture.way === 'farmer') people.skills.farming = { q: 0.6 };
  for (const [index, col] of fixture.columns.entries()) {
    const k = fixture.row * W + col;
    p.elev[k] = 10;
    p.npp[k] = 1;
    people.cover[k] = 0.25 + index % 4 / 16;
  }
  p.animals.push(people);
  return { p, people };
}

function run(stage, group, arm, options, fixture) {
  const rates = { ...D.DEFAULTS, ...options };
  const { p, people } = build(fixture);
  D.initialize(p, people, fixture.way, rates);
  const byId = new Map([['1', people]]);
  const subyears = [];

  function record() {
    D.assertStocks(byId, p.settlements);
    const sumRes = p.settlements.reduce((sum, town) => sum + town.dem.res, 0);
    const guests = p.settlements.reduce((sum, town) => sum + D.size(town) - town.dem.res, 0);
    const row = {
      subyear: p.year, K: D.capacity(p, people, rates), P: people.dem.U + sumRes + guests,
      U: people.dem.U, sumRes, guests, towns: p.settlements.length,
      refusedFoundings: people.dem.refused || 0,
      blockedCrossings: Object.values(people.dem.blocked || {}).reduce((sum, n) => sum + n, 0),
      invariant: 'PASS',
    };
    assert(Number.isSafeInteger(row.P));
    subyears.push(row);
  }

  record();
  for (let year = 1; year <= 30; year++) {
    const before = subyears.at(-1);
    const stock = [before.U, ...p.settlements.map(town => town.dem.res)];
    const expected = D.flow(people.dem, stock, before.K, rates);
    p.year = year;
    p.dem = { job: year, sub: 0, span: 1 };
    for (const step of p._settlementDemography(true, rates)) { /* drain the production demographic stage */ }
    assert.equal(p.dem.sub, 1);
    record();
    const last = subyears.at(-1);
    assert.equal(last.P, before.P + expected.births - expected.deaths);
    last.births = expected.births;
    last.deaths = expected.deaths;
  }
  const final = subyears.at(-1);
  console.log(`PASS ${stage}/${group}/${arm}/${fixture.id}  P0=${subyears[0].P} P30=${final.P} U30=${final.U} towns30=${final.towns} refused=${final.refusedFoundings}`);
  return { stage, group, arm, fixture: fixture.id, rates, checkpoints: checkpoints.map(i => subyears[i]), subyears };
}

const matrix = [];
const add = (stage, group, arm, options, selection = fixtures) => {
  for (const fixture of selection) matrix.push({ stage, group, arm, options, fixture });
};
const cohorts = [1000, 3160, 10000];
for (const cohort of cohorts) add('B', 'initialization', 'N0-' + cohort, { cohort });
add('B', 'initialization', 'hypothetical initial census', { initialAtCapacity: true });
for (const [arm, options] of OFAT) add('C', 'one-factor', arm, options);
for (const cohort of cohorts) add('C', 'N0-x-K', 'N0-' + cohort, { cohort });
for (const [arm, options] of [['net-low', lowNet], ['net-high', highNet]]) add('C', 'K-x-net', arm, options);
add('C', 'N0-x-F', 'N0-1000-F-50', { cohort: 1000, party: 50 });
add('C', 'N0-x-F', 'N0-10000-F-25', { cohort: 10000, party: 25 });
add('C', 'mortality-fixed-net', 'mortality-2pct', { mortality: 0.02 });
add('C', 'mortality-fixed-net', 'mortality-4pct', { mortality: 0.04 });

function main() {
  assert.equal(matrix.length, 92);
  assert.equal(Planet.DEMOG, false);
  Planet.DEMOG = true;
  const rows = matrix.map(({ stage, group, arm, options, fixture }) => run(stage, group, arm, options, fixture));
  for (const way of ['forager', 'farmer']) {
    const picks = rows.filter(row => row.stage === 'C' && row.arm === 'default');
    assert(picks.find(row => row.fixture === way + '-small').subyears[0].K <
      picks.find(row => row.fixture === way + '-large').subyears[0].K);
  }
  const result = {
    protocol: 'DIR-D170',
    environment: { node: process.versions.node, v8: process.versions.v8, platform: process.platform, arch: process.arch },
    fixtureDefinitions: fixtures, checkpointSubyears: checkpoints,
    semantics: {
      run: 'synthetic core-model demographic stage; static ecology, no civil or calamity phases',
      seed: 'LCG 0x4ad3b991, identical at the start of each arm',
      diagnostic: 'hypothetical initial census U = nearest integer K; raw K accompanies all rows',
      counting: 'refusedFoundings and blockedCrossings are cumulative',
    },
    rows,
  };
  const output = process.env.SETTLE_RESULTS || path.join(GAME, 'AI-COLLABORATION', 'evidence', 'settle-ac', 'results.json');
  fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  console.log(`PASS ${rows.length} fixture-arm runs; ${rows.length * 30} checked demographic subyears`);
}
if (require.main === module) main();
