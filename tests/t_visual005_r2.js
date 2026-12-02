// VISUAL-005 r2 static contract checks (Node, no browser): the interface files still contain the corrections they
// claim, and none of the simulation, scheduler, save or renderer files were involved. This is a guard against silent
// regressions in the source; the behavioural checks live in tests/v_visual005_r2.js (needs Playwright).
//   node tests/t_visual005_r2.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const check = (n, ok, x) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${x !== undefined ? ' — ' + x : ''}`); };

const frame = read('frame.js'), view = read('view.js'), css = read('frame.css');

check('frame.js reads every real suspension condition', /__saveHold/.test(frame) && /VIEW_PAUSE/.test(frame) && /requested/.test(frame), 'save hold, view pause, requested');
check('frame.js states requested, manual and view suspension separately', /reasons\.push\('by you'\)/.test(frame) && /viewSuspend/.test(frame));
check('frame.js reads the armed tool from the whole document', /querySelectorAll\('\[data-tool\]\[aria-pressed="true"\]'\)/.test(frame), 'includes tools outside #tools');
check('frame.js describes target requirements per tool', /pick a tile, then tap where it goes/.test(frame) && /tap a settlement/.test(frame));
check('Escape disarms before it closes a panel', /const b = armedBtn\(\);\s*\n\s*if \(b\) \{ ev\.preventDefault\(\); b\.click\(\); paintArm\(\); return; \}/.test(frame));
check('The panel is named by its title element', /aria-labelledby', 'sheet-title'/.test(frame) && /sheetTitle\.id = 'sheet-title'/.test(frame));
check('Panel focus is moved in and restored out', /sheet\.focus\(\{ preventScroll: true \}\)/.test(frame) && /back\.focus\(\{ preventScroll: true \}\)/.test(frame));
check('frame.js exposes read-only diagnostics for the UI state', /window\.__atlasState/.test(frame) && /window\.__atlasArm/.test(frame));
check('No document-wide attribute observer remains', !/MutationObserver\(paintArm\)\.observe\(document\.body/.test(frame));

check('view.js builds travel crumbs as buttons', /button type="button" class="cr-btn"/.test(view) && !/<a data-cr=/.test(view));
check('Crumbs carry travel names and a current page', /aria-label="Travel to/.test(view) && /aria-current="page"/.test(view));
check('Keyboard travel keeps focus on the trail', /ev\.detail === 0/.test(view) && /again\.focus/.test(view));
check('Selection is distinguished from travel', /cr-sel/.test(view) && /selected/.test(view));

check('The rail wraps on phones instead of hiding state', /\.fr-atlas-mm \{ font-size: 9\.5px; white-space: normal; \}/.test(css) && !/\.fr-atlas-mm \{ display: none/.test(css));
check('Phone crumbs stay one scrollable line', /\.fr-crumbs \{ max-width: calc\(100vw - 24px\); white-space: nowrap; overflow-x: auto/.test(css));
check('Crumb buttons are sized for touch on phones', /\.fr-crumbs \.cr-btn \{ min-height: 30px/.test(css));
check('The armed notice sits with the clock, not over the map', /mid\.appendChild\(arm\)/.test(frame));
check('Reduced motion is honoured for the new chrome', /prefers-reduced-motion: reduce\) \{ \.fr-arm/.test(css));

check('The trail is a named navigation landmark', /setAttribute\('role', 'navigation'\)/.test(view) && /'Location trail'/.test(view));
check('Two-stage tools state that cancelling does not undo a committed effect', /TWO_STAGE/.test(frame) && /cannot undo a ' \+ stage/.test(frame) && /twoStage/.test(frame));
check('A brief save hold is watched between rail beats', /setInterval\(\(\) => \{ const h = !!window\.__saveHold;/.test(frame), 'save-hold watch');
check('The r3 page test uses a real 2-D intersection with both controls', (() => { const t = require('fs').readFileSync(require('path').join(ROOT, 'tests/v_visual005_r3.js'), 'utf8'); return /a\.l < b\.r/.test(t) && /positive/.test(t) && /negative/.test(t) && /setViewportSize/.test(t); })());

const untouched = ['sim.js', 'clock.js', 'loop.js', 'saves.js', 'render.js', 'view3d.js'];
const status = require('child_process').execSync('git status --porcelain', { cwd: ROOT, encoding: 'utf8' });
check('No simulation, clock, save or renderer file is modified', untouched.every(f => !new RegExp('^\\s*[MA]\\s+' + f + '$', 'm').test(status)), status.trim().split('\n').map(l => l.slice(3)).join(', '));

console.log(`${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
