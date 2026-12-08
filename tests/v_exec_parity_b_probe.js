'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { hashRecord, sha256 } = require('./exec-parity-record.js');
const { installGoalsProbe, installLoopProbe, installSavesProbe } = require('./exec-parity-b-browser.js');

async function loadMature(page) {
  return page.evaluate(async () => {
    const play = document.getElementById('play');
    const pause = () => { if (play.getAttribute('aria-pressed') === 'true') play.click(); };
    const welcome = document.getElementById('welcome');
    if (welcome && !welcome.hidden) document.getElementById('welcomeok').click();
    pause();
    const fixture = await fetch('/tests/fixtures/mature.s2w.txt').then(response => response.text());
    Saves.apply(await Saves.open(fixture), 'Stage B probe smoke');
    Goals.setOn(false);
    pause();
    return __test.sys().system.bodies.map((body, slot) => ({
      id: 'smoke-' + slot, name: body.name, seed: body.planet?.p.seed ?? null,
    }));
  });
}

const terminal = page => page.evaluate(() => {
  const initialHash = Saves.hash(Saves.snapshot());
  const returned = __test.step();
  const after = __test.sys();
  return { returned, initialHash, time: after.system.t, bank: after.bank, current: after.cur, preview: after.sel,
    hash: Saves.hash(Saves.snapshot()), planets: after.system.bodies.map(body =>
      body.planet ? { step: body.planet.step_, rng: Array.from(body.planet.rs) } : null) };
});

module.exports = async function probeSmoke(control, log) {
  const executablePath = process.env.CHROME_PATH;
  const args = process.env.CHROME_ARGS?.split(/\s+/);
  const browser = await chromium.launch({ executablePath, args });
  try {
    const viewport = control.viewportSize();
    const probe = await browser.newPage({ viewport, hasTouch: true, isMobile: viewport.width < 700, deviceScaleFactor: 2 });
    const errors = [];
    probe.on('pageerror', error => errors.push(String(error)));
    await probe.route(/fonts\.(googleapis|gstatic)/, route => route.abort());
    const source = fs.readFileSync(path.join(__dirname, '..', 'loop.js'));
    await installLoopProbe(probe, sha256(source));
    const goals = fs.readFileSync(path.join(__dirname, '..', 'goals.js'));
    await installGoalsProbe(probe, sha256(goals));
    const saves = fs.readFileSync(path.join(__dirname, '..', 'saves.js'));
    await installSavesProbe(probe, sha256(saves));
    await probe.goto(control.url());
    await probe.waitForFunction(() => window.__execParityB && window.__test);
    const manifest = await loadMature(control);
    assert.deepEqual(await loadMature(probe), manifest);
    await probe.evaluate(bodies => {
      __execParityB.configure(bodies);
      __execParityB.bindTransaction('probe-smoke-1');
    }, manifest);
    const captured = await probe.evaluate(() => {
      const view = new Uint8Array([1, 2, 3]);
      const root = { sparse: [, undefined], zero: -0, a: view, b: view.subarray(1) };
      const graph = __execParityB.capture(root);
      view[0] = 9;
      return graph;
    });
    const { capture } = require('./exec-parity-record.js');
    const view = new Uint8Array([1, 2, 3]);
    assert.equal(hashRecord(captured),
      hashRecord(capture({ sparse: [, undefined], zero: -0, a: view, b: view.subarray(1) })));
    log('PASS browser graph encoder matches the detached Stage A encoder');
    const unprobed = await terminal(control);
    assert.deepEqual(await terminal(probe), unprobed);
    await probe.waitForFunction(() => __execParityB.readEvents().some(event => event.kind === 'goals-interval'));
    const events = await probe.evaluate(() => __execParityB.readEvents());
    const attempts = events.filter(event => event.kind === 'attempt');
    assert.equal(attempts.length, 1);
    const [event] = attempts;
    assert.equal(event.kind, 'attempt');
    assert.equal(event.source, 'manual');
    assert.equal(event.transaction, 'probe-smoke-1');
    assert.equal(event.returned, unprobed.returned);
    assert.deepEqual(event.after.bodies.map(body => body.step), unprobed.planets.map(planet => planet?.step ?? null));
    assert.deepEqual(errors, []);
    log('PASS fresh probed and unprobed browsers match after one attributed manual attempt');
    assert.ok(events.some(event => event.kind === 'goals-check' && !event.enabled));
    assert.ok(!events.some(event => ['goals-evaluate', 'goals-grant'].includes(event.kind)));
    log('PASS real interval reached the disabled goals guard without evaluating or granting');
    const manualSave = await probe.evaluate(async () => {
      const saved = await Saves.saveTo('slot1');
      return { saved, verified: window.__lastRoundTrip?.ok, events: __execParityB.readEvents() };
    });
    assert.ok(manualSave.saved && manualSave.verified);
    const request = manualSave.events.find(event => event.kind === 'save-request' && event.slot === 'slot1');
    const phases = manualSave.events.filter(event => event.id === request?.id && event.slot === 'slot1');
    assert.deepEqual(phases.map(event => event.kind),
      ['save-request', 'save-hold-start', 'save-capture', 'save-hold-end', 'save-commit']);
    log('PASS paused manual save phases retain their request identity through verified commit');
    return { passed: 4, failed: 0 };
  } finally {
    await browser.close();
  }
};
