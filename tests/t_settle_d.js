'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { GAME, S, Saves, Runtime, openFixture } = require('./lib.js');
const { observe, reconcile, roster, total } = require('./settle-stage-d-observe.js');

const fixtures = ['settled', 'mature', 'wartorn', 'realms', 'ancient'];
const horizons = [0, 1, 5, 10, 30];
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const revision = cwd => execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim();
const output = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const fixturePath = name => path.join(__dirname, 'fixtures', name + '.s2w.txt');

function townsOf(p) {
  return p.settlements.map(t => ({ id: t.id, sp: t.sp, size: t.size, target: t.target ?? null }));
}

function fingerprint(p) {
  const snap = p.snapshot();
  return { saveHash: Saves.hash({ planet: snap }), treeSha256: sha256(JSON.stringify(Saves.toTree(snap))),
    rng: { planet: Array.from(p.rs), rain: Array.from(p._rs || []), wind: Array.from(p._ws || []) } };
}

function report(p, D, observer, manifest, elapsed, initial) {
  const mapped = roster(p);
  const ids = new Set([...mapped.keys(), ...(observer?.ids() || []), ...manifest.map(row => String(row.id))]);
  const headcount = p.settlements.reduce((sum, t) => sum + t.size, 0);
  const ratio = (n, d) => d === 0 ? null : n / d;
  const townRatio = ratio(p.settlements.length, initial.towns);
  const headcountRatio = ratio(headcount, initial.headcount);
  if (D) D.assertStocks(mapped, p.settlements);
  return {
    elapsed, year: p.year, step: p.step_, ...fingerprint(p), towns: townsOf(p), headcount,
    bandDiagnostics: { townRatio, headcountRatio, withinTownBand: townRatio === null ? null : townRatio >= 0.5 && townRatio <= 2,
      withinHeadcountBand: headcountRatio === null ? null : headcountRatio >= 0.5 && headcountRatio <= 2 },
    lineages: [...ids].map(id => {
      const sp = mapped.get(id);
      const towns = p.settlements.filter(t => String(t.sp) === id);
      const native = towns.reduce((n, t) => n + (t.dem?.res || 0), 0);
      const guest = p.settlements.reduce((n, t) => n + (t.dem?.guest[id] || 0), 0);
      const active = D?.active(sp);
      const K = active ? D.capacity(p, sp) : null;
      const P = active ? total(sp, p.settlements) : null;
      const reconciliation = manifest.find(row => String(row.id) === id) || null;
      return { id, name: sp?.name || reconciliation?.name || null,
        status: active ? (sp.dem.stale ? 'stale' : 'mapped') : (sp ? 'unmapped' : 'absent'),
        way: sp?.dem?.way ?? null, K, capacityStatus: !active ? 'unmapped' : K === null ? 'unavailable' : K === 0 ? 'verified-zero' : 'available',
        P, U: active ? sp.dem.U : null, natives: active ? native : null, guests: active ? guest : null,
        observedOwnedResidents: towns.reduce((n, t) => n + t.size, 0),
        settledFraction: active ? ratio(native + guest, P) : null, populationToK: active && K !== null ? ratio(P, K) : null,
        townIds: towns.map(t => t.id), blockedByCause: { ...sp?.dem?.blocked }, reconciliation,
        exposure: observer ? structuredClone(observer.count(id)) : null };
    }),
  };
}

function runArm(arm, name, dir) {
  const enabled = arm === 'enabled';
  const D = enabled ? require(path.join(GAME, 'demog.js')) : null;
  assert(!S.Planet.DEMOG, 'DEMOG must default off');
  const file = fixturePath(name);
  const source = fs.readFileSync(file);
  const preserved = fs.readFileSync(path.join(dir, 'originals', path.basename(file)));
  assert.deepEqual(source, preserved);
  const { cur: p } = openFixture(path.basename(file));
  assert.equal(p.yearStep(), 1, 'Stage D named fixtures must use one calendar year per annual step');
  p.splitSteps = false;
  const originalTowns = townsOf(p);
  // All arms finish the saved legacy job before entering the experiment at the same boundary.
  p.flushYear();
  const observedTowns = townsOf(p);
  const manifest = enabled ? reconcile(p, D, originalTowns) : [];
  assert.deepEqual(townsOf(p), observedTowns, 'Initialization preserves the observed town sizes and targets');
  if (enabled) output(path.join(dir, name + '-reconciliation.json'), {
    revision: revision(GAME), sourceSha256: sha256(source), year: p.year, step: p.step_,
    operation: 'initialization', births: 0, originalTowns, observedTowns, lineages: manifest,
  });
  const initial = { towns: p.settlements.length, headcount: p.settlements.reduce((n, t) => n + t.size, 0) };
  const start = p.year, checkpoints = [], milestoneJobs = [];
  const observer = enabled ? observe(p, D, require(path.join(GAME, 'ledger.js'))) : null;
  S.Planet.DEMOG = enabled;
  let phase = 'initial checkpoint';
  try {
    let last = 0;
    for (const elapsed of horizons) {
      phase = 'advancing to year ' + elapsed;
      p.runYears(elapsed - last);
      assert.equal(p.year, start + elapsed);
      phase = 'capturing year ' + elapsed;
      checkpoints.push(report(p, D, observer, manifest, elapsed, initial));
      milestoneJobs.push(p._jd ? { ...p._jd } : null);
      assert.deepEqual(fs.readFileSync(file), preserved, 'Original fixture input was modified');
      last = elapsed;
    }
  } catch (error) {
    output(path.join(dir, name + '-' + arm + '-failure.json'), { arm, name, phase, checkpoints, milestoneJobs,
      current: { year: p.year, step: p.step_ }, events: observer?.events || [], error: error.stack });
    throw error;
  } finally {
    S.Planet.DEMOG = false;
    observer?.close();
  }
  output(path.join(dir, name + '-' + arm + '.json'), {
    arm, name, sourceSha256: sha256(source), revision: revision(GAME), initial, originalTowns, observedTowns,
    milestones: checkpoints, milestoneJobs, events: observer?.events || [],
  });
}

function runMatrix(args) {
  const [baseline, target, only] = args;
  if (!baseline || !target || (only && !fixtures.includes(only))) {
    throw new Error('Usage: node tests/t_settle_d.js <051d63b checkout> <new output directory> [fixture]');
  }
  const reference = path.resolve(baseline), dir = path.resolve(target);
  const referenceRevision = revision(reference);
  assert(referenceRevision.startsWith('051d63b'), 'Stage D reference must be the approved 051d63b parent');
  assert.equal(process.env.GAME, undefined, 'Run the matrix from the Stage D checkout with GAME unset');
  const environment = Runtime.check();
  const selection = only ? [only] : fixtures;
  fs.mkdirSync(dir);
  fs.mkdirSync(path.join(dir, 'originals'));
  for (const name of selection) {
    const file = fixturePath(name);
    const archived = path.join(reference, 'tests', 'fixtures', path.basename(file));
    assert.deepEqual(fs.readFileSync(file), fs.readFileSync(archived), 'Fixture input differs at reference pin');
    fs.copyFileSync(file, path.join(dir, 'originals', path.basename(file)), fs.constants.COPYFILE_EXCL);
  }
  output(path.join(dir, 'run.json'), { classification: 'CORE-MODEL', protocol: 'DIR-D176 §13',
    referenceRevision, sourceRevision: revision(GAME), environment, fixtures: selection, horizons });
  let failed = false;
  for (const name of selection) {
    const arms = {};
    for (const arm of ['baseline', 'enabled', 'reverted']) {
      const out = spawnSync(process.execPath, [__filename, '--arm', arm, name, dir], {
        env: { ...process.env, GAME: arm === 'baseline' ? reference : GAME }, encoding: 'utf8',
      });
      if (out.status !== 0) {
        console.error('FAIL', name, arm, out.error || out.stderr);
        failed = true;
        continue;
      }
      arms[arm] = JSON.parse(fs.readFileSync(path.join(dir, name + '-' + arm + '.json')));
      console.log('RECORDED', name, arm, horizons.join('/'));
    }
    if (!arms.baseline || !arms.reverted) continue;
    const parity = arms.baseline.milestones.map((base, i) => {
      const revert = arms.reverted.milestones[i];
      const enabled = arms.enabled?.milestones[i];
      return { elapsed: base.elapsed, state: base.treeSha256 === revert.treeSha256 && base.saveHash === revert.saveHash,
        rng: JSON.stringify(base.rng) === JSON.stringify(revert.rng),
        enabledSameState: enabled ? base.treeSha256 === enabled.treeSha256 : null,
        enabledSameRng: enabled ? JSON.stringify(base.rng) === JSON.stringify(enabled.rng) : null };
    });
    output(path.join(dir, name + '-comparison.json'), parity);
    if (parity.some(row => !row.state || !row.rng)) {
      console.error('FAIL baseline/reverted parity', name, JSON.stringify(parity));
      failed = true;
    } else console.log('PASS baseline/reverted state and RNG', name);
  }
  if (!environment.ok) console.log('ENV-MISMATCH', environment.reasons.join('; '));
  process.exitCode = Runtime.exitCode(environment, failed);
}

try {
  if (process.argv[2] === '--arm') runArm(...process.argv.slice(3));
  else runMatrix(process.argv.slice(2));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
