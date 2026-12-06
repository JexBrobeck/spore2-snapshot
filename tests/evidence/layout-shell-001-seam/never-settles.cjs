'use strict';
// AUD-D220-F01 negative control — a camera that never settles must not let the S1 seam suite report a pass.
//
// Run it by name, through the normal page runner:
//
//   W=430  H=932  "$FREEBUFF_BUN" tests/serve.js tests/evidence/layout-shell-001-seam/never-settles.cjs
//   W=1400 H=850  "$FREEBUFF_BUN" tests/serve.js tests/evidence/layout-shell-001-seam/never-settles.cjs
//
// What it does, and why it changes no file: the map camera's own completion signal is `const camMoving` in render.js.
// This control serves render.js back with that line replaced by `const camMoving = () => true;` through a Playwright
// route, then reloads, so the page runs exactly the shipped code except that its camera always reports "still flying".
// The working tree, the served files on disk and the product are untouched; only this page load sees the patched signal.
//
// It proves the signal is in effect before running anything — the camera is at rest (z === tz, cx === tcx, cy === tcy)
// and camMoving() still answers true — then runs tests/s1_seam.js under it. Expected verdict: S1-03 and S1-04 fail their
// setup ("the camera had still not settled after 4000 ms") and the run exits 1. Run the same control with SUITE pointing
// at a pre-F01 copy of the suite and those two cases PASS, which is what the control has to discriminate against:
//
//   git show 4ca9c8b:tests/s1_seam.js > /tmp/s1_pre_f01.js
//   W=430 H=932 SUITE=/tmp/s1_pre_f01.js "$FREEBUFF_BUN" tests/serve.js tests/evidence/layout-shell-001-seam/never-settles.cjs
//
// SUITE takes a path; ROOT defaults to this file's worktree (useful only when the checkout lives elsewhere).
const fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT || path.resolve(__dirname, '../../..');

module.exports = async (page, log) => {
  const src = fs.readFileSync(path.join(ROOT, 'render.js'), 'utf8');
  const RE = /^[ \t]*const camMoving = \(\) =>.*$/m;
  if (!RE.test(src)) throw new Error('control: `const camMoving = () =>` was not found in render.js');

  await page.route('**/render.js', async route => {
    const r = await route.fetch();
    const body = await r.text();
    const patched = body.replace(RE, '  const camMoving = () => true; /* AUD-D220-F01 negative control */');
    if (patched === body) throw new Error('control: the served render.js was not patched');
    await route.fulfill({ status: 200, contentType: 'text/javascript', body: patched });
  });
  await page.reload();

  await new Promise(r => setTimeout(r, 6000));
  const armed = await page.evaluate(() => {
    const c = window.__cam || {};
    const atRest = Math.abs(c.tz - c.z) < 1e-6 && Math.abs(c.tcy - c.cy) < 1e-6 && Math.abs(c.tcx - c.cx) < 1e-6;
    let moving = null; try { moving = !!camMoving(); } catch (e) { moving = 'unreachable'; }
    return { atRest, moving, tz: c.tz, z: c.z };
  });
  log('control: camMoving() on a camera at rest = ' + JSON.stringify(armed));
  if (!armed.atRest || armed.moving !== true) throw new Error('control: the forced never-settling signal is not in effect');

  const suite = require(process.env.SUITE || path.join(ROOT, 'tests', 's1_seam.js'));
  const out = await suite(page, log);
  log('control verdict: ' + JSON.stringify(out) + ' — ' +
    (out.failed > 0 ? 'the suite cannot report a pass' : 'THE SUITE PASSED, the settle wait is not enforced'));
  return out;
};
