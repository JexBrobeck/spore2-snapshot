// LAYOUT-SHELL-002 — the L-09 "every eligible strip icon, in order" control.
//
// Runs the real tests/v_l09.js against the PRE-FIX focus chain: frame.js is served back through a Playwright route with
// the single line `...strip,` replaced by the line it replaced, `strip.find(canFocus),`. No file on disk, in the
// worktree or in the branch is modified, and the only page load that sees the patch is the one this control reloads.
//
// The suites' own cases do the judging. At 1400x850 the obstacle icons are visible, so L-09-05/06/07 must go red here
// and green on the branch; at 430 the strip lives inside the World tray, so the documented destination is the top line
// and the control only shows that the cases still run against the patched chain.
//
//   W=1400 H=850 "$FREEBUFF_BUN" tests/serve.js tests/evidence/layout-shell-002/l09-prefix.cjs
//   SUITE=<another copy> selects a different copy of the suite.
const fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT ? path.resolve(process.env.ROOT) : path.resolve(__dirname, '../../..');
const SUITE = process.env.SUITE || path.join(ROOT, 'tests/v_l09.js');

module.exports = async (page, log) => {
  let served = 0, oldLine = null;
  await page.route(/\/frame\.js(\?|$)/, async route => {
    const body = fs.readFileSync(path.join(ROOT, 'frame.js'), 'utf8');
    const patched = body.replace(/^([ \t]*)\.\.\.strip,.*$/m, '$1strip.find(canFocus),');
    if (patched === body) throw new Error('the candidate line was not found: the control cannot be installed');
    oldLine = (patched.match(/^[ \t]*strip\.find\(canFocus\).*$/m) || ['?'])[0].trim();
    served++;
    await route.fulfill({ status: 200, contentType: 'text/javascript', body: patched });
  });
  await page.reload();
  const res = await require(SUITE)(page, log);
  log('control: frame.js was served with the pre-fix candidate list on ' + served + ' request' + (served === 1 ? '' : 's') +
    ' — ' + oldLine + ' — so a pass of L-09-05/06/07 here would mean those cases do not bite');
  if (!served) { log('control: the patch was never served, so nothing ran against the pre-fix chain'); return { passed: res.passed, failed: res.failed + 1 }; }
  return res;
};
