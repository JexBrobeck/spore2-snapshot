'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { GAME, S, Saves, Runtime, openFixture } = require('./lib.js');
const { capture, firstDifference, hashRecord, sha256 } = require('./exec-parity-record.js');

const fixtures = new Set(['realms', 'mature', 'living'].map(name => 'tests/fixtures/' + name + '.s2w.txt'));
const checkpoints = [0, 48, 480];
const excluded = new Set(['sliced', 'splitSteps', '_job', 'stageMs', '_noise']);
const modulesWithSwitches = [
  'boats', 'calamity', 'campaign', 'chronicle', 'diplomacy', 'disease', 'insight', 'ledger',
  'lives', 'mark', 'omens', 'persons', 'society', 'tellings', 'thought', 'tools', 'wonders', 'works',
];
const staticSwitches = [
  'OFF_FORGET', 'OFF_HOME', 'OFF_IDEAS', 'OFF_NAMES', 'OFF_NEED', 'OFF_SPLIT', 'OFF_SPREAD',
  'OFF_SUCCESSION', 'OFF_TEACH', 'OFF_TONGUE', 'OFF_TOWNS', 'OFF_VOICE',
];
const revision = () => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: GAME, encoding: 'utf8' }).trim();
const functionKeys = new WeakMap();

function switchRecord() {
  const subsystem = Object.fromEntries(modulesWithSwitches.map(name => [name,
    require(path.join(GAME, name + '.js')).OFF ?? null]));
  const names = new Set([...staticSwitches, ...Object.getOwnPropertyNames(S.Planet)
    .filter(name => name === 'DEMOG' || name.startsWith('OFF_'))]);
  const statics = Object.fromEntries([...names].map(name => [name,
    { defined: Object.hasOwn(S.Planet, name), enabled: !!S.Planet[name] }]));
  return structuredClone({ globals: S.OFF, statics, subsystem });
}

function functionKey(fn) {
  if (!fn) return null;
  if (!functionKeys.has(fn)) functionKeys.set(fn, sha256(Function.prototype.toString.call(fn)));
  return functionKeys.get(fn);
}

function pending(p) {
  const phases = p._job?.map(stage => typeof stage === 'function'
    ? { kind: 'call', code: functionKey(stage), free: functionKey(stage.free) }
    : { kind: 'generator', code: functionKey(stage.mk), setup: functionKey(stage.gen), started: !!stage.it }) || [];
  return {
    half: Object.hasOwn(p, '_half') ? capture(p._half) : { kind: 'absent' },
    descriptor: Object.hasOwn(p, '_jd') ? capture(p._jd) : { kind: 'absent' },
    job: Object.hasOwn(p, '_job') ? p._job ? { kind: 'pending', phases } : capture(p._job) : { kind: 'absent' },
  };
}

function readFixture(file) {
  const { g, cur: p } = openFixture(path.basename(file));
  const restoredSliced = p.sliced;
  const restoredSplitSteps = Object.hasOwn(p, 'splitSteps') ? capture(p.splitSteps) : { kind: 'absent' };
  p.sliced = false;
  p.splitSteps = false;
  assert.equal(p.sliced, false);
  assert.equal(p.splitSteps, false);
  return { p, restoredSliced, restoredSplitSteps, body: {
    selected: g.cur, name: g.system.bodies[g.cur].name, executionBodyOrder: [g.cur],
  } };
}

function probe(p) {
  const authority = capture(p, excluded);
  return {
    authority, authoritySha256: hashRecord(authority), saveHash: Saves.hash({ planet: p.snapshot() }),
    planetRng: Array.from(p.rs),
  };
}

function traced(file) {
  const { p, restoredSliced, restoredSplitSteps, body } = readFixture(file);
  const states = [], calls = [];
  const envelope = {
    restored: { sliced: restoredSliced, splitSteps: restoredSplitSteps, pending: pending(p), step: p.step_ },
    policy: { sliced: p.sliced, splitSteps: p.splitSteps, geo: p.p.geo, switches: switchRecord(),
      reconstructedNoise: { code: functionKey(p._noise), seed: p.p.seed } },
    body, explicitInputs: [],
    browserAuthority: { scope: 'direct Planet model', goalTimerTicks: 0, goalEvaluations: 0, goalGrants: 0,
      requestedSaves: 0, autosaves: 0, frameSteps: 0, roamerVisits: 0 },
    calls, checkpoints: [],
  };
  let successful = 0;
  for (const target of checkpoints) {
    while (successful < target) {
      assert(calls.length < 3 * checkpoints.at(-1), 'Too many attempted calls for synchronous policy');
      const before = { step: p.step_, pending: pending(p) };
      const result = p.step();
      if (result !== false) successful++;
      calls.push({ before, returned: capture(result), stepAfter: p.step_, successful });
    }
    assert.equal(p.sliced, false);
    assert.equal(p.splitSteps, false);
    states.push(probe(p));
    envelope.checkpoints.push({ successful, attempted: calls.length, physicalStep: p.step_,
      pending: pending(p), sliced: p.sliced, splitSteps: p.splitSteps, geo: p.p.geo });
  }
  return { states, envelope };
}

function uninstrumented(file, target) {
  const { p } = readFixture(file);
  // Fresh continuation for every checkpoint. No trace, checkpoint probes or method wrappers on the trajectory.
  for (let successful = 0; successful < target;) if (p.step() !== false) successful++;
  return probe(p);
}

function verifyComparator() {
  const backing = new ArrayBuffer(4), view = new Uint8Array(backing);
  const room = { sparse: new Array(1), signed: -0, view, alias: view, backing, nested: { data: 1 } };
  const original = capture(room);
  const copy = structuredClone(room);
  assert.equal(firstDifference(original, capture(copy)), null);
  assert(firstDifference(original, capture({ ...room, signed: 0 })).includes('signed'));
  assert(firstDifference(original, capture({ ...room, sparse: [undefined] })).includes('sparse'));
  assert(firstDifference(original, capture({ ...room, alias: new Uint8Array(backing) })).includes('alias'));
  assert(firstDifference(original, capture({ ...room, nested: {} })).includes('data'));
  const digest = hashRecord(original);
  room.nested.data = 2;
  view[0] = 7;
  assert.equal(hashRecord(original), digest, 'Capture must be detached from subsequent changes');
  assert(firstDifference(original, capture(room)).includes('view'));
}

function main() {
  const args = process.argv.slice(2);
  const [fixtureFlag, fixture, checkpointFlag, checkpointList, outputFlag, outputPath] = args;
  if (fixtureFlag !== '--fixture' || !fixtures.has(fixture) || checkpointFlag !== '--checkpoints' ||
      checkpointList !== checkpoints.join(',') || (args.length !== 4 && (args.length !== 6 || outputFlag !== '--output'))) {
    throw new Error('Usage: node tests/t_exec_parity_a.js --fixture tests/fixtures/{realms,mature,living}.s2w.txt --checkpoints 0,48,480 [--output new-file.json]');
  }
  const file = path.join(__dirname, '..', fixture);
  const environment = Runtime.check();
  verifyComparator();
  const a = traced(file), b = traced(file);
  const plain = checkpoints.map(target => uninstrumented(file, target));
  const rows = checkpoints.map((successful, i) => {
    const [left, right, control] = [a.states[i], b.states[i], plain[i]];
    return {
      successful, attempted: a.envelope.checkpoints[i].attempted, physicalStep: a.envelope.checkpoints[i].physicalStep,
      authority: [left.authoritySha256, right.authoritySha256, control.authoritySha256],
      gameSaveHashes: [left.saveHash, right.saveHash, control.saveHash],
      planetRng: [left.planetRng, right.planetRng, control.planetRng],
      differingPath: firstDifference(left.authority, right.authority),
      instrumentationDifferingPath: firstDifference(left.authority, control.authority),
    };
  });
  const envelopeDifference = firstDifference(a.envelope, b.envelope);
  const summary = {
    protocol: 'EXEC-PARITY A / DIR-D178', classification: 'CORE-MODEL repeatability', fixture,
    revision: revision(), fixtureSha256: sha256(fs.readFileSync(file)),
    environment: { ...environment.environment, qualified: environment.ok, referenceMismatch: environment.reasons },
    exclusions: ['_job, sliced and splitSteps are in the execution envelope', 'stageMs is wall-time telemetry',
      '_noise is executable code rebuilt from the saved seed; its source hash and seed are in the execution envelope'],
    restored: a.envelope.restored, policy: a.envelope.policy,
    envelopeSha256: [hashRecord(a.envelope), hashRecord(b.envelope)], envelopeDifference, rows,
  };
  if (outputPath) fs.writeFileSync(outputPath, JSON.stringify({ summary, instrumented: [a, b], controls: plain }) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(summary, null, 2));
  const failed = !!envelopeDifference || rows.some(row => row.differingPath || row.instrumentationDifferingPath);
  for (const row of rows) console.log((row.differingPath || row.instrumentationDifferingPath ? 'FAIL' : 'PASS'),
    fixture, row.successful, 'successful steps', row.authority[0]);
  console.log(envelopeDifference ? 'FAIL execution envelope ' + envelopeDifference : 'PASS execution envelopes match');
  if (!environment.ok) console.log('ENV-MISMATCH', environment.reasons.join('; '));
  process.exitCode = Runtime.exitCode(environment, failed);
}

try { main(); } catch (error) {
  console.error(error);
  process.exitCode = 1;
}
