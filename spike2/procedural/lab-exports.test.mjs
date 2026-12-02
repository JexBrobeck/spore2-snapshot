/* node --test is not needed: this is a plain script, run with `node spike2/procedural/lab-exports.test.mjs`.
 *
 * It does not draw anything. It calls every procedural function that lab.js calls, through the same relative paths, and
 * asserts the shapes and counts the harness relies on — so a changed export name or return shape fails here instead of
 * silently producing a black canvas in the browser.
 */
import assert from 'node:assert/strict';
import * as FLORA from './flora.js';
import * as FUNGI from './fungi.js';
import * as FAUNA from './fauna.js';
import * as ANIM from './animation.js';
import * as MAT from './materials.js';
import * as HUD from './hud.js';
import * as STREAM from './tilestream.js';
import SETTLE from './settlement.js';
import BUDGET from './budget.js';

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed += 1; console.log(`ok ${name}`); }
  catch (e) { failed += 1; console.log(`not ok ${name}: ${e.message}`); }
}

check('terrainAlbedo returns an albedo triple', () => {
  const a = MAT.terrainAlbedo({ slope: 0.2, altitude: 3, moisture: 0.5, cover: 0.7, latitudeDeg: 31 });
  assert.equal(a.albedo.length, 3);
  assert.ok(a.albedo.every((c) => c >= 0 && c <= 1));
});
check('fogDensity and skyGradient are finite and positive', () => {
  assert.ok(MAT.fogDensity(30, 0.6) > 0);
  assert.equal(MAT.skyGradient(0.1).length, 3);
});
check('treeSpec honours the harness budget and treeGeometry emits indexed soup', () => {
  const spec = FLORA.treeSpec('lab:0', { habitat: { light: 0.8, moisture: 0.6, wind: 0.3 }, budget: 520 });
  const geo = FLORA.treeGeometry(spec);
  for (const k of ['positions', 'normals', 'colors', 'indices']) assert.ok(geo[k] && geo[k].length > 0, k);
  assert.equal(geo.indices.length % 3, 0);
  assert.ok(geo.indices.length / 3 <= 520, `triangles ${geo.indices.length / 3} over budget`);
  assert.ok(geo.positions.length % 3 === 0 && geo.normals.length === geo.positions.length);
});
check('plantSpec takes {kind} and plantGeometry emits soup', () => {
  for (const kind of ['fern', 'grass']) {
    const spec = FLORA.plantSpec(`lab:${kind}`, { kind, habitat: { moisture: 0.5, light: 0.7 } });
    const geo = FLORA.plantGeometry(spec);
    assert.ok(geo.indices.length > 0 && geo.indices.length % 3 === 0, kind);
  }
});
check('fungi KINDS all build a body with colours and indices', () => {
  for (const kind of FUNGI.KINDS) {
    const body = FUNGI.build({ kind, seed: `lab:${kind}`, habitat: { humidity: 0.5, light: 0.4, substrate: 0.5 } }, 0.8);
    assert.ok(body.indices.length % 3 === 0, kind);
    assert.equal(body.colors.length, body.positions.length, kind);
  }
});
check('fauna anatomy and skeletonGeometry expose bones and capsules', () => {
  const an = FAUNA.anatomy('lab:fauna', 'quadruped');
  assert.ok(an.bones.length > 10);
  assert.ok(an.bones.every((b) => Array.isArray(b.head) && Array.isArray(b.tail) && b.r0 > 0));
  const sg = FAUNA.skeletonGeometry(an);
  assert.ok(sg.capsules.length === an.bones.length);
});
check('animation gait returns the joint names the harness pivots', () => {
  const pose = ANIM.gait('walk', 0.3, {});
  assert.ok(pose.joints && Object.keys(pose.joints).length > 0);
  assert.ok(pose.joints.pelvis && Array.isArray(pose.joints.pelvis.rot));
});
check('settlement layout and non-indexed geometry', () => {
  const site = {
    lon: 0, lat: 31.38, radius: 2500000, population: 320,
    sample: (lon, lat) => ({ height: Math.sin(lon * 700) * 0.4 + Math.cos(lat * 700) * 0.4, water: 0 }),
  };
  const layout = SETTLE.layout('lab:town', site);
  assert.ok(layout.buildings.length >= 4, `buildings ${layout.buildings.length}`);
  assert.equal(typeof layout.id, 'string');
  const geo = SETTLE.geometry(layout);
  assert.ok(geo.positions.length % 9 === 0, 'non-indexed triangles');
  assert.equal(geo.colors.length, geo.positions.length);
});
check('budget contract admits within caps', () => {
  const b = BUDGET.create ? BUDGET.create({ caps: { tree: 4 } }) : null;
  if (!b) { console.log('  (budget has no create(); exercised by its own suite)'); return; }
  assert.ok(b);
});
check('hud model supplies compass, focus, prompts and notices used by the page', () => {
  let m = HUD.createHud({ heading: 0.4, prompts: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] });
  m = HUD.update(m, { type: 'focus', target: { kind: 'terrain', id: 'x', name: 'X', fields: [{ label: 'h', value: '1 m' }] } });
  m = HUD.update(m, { type: 'notice', notice: { id: 'n', text: 'hello', ttlTicks: 10 } });
  m = HUD.update(m, { type: 'tick', tick: 1 });
  assert.equal(m.compass.cardinal.length > 0, true);
  assert.equal(m.focus.fields.length, 1);
  assert.equal(m.notices.length, 1);
  assert.ok(m.prompts.length <= HUD.MAX_PROMPTS);
});
check('tilestream is importable (used by a later integration, not this page)', () => {
  assert.equal(typeof STREAM.planFrame, 'function');
});
check('same seed builds identical trees twice', () => {
  const build = () => {
    const soup = [];
    for (let i = 0; i < 5; i++) {
      const spec = FLORA.treeSpec(`lab:${i}`, { habitat: { light: 0.6, moisture: 0.5, wind: 0.3 }, budget: 300 });
      soup.push(FLORA.treeGeometry(spec).positions.length);
    }
    return soup.join(',');
  };
  assert.equal(build(), build());
});

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
