
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { gzipSync, gunzipSync } = require('node:zlib');
const { execFileSync } = require('node:child_process');
const { instrumentGoals, instrumentLoop, instrumentSaves } = require('./exec-parity-b-browser');
const { recordAttempt, startTransaction } = require('./exec-parity-b-oracle');
const { firstDifference, sha256 } = require('./exec-parity-record');

const pin = '96621343a88f606a15ce3c67a7aba253ddcc6926';
const root = path.resolve(__dirname, '..');
const probes = { 'loop.js': instrumentLoop, 'goals.js': instrumentGoals, 'saves.js': instrumentSaves };
const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

async function prepareFixture(recipe) {
  const open = async name => {
    const response = await fetch('/tests/fixtures/' + name + '.s2w.txt');
    if (!response.ok) throw new Error('Fixture unavailable: ' + name);
    return (await Saves.open(await response.text())).g;
  };
  const mature = await open('mature'), realms = await open('realms');
  function body(save, label, energy) {
    const source = save.system.bodies[save.cur], p = source.planet;
    const occupied = new Set(p.artifacts.filter(a => a.type !== 'energy').map(a => a.k));
    const sites = [];
    for (let k = 0; k < p.N && sites.length < energy; k++) {
      if (p.elev[k] > 0 && !occupied.has(k)) sites.push(k);
    }
    if (sites.length !== energy) throw new Error('Missing valid energy sites');
    p.artifacts = p.artifacts.filter(a => a.type !== 'energy').concat(sites.map(k => ({ type: 'energy', k })));
    return { ...source, name: 'Stage B ' + label, home: label === 'M', claimed: true };
  }
  const bodies = [body(mature, 'M', 1), body(realms, 'R', 3)];
  if (recipe === 'RM') bodies.reverse();
  mature.cur = bodies.findIndex(b => b.home);
  mature.bank = 300;
  mature.creative = false;
  mature.system = { ...mature.system, bodies, home: mature.cur };
  mature.settings = { ...mature.settings, goals: { on: false, done: {}, paid: {}, flags: {}, mem: {} }, speed: 1 };
  const bytes = await Saves.encode(mature);
  const reader = new FileReader();
  return new Promise((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(new Blob([bytes]));
  });
}

function checkpoint() {
  const save = Saves.snapshot(), { when, ...authority } = save;
  const live = __test.sys();
  return {
    graph: JSON.stringify(Saves.toTree(authority)),
    world: Saves.hash(save),
    settings: Saves.hash({ captureSettings: save.settings }),
    rng: live.system.bodies.map(b => Array.from(b.planet.rs)),
    current: live.cur,
    preview: live.sel,
    binding: live.system.bodies.map(b => {
      const roamer = __roamers.get(b.planet);
      return !roamer || (roamer.P === b.planet && (!roamer.patch || roamer.patch.P === b.planet));
    }),
  };
}

async function openStart(base64) {
  const pause = () => {
    if (document.getElementById('play').getAttribute('aria-pressed') === 'true') document.getElementById('play').click();
  };
  if (!document.getElementById('welcome').hidden) document.getElementById('welcomeok').click();
  pause();
  Saves.apply(await Saves.open(Uint8Array.from(atob(base64), c => c.charCodeAt(0))), 'M3 Stage B frozen input');
  pause();
  if (!(await Saves.saveTo('slot1')) || !window.__lastRoundTrip?.ok) throw new Error('Production save did not verify');
  if (!(await Saves.loadFrom('slot1'))) throw new Error('Production load failed');
  pause();
  const world = __test.sys(), [left, right] = world.system.bodies;
  if (world.bank !== 300 || world.creative || Goals.state().on || __speed() !== 1 ||
      world.system.bodies.length !== 2 || !left.claimed || !right.claimed ||
      left.planet === right.planet || left.planet.rs === right.planet.rs ||
      (left.planet.rs.buffer && left.planet.rs.buffer === right.planet.rs.buffer) ||
      left.planet._half || right.planet._half || window.__saveHold || Goals.held()) {
    throw new Error('Start authority, settings or hold drifted');
  }
  window.__execParityB?.configure(world.system.bodies.map(body => ({
    id: body.name.at(-1), name: body.name, seed: body.planet.p.seed,
  })));
}

async function storeReceipt() {
  const keys = await __save.idb('readonly', store => store.getAllKeys());
  const slot = await __save.idb('readonly', store => store.get('slot1'));
  const autosave = await __save.idb('readonly', store => store.get('auto'));
  return { keys, slot: slot?.meta, autosave: autosave?.meta ?? null,
    speed: __speed(), goals: Goals.state(), held: !!window.__saveHold || Goals.held(), probe: !!window.__execParityB };
}

function continueArm({ arm, horizons, captureSource, plant }) {
  const observer = window.__execParityB;
  const stepSource = Function.prototype.toString.call(__test.step);
  const probed = arm !== 'C';
  if (probed !== !!observer ||
      (probed ? !stepSource.includes("stepAll('manual')") : !stepSource.includes('stepAll()'))) {
    throw new Error('Unexpected scheduler probe state');
  }
  const capture = (0, eval)('(' + captureSource + ')');
  const eventStart = observer?.readEvents().length ?? 0;
  const attempts = [], points = [], exposures = [];
  const bodies = () => __test.sys().system.bodies.map(b => ({
    name: b.name, step: b.planet.step_, half: !!b.planet._half, pace: b.planet.p.geo,
    patchVisits: __roamers.get(b.planet)?.visits ?? 0,
    patchTime: __roamers.get(b.planet)?.patch?.t ?? null,
  }));
  const start = bodies();
  const town = __planet.settlements.find(s => s.size > 0 && s.homes?.length);
  if (!town) throw new Error('Missing established settlement for observation');
  let completed = 0, failure = null;
  function ensureTown() {
    if (__sys().view !== 'town' || __sys().townId !== town.id ||
        !document.querySelector('#legend [data-townback]') ||
        !__planet.settlements.some(s => s.id === town.id)) throw new Error('Town exposure failed');
  }
  function enter() {
    __test.openTown(town.id);
    ensureTown();
    exposures.push({ kind: 'enter', completed, town: town.id, card: document.getElementById('legend').innerText });
    if (plant === 'observation') town.size++;
  }
  function draw() {
    ensureTown();
    __draw();
    if (townT?.st !== town || !townT.houses.length || !drawTown.c?.width) {
      throw new Error('Town renderer did not expose a populated layout');
    }
    exposures.push({ kind: 'draw', completed, town: town.id, houses: townT.houses.length });
  }
  function leave() {
    document.querySelector('#legend [data-townback]').click();
    if (__sys().view !== 'surface') throw new Error('Town back action failed');
    exposures.push({ kind: 'leave', completed, town: town.id });
  }
  // Take the actual entry receipt in the same event turn as the workload.
  if (plant === 'initialization' && arm === 'C') town.stageBInitializationPlant = true;
  const startingAuthority = capture();
  try {
    for (const horizon of horizons) {
      if (arm !== 'A') { enter(); draw(); }
      while (completed < horizon) {
        if (attempts.length >= horizons.at(-1) * 3 + 4) throw new Error('Scheduler exceeded attempt bound');
        if (document.hidden || window.__saveHold || Goals.held() || Goals.state().on ||
            document.getElementById('play').getAttribute('aria-pressed') === 'true') {
          throw new Error('Unexpected clock, hold, visibility or goal exposure');
        }
        observer?.bindTransaction('step-' + completed);
        const returned = __test.step();
        attempts.push(returned);
        if (returned) {
          completed++;
          if (arm !== 'A' && (completed % 24 === 0 || completed === horizon)) draw();
        }
      }
      if (arm !== 'A') leave();
      points.push({ horizon, attempts: attempts.length, bodies: bodies(), view: __sys().view,
        checkpoint: probed ? capture() : undefined });
    }
  } catch (error) { failure = String(error); }
  // C uses the same oracle only at entry and immediately after the final boundary.
  if (!probed && !failure) points.at(-1).checkpoint = capture();
  return { start, startingAuthority, points, attempts, completed, exposures, stepSource, probe: !!window.__execParityB,
    failure, events: observer?.readEvents().slice(eventStart) ?? [] };
}

function loopWithPlant(source, plant, arm) {
  let code = instrumentLoop(source);
  function replace(target, replacement) {
    assert.equal(code.split(target).length, 2, 'Plant anchor drift: ' + target);
    code = code.replace(target, replacement);
  }
  if (plant === 'owner' && arm === 'B') {
    replace('if (owed.length) { for (const b of owed)', 'if (false && owed.length) { for (const b of owed)');
  }
  if (plant === 'roamer' && arm === 'B') {
    replace('stageBObserver.observeRoamer(R, b.planet, 6, () => R.step(6)); } endStep();',
      '/* planted omission of owed owner work */ } endStep();');
  }
  if (plant === 'observer') {
    const emit = "log('attempt', { source, before, after: snapshot(), returned, roamerCalls: calls });";
    replace(emit, emit + '\n      if (returned) planet.settlements[0].stageBObserverPlant = true;');
  }
  return code;
}

async function runArm(browser, host, viewport, base64, arm, horizons, texts, plant, out) {
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: viewport.width < 700, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const errors = [], served = new Map(), expected = {};
  page.on('pageerror', error => errors.push(String(error)));
  page.on('response', response => {
    const name = new URL(response.url()).pathname.slice(1);
    if (!Object.hasOwn(probes, name)) return;
    if (served.has(name)) errors.push('Repeated source response: ' + name);
    served.set(name, response.body().then(sha256, error => { errors.push(String(error)); return null; }));
  });
  try {
    await page.route(/fonts\.(googleapis|gstatic)/, route => route.abort());
    for (const [name, instrument] of Object.entries(probes)) {
      const source = texts[name];
      const code = arm === 'C' ? source : name === 'loop.js' ? loopWithPlant(source, plant, arm) : instrument(source);
      expected[name] = sha256(code);
      if (arm !== 'C') await page.route('**/' + name, route => route.fulfill({ contentType: 'text/javascript', body: code }));
    }
    await page.goto(host.url(), { timeout: 120000 });
    await page.waitForFunction(() => window.__test && window.Saves && window.Goals);
    const responseHashes = Object.fromEntries(await Promise.all([...served].map(async ([name, hash]) => [name, await hash])));
    assert.deepEqual(responseHashes, expected, arm + ' served source bytes');
    await page.evaluate(openStart, base64);
    const opening = await page.evaluate(storeReceipt);
    const trial = await page.evaluate(continueArm, { arm, horizons, plant, captureSource: checkpoint.toString() });
    const ending = await page.evaluate(storeReceipt);
    function retainAuthority(receipt, boundary) {
      const { graph, ...rest } = receipt;
      const file = arm + '-' + boundary + '.json.gz';
      fs.writeFileSync(path.join(out, file), gzipSync(graph));
      return { ...rest, hash: sha256(graph), file };
    }
    trial.startingAuthority = retainAuthority(trial.startingAuthority, 'start');
    for (const point of trial.points) {
      if (point.checkpoint) point.checkpoint = retainAuthority(point.checkpoint, point.horizon);
    }
    const record = { arm, opening, ending, expected, responseHashes, trial, errors };
    fs.writeFileSync(path.join(out, arm + '.json'), JSON.stringify(record));
    return record;
  } finally { await context.close(); }
}

function checkTrial({ arm, trial, opening, ending, errors }, horizons) {
  assert.deepEqual(errors, [], arm + ' browser errors');
  assert.equal(trial.failure, null);
  assert.deepEqual(trial.points.map(p => p.horizon), horizons);
  assert.equal(trial.completed, horizons.at(-1));
  assert.equal(trial.probe, arm !== 'C');
  assert.equal(opening.probe, arm !== 'C');
  assert.ok(trial.startingAuthority.binding.every(Boolean));
  assert.equal(trial.points.filter(p => p.checkpoint).length, arm === 'C' ? 1 : horizons.length);
  assert.deepEqual(opening.keys, ['slot1']);
  assert.deepEqual(ending, opening, arm + ' persisted slots, goals or clock policy changed');
  assert.ok(!ending.held && !ending.goals.on && ending.speed === 1);
  const forbidden = new Set(['goals-evaluate', 'goals-grant', 'autosave-call', 'save-request', 'save-capture', 'save-commit']);
  assert.ok(!trial.events.some(event => forbidden.has(event.kind)));
  if (arm !== 'C') {
    let transaction;
    const observed = trial.events.filter(e => e.kind === 'attempt');
    for (const event of observed) {
      assert.equal(event.source, 'manual');
      transaction ??= startTransaction(event.transaction, event.before, []);
      for (const call of event.roamerCalls) {
        // A valid retained Patch guarantees work. A new Patch depends on the
        // production picker, so require advancement when the visit succeeds.
        if (call.canReusePatch || call.returned) transaction.expectedRoamers.push(call.body);
      }
      recordAttempt(transaction, event);
      if (event.returned) transaction = null;
    }
    assert.equal(transaction, null);
    assert.deepEqual(observed.map(e => e.returned), trial.attempts);
    assert.ok(observed.some(e => !e.returned), 'Missing split exposure');
    for (const body of trial.start) {
      assert.ok(observed.some(e => e.roamerCalls.some(call => call.advanced && call.body === body.name.at(-1))),
        'Missing live Patch work on ' + body.name);
    }
  }
  for (const point of trial.points) {
    assert.equal(point.view, 'surface');
    for (const [index, body] of point.bodies.entries()) {
      const start = trial.start[index];
      assert.equal(body.name, start.name);
      assert.equal(body.pace, start.pace);
      assert.ok(!body.half);
      assert.equal(body.step - start.step, point.horizon, 'Delivered physical work');
      if (point.horizon > 0) assert.ok(body.patchVisits > start.patchVisits || body.patchTime > start.patchTime, 'Delivered Patch work');
    }
    if (point.checkpoint) assert.ok(point.checkpoint.binding.every(Boolean));
  }
  if (arm === 'A') assert.equal(trial.exposures.length, 0);
  else {
    for (const kind of ['enter', 'leave']) assert.equal(trial.exposures.filter(e => e.kind === kind).length, horizons.length);
    assert.ok(trial.exposures.some(e => e.kind === 'draw' && e.completed > 0));
  }
}

function compare(out, left, right) {
  assert.ok(left && right, 'Missing authority checkpoint');
  const { hash: lhs, file: leftFile, ...leftFields } = left;
  const { hash: rhs, file: rightFile, ...rightFields } = right;
  if (lhs !== rhs) {
    const read = file => JSON.parse(gunzipSync(fs.readFileSync(path.join(out, file))));
    assert.fail('Authority diverged at ' + firstDifference(read(leftFile), read(rightFile)));
  }
  assert.deepEqual(leftFields, rightFields);
}

module.exports = async (host, log) => {
  const recipe = process.env.EP_M3_RECIPE || 'MR';
  const mode = process.env.EP_M3_MODE || 'smoke';
  const plant = process.env.EP_M3_PLANT || '';
  const viewport = host.viewportSize();
  assert.ok(['MR', 'RM'].includes(recipe));
  assert.ok(['smoke', 'matrix'].includes(mode));
  assert.ok(['', 'owner', 'roamer', 'observation', 'observer', 'initialization'].includes(plant));
  assert.ok(!plant || mode === 'smoke', 'Plants are developer smoke only');
  assert.ok([400, 1400].includes(viewport.width) && viewport.height === 850);
  const out = process.env.EP_M3_OUT;
  assert.ok(out, 'Set EP_M3_OUT to a fresh evidence directory');
  fs.mkdirSync(out);
  assert.equal(git(['diff', '--name-only', pin, '--', ':!tests', ':!AI-COLLABORATION']), '', 'Production differs from pin');
  const texts = Object.fromEntries(Object.keys(probes).map(name => [name, fs.readFileSync(path.join(root, name), 'utf8')]));
  const horizons = mode === 'matrix' ? [0, 48, 480] : [0, 12, 48];
  const base64 = await host.evaluate(prepareFixture, recipe);
  const bytes = Buffer.from(base64, 'base64');
  fs.writeFileSync(path.join(out, 'start.s2w'), bytes);
  const browser = host.context().browser();
  const chrome = process.env.CHROME_PATH || require('playwright').chromium.executablePath();
  fs.writeFileSync(path.join(out, 'provenance.json'), JSON.stringify({
    production: pin, harness: git(['rev-parse', 'HEAD']), recipe, viewport, mode, plant,
    browser: browser.version(), chrome, chromeSha256: sha256(fs.readFileSync(chrome)),
    node: process.version, v8: process.versions.v8, platform: process.platform,
    playwright: require('playwright/package.json').version, fixture: sha256(bytes),
    inputs: Object.fromEntries(['mature', 'realms'].map(name => [
      name, sha256(fs.readFileSync(path.join(root, 'tests/fixtures', name + '.s2w.txt'))),
    ])),
    sources: Object.fromEntries(Object.entries(texts).map(([name, text]) => [name, sha256(text)])),
  }, null, 2));
  const runs = [];
  for (const arm of ['A', 'B', 'C']) runs.push(await runArm(browser, host, viewport, base64, arm, horizons, texts, plant, out));
  const [a, b, c] = runs;
  let passed = 0, failed = 0;
  function check(label, verify) {
    try { verify(); passed++; log('PASS ' + label); }
    catch (error) { failed++; log('FAIL ' + label + ' — ' + error.message); }
  }
  for (const record of runs) check(record.arm + ' continuation invariants', () => checkTrial(record, horizons));
  check('A/B pre-observation starting authority', () => compare(out, a.trial.startingAuthority, b.trial.startingAuthority));
  check('B/C pre-observation starting authority', () => compare(out, b.trial.startingAuthority, c.trial.startingAuthority));
  for (const [i, horizon] of horizons.entries()) {
    check('A/B authority at ' + horizon, () => compare(out, a.trial.points[i]?.checkpoint, b.trial.points[i]?.checkpoint));
  }
  check('B/C terminal authority', () => compare(out, b.trial.points.at(-1)?.checkpoint, c.trial.points.at(-1)?.checkpoint));
  check('A/B and B/C workload receipts and B/C observation receipts', () => {
    assert.deepEqual(a.trial.attempts, b.trial.attempts);
    assert.deepEqual(b.trial.attempts, c.trial.attempts);
    assert.deepEqual(b.trial.exposures, c.trial.exposures);
  });
  return { passed, failed };
};
