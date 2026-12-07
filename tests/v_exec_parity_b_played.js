'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { gunzipSync, gzipSync } = require('node:zlib');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const { BrowserArm } = require('./exec-parity-b-arm.js');
const { installGoalsProbe, installLoopProbe, installSavesProbe } = require('./exec-parity-b-browser.js');
const { compareSchedules, recordAttempt, startTransaction } = require('./exec-parity-b-oracle.js');
const { firstDifference, sha256 } = require('./exec-parity-record.js');

const sourceHash = file => sha256(fs.readFileSync(path.join(__dirname, '..', file)));
const horizons = [0, 48, 480];
const frozenFixtures = new Map();

async function prepare(page, recipe, frozenFixture = null) {
  return page.evaluate(async ({ recipe, frozenFixture }) => {
    function pause() {
      const play = document.getElementById('play');
      if (play.getAttribute('aria-pressed') === 'true') play.click();
    }
    if (!document.getElementById('welcome').hidden) document.getElementById('welcomeok').click();
    pause();
    const aliases = (a, b) => a === b || (a.rs != null && a.rs === b.rs)
      || (ArrayBuffer.isView(a.rs) && ArrayBuffer.isView(b.rs) && a.rs.buffer === b.rs.buffer);
    const load = async (blob, fixtureBase64) => {
      Saves.apply(await Saves.open(blob), 'EXEC-PARITY Stage B ' + recipe);
      Goals.setOn(false);
      pause();
      const world = __test.sys();
      if (world.bank !== 300 || world.creative || Goals.state().on) throw new Error('fixed Normal-mode preparation drifted');
      if (world.system.bodies.length === 2) {
        const [a, b] = world.system.bodies;
        if (aliases(a.planet, b.planet)) throw new Error('aliased restored worlds');
      }
      return {
        fixtureBase64,
        manifest: world.system.bodies.map(body => ({
          id: body.name.slice(-1), name: body.name, seed: body.planet.p.seed,
          claimed: body.claimed, saveHash: Saves.hash({ planet: body.planet.snapshot() }),
        })),
      };
    };
    if (frozenFixture) return load(Uint8Array.from(atob(frozenFixture), char => char.charCodeAt(0)), frozenFixture);
    const open = async name => Saves.open(await fetch('/tests/fixtures/' + name + '.s2w.txt').then(response => {
      if (!response.ok) throw new Error('fixture unavailable: ' + name);
      return response.text();
    }));
    const m = (await open('mature')).g;
    const selected = (save, id, count, claimed = true) => {
      const body = save.system.bodies[save.cur], p = body.planet;
      const occupied = new Set(p.artifacts.filter(artifact => artifact.type !== 'energy').map(artifact => artifact.k));
      const sites = [];
      for (let k = 0; k < p.N && sites.length < count; k++) {
        if (p.elev[k] > 0 && !occupied.has(k)) sites.push(k);
      }
      if (count !== null && sites.length !== count) throw new Error('missing valid energy sites');
      if (count !== null) p.artifacts = p.artifacts.filter(artifact => artifact.type !== 'energy')
        .concat(sites.map(k => ({ type: 'energy', k })));
      return { ...body, name: 'Stage B ' + id, home: id === 'M', claimed };
    };
    const paired = recipe !== 'M';
    const bodies = [selected(m, 'M', recipe === 'MR' || recipe === 'RM' ? 1 : null)];
    if (paired) {
      const r = (await open('realms')).g;
      bodies.push(selected(r, recipe === 'M-U' ? 'U' : 'R', recipe === 'M-U' ? 0 : 3, recipe !== 'M-U'));
    }
    if (recipe === 'RM') bodies.reverse();
    const current = bodies.findIndex(body => body.home);
    m.cur = current;
    m.bank = 300;
    m.creative = false;
    m.system = { ...m.system, bodies, home: current };
    m.settings = { ...m.settings, goals: { on: false, done: {}, paid: {}, flags: {}, mem: {} }, speed: 1 };
    if (bodies.length === 2 && aliases(bodies[0].planet, bodies[1].planet)) throw new Error('aliased fixture worlds');
    const blob = await Saves.encode(m);
    const fixtureBase64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',', 2)[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(new Blob([blob]));
    });
    return load(blob, fixtureBase64);
  }, { recipe, frozenFixture });
}

async function fresh(url, viewport, recipe, run) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH, args: process.env.CHROME_ARGS?.split(/\s+/),
  });
  let page;
  try {
    page = await browser.newPage({ viewport, hasTouch: true, isMobile: viewport.width < 700, deviceScaleFactor: 2 });
    page.setDefaultNavigationTimeout(120_000);
    page.setDefaultTimeout(90_000);
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.route(/fonts\.(googleapis|gstatic)/, route => route.abort());
    await installLoopProbe(page, sourceHash('loop.js'));
    await installGoalsProbe(page, sourceHash('goals.js'));
    await installSavesProbe(page, sourceHash('saves.js'));
    await page.goto(url);
    await page.waitForFunction(() => window.__execParityB && window.Goals && window.Saves);
    const fixture = await prepare(page, recipe, frozenFixtures.get(recipe));
    frozenFixtures.set(recipe, fixture.fixtureBase64);
    const arm = new BrowserArm(fixture.manifest);
    await arm.bind(page);
    return await run(arm, fixture, browser.version(), errors);
  } finally {
    await page?.unrouteAll({ behavior: 'ignoreErrors' });
    await browser.close();
  }
}

function writePoint(captured, elapsed, out, label) {
  const graphPath = path.join(out, label + '-state-' + elapsed + '.json.gz');
  fs.writeFileSync(graphPath, gzipSync(captured.state));
  return { elapsed, stateHash: sha256(captured.state), saveHash: captured.saveHash,
    snapshot: captured.snapshot, scheduler: captured.scheduler, rng: captured.rng, graphPath };
}

async function repeatArm(arm, fixture, browser, errors, out, label, log) {
  const { page } = arm;
  const record = { label, browser, manifest: fixture.manifest, errors, points: [], events: [], inputs: [], findings: [] };
  const save = () => fs.writeFileSync(path.join(out, label + '.json'), JSON.stringify(record));
  try {
    // Retain the exact constructed fixture even if the first oracle check fails.
    const bytes = Buffer.from(fixture.fixtureBase64, 'base64');
    fs.writeFileSync(path.join(out, label + '.s2w'), bytes);
    record.fixtureSha256 = sha256(bytes);
    // One browser event turn leaves real scheduler timing intact while ambient timers wait.
    const trial = await page.evaluate(horizons => {
      const before = __execParityB.readEvents().length;
      const points = [];
      let committed = 0, attempts = 0, error = null;
      try {
        if (__execParityB.snapshot().hold) throw new Error('save hold was already active');
        for (const horizon of horizons) {
          while (committed < horizon) {
            if (++attempts > 3 * horizons.at(-1) + 6) throw new Error('too many attempts without completion');
            __execParityB.bindTransaction('step-' + committed);
            if (__test.step()) committed++;
          }
          points.push({
            state: JSON.stringify(__execParityB.authority()), scheduler: __execParityB.envelope(),
            snapshot: __execParityB.snapshot(), saveHash: Saves.hash(Saves.snapshot()),
            rng: __test.sys().system.bodies.map(body => Array.from(body.planet.rs)),
          });
        }
      } catch (failure) { error = failure.message; }
      return { points, events: __execParityB.readEvents().slice(before), error };
    }, horizons);
    record.policy = 'single-browser-event-turn';
    record.events = trial.events;
    if (trial.error) record.findings.push({ error: trial.error });
    for (let i = 0; i < trial.points.length; i++) {
      record.points.push(writePoint(trial.points[i], horizons[i], out, label));
      save();
      log(label + ' captured ' + horizons[i] + ' completed steps');
    }
    let transaction;
    for (const event of trial.events.filter(row => row.kind === 'attempt')) {
      try {
        transaction ??= startTransaction(event.transaction, event.before, []);
        recordAttempt(transaction, event);
      } catch (error) {
        if (!record.findings.some(row => row.id)) record.findings.push({ order: event.sequence, id: event.transaction, error: error.message });
      }
      if (event.returned) transaction = null;
    }
    for (const row of record.events) {
      if (row.kind === 'attempt') record.inputs.push({ source: row.source, current: row.before.current, preview: row.before.preview });
    }
    const unsolicited = record.events.find(row => row.kind === 'attempt' && row.source !== 'manual'
      || ['goals-evaluate', 'goals-grant', 'save-request', 'save-capture', 'save-commit'].includes(row.kind));
    if (unsolicited) record.findings.push({ order: unsolicited.sequence, error: 'unexpected authority during deterministic run' });
    for (const body of fixture.manifest.filter(body => body.claimed)) {
      if (!record.events.some(event => event.roamerCalls?.some(call => call.body === body.id && call.advanced))) {
        record.findings.push({ error: 'Missing positive Roamer Patch exposure for ' + body.id });
      }
    }
  } catch (error) {
    record.findings.push({ error: error.message });
  } finally {
    save();
  }
  return record;
}

async function chooseBody(arm, manifest, id) {
  const slot = manifest.findIndex(body => body.id === id);
  assert.ok(slot >= 0, 'selection body is missing');
  await arm.select(page => page.evaluate(slot => switchTo(slot), slot), { current: id, preview: id });
}

async function pendingArm(arm, fixture, options) {
  const { from, selection, reload, switchFirst } = options;
  await chooseBody(arm, fixture.manifest, from);
  const pending = await arm.page.evaluate(() => {
    for (let i = 0; i < 100; i++) {
      __execParityB.bindTransaction('prepare-' + i);
      if (__test.step() === false) return true;
    }
    return false;
  });
  const trace = (await arm.collect()).filter(event => event.kind === 'attempt');
  assert.ok(pending, 'no actual false scheduler return within 100 production attempts');
  for (const event of trace) {
    const transaction = startTransaction(event.transaction, event.before, []);
    if (!event.returned) arm.transaction = transaction;
    recordAttempt(transaction, event);
  }
  const latest = trace.at(-1);
  assert.deepEqual(latest.after.bodies.filter(body => body.half).map(body => body.id), [from], 'unexpected pending-half owner');
  /* SSA-A01: switchFirst saves a system whose selected world is no longer the pending owner (switch → save → reload → complete). */
  if (switchFirst) { await chooseBody(arm, fixture.manifest, from === 'M' ? 'R' : 'M'); await arm.saveAndReload('slot1'); }
  else {
    if (reload) await arm.saveAndReload('slot1');
    if (selection === 'switch') await chooseBody(arm, fixture.manifest, from === 'M' ? 'R' : 'M');
  }
  for (let i = 0; i < 3; i++) if (await arm.step()) return;
  throw new Error('outstanding measurement did not complete within three further attempts');
}

async function firstVisitArm(arm, fixture, present, split) {
  await chooseBody(arm, fixture.manifest, 'U');
  const prepared = await arm.page.evaluate(present => {
    const test = __test;
    const mature = test.sys().system.bodies.find(body => body.claimed).planet;
    let preparationSteps = 0;
    while (!mature._job?.length || (present && !test.roamers.get(mature)?.patch)) {
      if (++preparationSteps > 100) throw new Error('no natural pending job with the requested live Roamer state');
      __execParityB.bindTransaction('prepare-visit-' + preparationSteps);
      if (!test.step()) throw new Error('unclaimed sentinel unexpectedly split an ordinary attempt');
    }
    if (!present) test.roamers.delete(mature);
    return { preparationSteps, bank: test.sys().bank, saveHash: Saves.hash(Saves.snapshot()),
      snapshot: __execParityB.snapshot() };
  }, present);
  arm.prepared = prepared;
  await arm.collect();
  if (split) await chooseBody(arm, fixture.manifest, 'M');
  await arm.begin('first-visit', ['M']);
  assert.equal(await arm.step(), !split, 'ordinary and split arms must expose different actual returns');
  if (split) assert.equal(await arm.step(), true, 'split attempt did not complete');
}

module.exports = async (host, log) => {
  const out = process.env.EP_STAGE_B_OUT;
  const recipe = process.env.EP_STAGE_B_RECIPE || 'M';
  assert.ok(out && fs.existsSync(out), 'set EP_STAGE_B_OUT to a new output directory');
  assert.ok(['M', 'MR', 'RM', 'M-U'].includes(recipe), 'unknown fixture recipe');
  const url = host.url(), viewport = host.viewportSize();
  const root = path.join(__dirname, '..');
  const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  /* SYSTEM-STEP-ATOMICITY-001: the production pin defaults to the Stage B pin; a fix candidate names its own commit, recorded in provenance. */
  const production = git(['rev-parse', process.env.EP_STAGE_B_PRODUCTION || 'ad2db99']);
  const changed = git(['diff', '--name-only', production, '--', ':!tests', ':!AI-COLLABORATION']);
  assert.equal(changed, '', 'production source differs from the Stage B pin');
  fs.writeFileSync(path.join(out, 'provenance.json'), JSON.stringify({
    production, harness: git(['rev-parse', 'HEAD']), recipe, viewport,
    node: process.version, v8: process.versions.v8, platform: process.platform,
    playwright: require('playwright/package.json').version,
    sources: Object.fromEntries(['loop.js', 'goals.js', 'saves.js', 'clock.js'].map(file => [file, sourceHash(file)])),
    inputs: Object.fromEntries(['mature', 'realms'].map(name => [name, sourceHash('tests/fixtures/' + name + '.s2w.txt')])),
  }, null, 2));
  const label = recipe + '-' + viewport.width;
  const checks = [];
  const check = (name, okay, detail) => { checks.push(okay); log((okay ? 'PASS ' : 'FAIL ') + name + ' — ' + detail); };
  if (process.env.EP_STAGE_B_CASE === 'first-visit') {
    assert.equal(recipe, 'M-U', 'first-visit control needs a pre-materialized unclaimed sentinel');
    for (const present of [false, true]) {
      const hashes = [];
      for (const split of [false, true]) {
        await fresh(url, viewport, recipe, async (arm, fixture, browser, errors) => {
          const caseId = [label, present ? 'existing' : 'absent', split ? 'split' : 'ordinary'].join('-');
          let error = null;
          try { await firstVisitArm(arm, fixture, present, split); }
          catch (failure) { error = failure.message; }
          hashes.push(arm.prepared?.saveHash);
          fs.writeFileSync(path.join(out, caseId + '.json'), JSON.stringify({
            present, split, viewport, browser, manifest: fixture.manifest, prepared: arm.prepared,
            events: arm.events, inputs: arm.inputs, errors, error,
          }));
          check(caseId + ' first Roamer visit', !error && !errors.length, error || 'physical step and actual Patch time advanced');
        });
      }
      check(label + ' matched first-visit preparation', hashes[0] && hashes[0] === hashes[1], JSON.stringify(hashes));
    }
  } else if (process.env.EP_STAGE_B_CASE === 'pending') {
    assert.ok(recipe === 'MR' || recipe === 'RM', 'pending case needs two claimed worlds');
    const requested = process.env.EP_STAGE_B_PENDING_ARM;
    const armName = ({ from, selection, reload, switchFirst }) => [from, selection, reload ? 'reload' : 'continue'].join('-') + (switchFirst ? '-switchfirst' : '');
    const choices = ['M', 'R'].flatMap(from => ['hold', 'switch'].flatMap(selection =>
      [false, true].map(reload => ({ from, selection, reload }))).concat([{ from, selection: 'switch', reload: true, switchFirst: true }]))
      .filter(arm => !requested || armName(arm) === requested);
    assert.ok(choices.length, 'unknown pending arm: ' + requested);
    for (const options of choices) {
      await fresh(url, viewport, recipe, async (arm, fixture, browser, errors) => {
        const caseId = label + '-' + armName(options);
        let error = null;
        try { await pendingArm(arm, fixture, options); }
        catch (failure) { error = failure.message; }
        fs.writeFileSync(path.join(out, caseId + '.json'), JSON.stringify({
          options, recipe, viewport, browser, manifest: fixture.manifest,
          events: arm.events, inputs: arm.inputs, errors, error,
        }));
        check(caseId + ' pending transaction', !error && !errors.length, error || 'same external window completed');
      });
    }
  } else if (process.env.EP_STAGE_B_CASE === 'hold') {
    await fresh(url, viewport, recipe, async (arm, fixture, browser, errors) => {
      let error = null;
      try { await arm.runningHold('slot1'); }
      catch (failure) { error = failure.message; }
      const record = { recipe, viewport, browser, manifest: fixture.manifest, events: arm.events, errors, error };
      fs.writeFileSync(path.join(out, label + '-hold.json'), JSON.stringify(record));
      const count = arm.events.filter(event => event.kind === 'held-frame').length;
      check('running frame and real save hold', !error && !errors.length, error || count + ' held frames');
    });
  } else {
    const pair = await Promise.allSettled(['a', 'b'].map(twin => fresh(url, viewport, recipe,
      (arm, fixture, browser, errors) => repeatArm(arm, fixture, browser, errors, out, label + '-' + twin, log))));
    for (const result of pair) if (result.status === 'rejected') {
      check(label + ' fresh browser setup', false, String(result.reason));
    }
    if (pair.some(result => result.status === 'rejected')) return { passed: 0, failed: checks.length };
    const [left, right] = pair.map(result => result.value);
    for (const row of [left, right]) {
      check(row.label + ' transaction oracle and exposures', !row.findings.length && !row.errors.length,
        JSON.stringify(row.findings.concat(row.errors)));
    }
    let difference = null;
    try {
      assert.equal(left.fixtureSha256, right.fixtureSha256, 'fixture bytes differ');
      compareSchedules(left.inputs, right.inputs);
      assert.equal(left.points.length, horizons.length, 'left checkpoints incomplete');
      assert.equal(right.points.length, horizons.length, 'right checkpoints incomplete');
      for (let i = 0; i < horizons.length; i++) {
        const { graphPath: l, ...a } = left.points[i];
        const { graphPath: r, ...b } = right.points[i];
        if (a.stateHash !== b.stateHash) {
          const read = filename => JSON.parse(gunzipSync(fs.readFileSync(filename)));
          throw new Error('state diverged at ' + horizons[i] + ' at ' + firstDifference(read(l), read(r)));
        }
        const mismatch = firstDifference(a, b);
        if (mismatch) throw new Error('checkpoint envelope diverged at ' + horizons[i] + ' at ' + mismatch);
      }
      const comparable = event => {
        const { at, sequence, ...values } = event;
        return values;
      };
      difference = firstDifference(left.events.filter(event => event.kind === 'attempt').map(comparable),
        right.events.filter(event => event.kind === 'attempt').map(comparable));
    } catch (error) {
      difference = error.message;
    }
    check(label + ' independently opened browser twins', difference === null, difference || '0/48/480 state, RNG and manual attempts match');
  }
  return { passed: checks.filter(Boolean).length, failed: checks.filter(value => !value).length };
};
