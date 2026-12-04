'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '../../..');
const planFile = path.join(__dirname, 'plan.json');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const plan = JSON.parse(fs.readFileSync(planFile));
const git = (...args) => execFileSync('git', ['-C', root, ...args]);
const preregistration = '146dceeaf67b74ec2a3d32d29c2f1ad79829f603';
const originalPlan = git('show', preregistration + ':AI-COLLABORATION/evidence/settle-units/plan.json');
assert.deepEqual(plan, JSON.parse(originalPlan), 'density and sampling plan changed');
assert.deepEqual(git('diff', '--name-only', plan.model, '--', '.', ':(exclude)AI-COLLABORATION/evidence/settle-units/**').toString().trim(), '');
assert(!process.env.GAME || path.resolve(process.env.GAME) === root, 'GAME must use the pinned model');
const { openFixture, fp, Runtime } = require('../../../tests/lib.js');

const degree = Math.PI / 180;
const tileArea = (width, north, south) => plan.radiusKm ** 2 * (2 * Math.PI / width) *
  (Math.sin(north * degree) - Math.sin(south * degree));
const areas = (width, height) => Array.from({ length: height }, (_, row) => {
  const heightDeg = 180 / height;
  return tileArea(width, 90 - row * heightDeg, 90 - (row + 1) * heightDeg);
});
const sum = values => values.reduce((total, value) => total + value, 0);
const bounds = (area, density) => density.map(rho => area * rho);
const forager = plan.density.foragerPeoplePerKm2;
const farmer = plan.density.farmerPeoplePerKm2;
const urban = plan.density.urbanPeoplePerHectare;
const capable = lineage => Boolean(lineage.skills?.shelter) && lineage.wits >= 1;

function geometry(width, height) {
  const rows = areas(width, height);
  const totalKm2 = sum(rows) * width;
  const sphereKm2 = 4 * Math.PI * plan.radiusKm ** 2;
  assert(Math.abs(totalKm2 - sphereKm2) / sphereKm2 < 1e-13);
  for (const [row, area] of rows.entries()) {
    assert(area > 0);
    assert(Math.abs(area - rows[height - 1 - row]) < 1e-8);
    if (row > 0 && row < height / 2) assert(area > rows[row - 1]);
  }
  return { width, height, totalKm2, sphereKm2, rows };
}

function transferResidents(P, residents, moving) {
  assert(Number.isSafeInteger(moving) && moving > 0 && moving <= P - residents);
  return { P, residents: residents + moving, U: P - residents - moving };
}

function controls() {
  const earth = geometry(144, 72);
  const sample = [0, 45, 87.5].map(latitude => ({ latitude, areaKm2: tileArea(144, latitude + 1.25, latitude - 1.25) }));
  assert(sample[0].areaKm2 > sample[1].areaKm2 && sample[1].areaKm2 > sample[2].areaKm2);
  const equivDensities = [40, 12, 4].map(q => ({ q, ifLiteralPerKm2: q / sample[0].areaKm2, massRatioIfMammalAnalogue: (40 / q) ** (4 / 3) }));
  const unitExamples = { forager1000Km2: bounds(1000, forager), farmer1000Km2: bounds(1000, farmer),
    urban10Ha: bounds(10, urban), urban10HaKm2: 0.1, urbanPeoplePerKm2: bounds(100, urban) };
  assert.deepEqual(unitExamples.forager1000Km2, [10, 100]);
  assert.deepEqual(unitExamples.farmer1000Km2, [1000, 2000]);
  assert.deepEqual(unitExamples.urban10Ha, [510, 1820]);
  const before = { P: 20, residents: 0, U: 20 };
  const after = transferResidents(before.P, before.residents, 12);
  assert.deepEqual(after, { P: 20, residents: 12, U: 8 });
  assert.throws(() => transferResidents(after.P, after.residents, 9));
  const beforeFarming = { K: bounds(1000, forager), P: after.P, U: after.U, residents: after.residents };
  const onAdoption = { ...beforeFarming, K: bounds(1000, farmer) };
  assert(onAdoption.K[0] > beforeFarming.K[1]);
  assert.deepEqual([onAdoption.P, onAdoption.U, onAdoption.residents], [beforeFarming.P, beforeFarming.U, beforeFarming.residents]);
  return { earth, sample, equivDensities, unitExamples, transfer: { before, after },
    adoption: { beforeFarming, onAdoption, instantaneousBirths: onAdoption.P - beforeFarming.P } };
}

function foodAt(p, land, tile) {
  if ((p.elev[tile] > 0) !== land) return 0;
  return p.npp[tile] || (land ? 0 : p.plank?.[tile] || 0);
}

function catchment(p, land, town) {
  const radius = Math.round(Math.min(7, 2 + Math.sqrt(Math.max(0, town.size || 0)) / 30));
  const tileFood = new Map();
  const cx = town.k % p.W, cy = Math.floor(town.k / p.W);
  for (let dy = -radius; dy <= radius; dy++) {
    if (cy + dy < 0 || cy + dy >= p.H) continue;
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius) continue;
      const tile = (cy + dy) * p.W + ((cx + dx + p.W) % p.W);
      const food = foodAt(p, land, tile);
      if (food > 0) tileFood.set(tile, Math.min(2, food / 0.5));
    }
  }
  return tileFood;
}

function claimsSummary(claims, tileKm2) {
  let uniqueAreaKm2 = 0, repeatedAreaKm2 = 0, sharedAreaKm2 = 0, sharedTiles = 0;
  let uniqueFoodUnits = 0, repeatedFoodUnits = 0, sharedFoodUnits = 0;
  for (const [tile, { count, food }] of claims) {
    uniqueAreaKm2 += tileKm2(tile);
    repeatedAreaKm2 += (count - 1) * tileKm2(tile);
    uniqueFoodUnits += food;
    repeatedFoodUnits += (count - 1) * food;
    if (count > 1) {
      sharedTiles++;
      sharedAreaKm2 += tileKm2(tile);
      sharedFoodUnits += food;
    }
  }
  return { tiles: claims.size, sharedTiles, uniqueAreaKm2, repeatedAreaKm2, sharedAreaKm2, uniqueFoodUnits, repeatedFoodUnits, sharedFoodUnits };
}

function measure(p, rows) {
  const tileKm2 = tile => rows[Math.floor(tile / p.W)];
  const owners = new Map(p.animals.map(lineage => [lineage.id, lineage]));
  const byLineage = new Map(), allClaims = new Map();
  const towns = p.settlements.map(town => {
    assert(Number.isFinite(town.size) && town.size >= 0);
    const owner = owners.get(town.sp);
    const townClaims = owner ? catchment(p, owner.land, town) : null;
    const result = { id: town.id, lineageId: town.sp, ownerResolved: !!owner, people: town.size, integer: Number.isSafeInteger(town.size),
      targetModelUnits: Number.isFinite(town.target) ? town.target : null,
      footprintHa: [town.size / urban[1], town.size / urban[0]],
      catchmentTiles: townClaims?.size ?? null, catchmentAreaKm2: townClaims ? sum([...townClaims.keys()].map(tileKm2)) : null };
    const group = byLineage.get(town.sp) || { towns: [], claims: new Map() };
    group.towns.push(result);
    for (const [tile, food] of townClaims || []) {
      for (const claims of [allClaims, group.claims]) {
        const previous = claims.get(tile);
        claims.set(tile, { count: (previous?.count || 0) + 1, food });
      }
    }
    byLineage.set(town.sp, group);
    return result;
  });
  const lineages = p.animals.map(sp => {
    const group = byLineage.get(sp.id) || { towns: [], claims: new Map() };
    const townResidents = sum(group.towns.map(town => town.people));
    const integerTownResidents = group.towns.every(town => town.integer);
    const basic = { id: sp.id, name: sp.name, Q: sp.pop, bodySizeIndex: sp.L.size, land: sp.land, settlementCapable: capable(sp),
      townResidents, integerTownResidents, towns: group.towns.length };
    if (!basic.settlementCapable) return basic;
    let eligibleGrossKm2 = 0, effectiveOccupiedKm2 = 0, occupiedCatchmentKm2 = 0;
    for (let tile = 0; tile < p.N; tile++) {
      if (foodAt(p, sp.land, tile) <= 0) continue;
      const cover = sp.cover[tile];
      assert(Number.isFinite(cover) && cover >= 0 && cover <= 1);
      if (!cover) continue;
      const area = tileKm2(tile);
      eligibleGrossKm2 += area;
      effectiveOccupiedKm2 += area * cover;
      if (group.claims.has(tile)) occupiedCatchmentKm2 += area * cover;
    }
    const wayOfLife = sp.land
      ? (sp.skills.farming ? 'early-farmer-analogue' : sp.skills.herding || sp.skills.seafarm ? 'unmapped-herding-or-seafarm' : 'forager-analogue')
      : 'unmapped-marine';
    const foragerK = sp.land ? bounds(effectiveOccupiedKm2, forager) : null;
    const farmerK = sp.land ? bounds(effectiveOccupiedKm2, farmer) : null;
    const selectedK = wayOfLife === 'early-farmer-analogue' ? farmerK : wayOfLife === 'forager-analogue' ? foragerK : null;
    return { ...basic, wayOfLife, eligibleGrossKm2, effectiveOccupiedKm2, occupiedCatchmentKm2,
      catchment: claimsSummary(group.claims, tileKm2), foragerK, farmerK, selectedK,
      P_minLegacy: integerTownResidents ? townResidents : null, U: null,
      excessResidentsOverK: selectedK ? [Math.max(0, townResidents - selectedK[1]), Math.max(0, townResidents - selectedK[0])] : null,
      impliedMinimumDensityPerKm2: effectiveOccupiedKm2 > 0 ? townResidents / effectiveOccupiedKm2 : null };
  });
  const crossLineageMigration = (p.ledger?.e || []).filter(entry => entry.k === 'migrated' &&
    entry.p != null && entry.q != null && entry.p !== entry.q).map(entry => ({
    eventId: entry.id, year: entry.y, sourceLineage: entry.p, hostLineage: entry.q, hostTown: entry.x, peopleAtEvent: entry.d?.n ?? null
  }));
  return { towns, lineages, catchment: claimsSummary(allClaims, tileKm2), crossLineageMigration,
    townResidents: sum(towns.map(town => town.people)),
    unresolvedResidents: sum(towns.filter(town => !town.ownerResolved).map(town => town.people)),
    outsideCurrentScopeResidents: sum(lineages.filter(lineage => !lineage.settlementCapable).map(lineage => lineage.townResidents)),
    townsMissingTarget: towns.filter(town => town.targetModelUnits === null).length,
    nonIntegerTowns: towns.filter(town => !town.integer).length };
}

const independent = controls();
const output = process.argv[2];
if (!output) throw Error('Usage: node measure.cjs <new-output.json>');
const fixtureRecords = [];
for (const [name, horizons] of Object.entries(plan.fixtures)) {
  const file = name + '.s2w.txt';
  const fixturePath = path.join(root, 'tests/fixtures', file);
  const fixtureSha256 = sha(fs.readFileSync(fixturePath));
  const p = openFixture(file).cur;
  p.sliced = false;
  const { W, H, year, step_, geoYears } = p;
  const area = geometry(W, H);
  const snapshots = [];
  for (const horizon of horizons) {
    while (p.year - year < horizon) p.step();
    const fingerprint = fp(p);
    const measurements = measure(p, area.rows);
    assert.equal(fp(p), fingerprint, 'measurement changed the planet');
    snapshots.push({ horizon, year: p.year, yearsElapsed: p.year - year, step: p.step_, stepsElapsed: p.step_ - step_,
      geoYear: p.geoYears || 0, geoYearsElapsed: (p.geoYears || 0) - (geoYears || 0), fingerprint, ...measurements });
  }
  assert.equal(sha(fs.readFileSync(fixturePath)), fixtureSha256, 'fixture bytes changed');
  fixtureRecords.push({ name, file, fixtureSha256, area, snapshots });
  console.log('PASS ' + name + ' sampled horizons ' + horizons.join(', ') + ' with unchanged fixture and observational fingerprints');
}
const gate = Runtime.check();
fs.writeFileSync(output, JSON.stringify({ model: plan.model, preregistration, planGitBlob: git('hash-object', planFile).toString().trim(),
  planCanonicalSha256: sha(originalPlan), runtime: gate.environment, exactWorld: gate.ok ? 'NOT RUN' : 'ENV-MISMATCH', independent, fixtureRecords }, null, 2) + '\n', { flag: 'wx' });
