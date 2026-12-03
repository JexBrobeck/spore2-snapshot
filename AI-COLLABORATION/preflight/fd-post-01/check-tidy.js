/* FD-POST-01 preflight — the auditor's table, run against the shipped tidy source.
 *
 * Plain JavaScript only: no browser, no server, no simulation. The formatter is extracted from
 * frontdoor.js and called directly, so this tests the text that ships rather than a copy of it.
 * If the source shape changes so that the formatter can no longer be extracted, this exits non-zero
 * instead of passing on an empty set.
 *
 * Run from the game folder:  node AI-COLLABORATION/preflight/fd-post-01/check-tidy.js
 * (This machine has no Node; the Frebuff-bundled Bun runs the same file unchanged.)
 */
'use strict';
const fs = require('fs'), path = require('path');
const GAME = path.resolve(process.env.GAME || path.join(__dirname, '..', '..', '..'));   /* GAME=<dir> reads another copy, as tests/lib.js does */

function loadTidy() {
  const file = path.join(GAME, 'frontdoor.js');
  const src = fs.readFileSync(file, 'utf8');
  const OPEN = 'const tidy = ', CLOSE = 'window.__tidy = tidy;';
  const from = src.indexOf(OPEN), to = src.indexOf(CLOSE);
  if (from < 0 || to < 0 || to <= from) throw new Error('tidy not found in frontdoor.js; update this extraction with the source');
  const stmt = src.slice(from, to).trim();   /* the whole declaration, trailing comment included */
  const tidy = new Function(stmt + '\nreturn tidy;')();
  if (typeof tidy !== 'function') throw new Error('extracted tidy is not a function');
  return tidy;
}

const tidy = loadTidy();
let pass = 0, fail = 0;
function check(name, input, expected) {
  const measured = tidy(input);
  const ok = measured === expected;
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} — input ${JSON.stringify(input)} expected ${JSON.stringify(expected)}, measured ${JSON.stringify(measured)}`);
}

console.log('FD-POST-01 — lowercase "built a <plural>" (auditor table)');
check('capitalised, sentence start', 'Built a storage pits', 'Built storage pits');
check('lowercase, after a town', 'Hykormar built a storage pits', 'Hykormar built storage pits');
check('capitalised harbour untouched', 'Built a harbour', 'Built a harbour');
check('lowercase harbour untouched', 'Hykormar built a harbour', 'Hykormar built a harbour');

console.log('\nNegative controls beyond the table');
check('singular is not a plural', 'Built a granary', 'Built a granary');
check('a plural second word is required', 'They built a harbour wall', 'They built a harbour wall');
check('no article is left behind', 'They built a stone walls', 'They built stone walls');
check('null reads as empty', null, '');

console.log('\nNeighbouring tidy rules (targeted regression: same formatter, untouched rules)');
check('duplicate place prefix', 'Galkora: Galkora: Imisa', 'Galkora: Imisa');
check('one year, not one years', 'grown in 1 years', 'grown in 1 year');
check('town name capitalised', 'Gripper galkorholm grew into a village', 'Galkorholm grew into a village');
check('species aside removed', 'Gripper (land omnivore) Drator grew into a village', 'Drator grew into a village');
check('idea of their own', 'Galkora an idea of their own took hold', 'The Galkora had an idea of their own');

console.log(`\n${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
