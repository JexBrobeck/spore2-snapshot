/* Why t_herds, t_knowhow and t_towns disagree with their stored reference hash.
 *
 * Kept with the evidence (audit of b11e7f9), on the same footing as tests/cal/select.js: the baseline records this
 * result, and the experiment that produced it is here so the cause can be re-checked without rerunning three suites.
 *
 * Run from the game directory. It needs nothing outside the checkout (no NODE_PATH, no installed packages):
 *   node tests/cal/fate_hash_cause.js
 *
 * It grows the mature fixture 10 years with every leap switch off — the world the three suites hash — then hashes the
 * same state twice: once as it is, once with `planet.deadLines` deleted. Exits 0 only if the world without the death
 * archive hashes to the stored reference (ecec09ef88056d09) and the world with it does not.
 */
const T = require('../lib.js'), { GAME, S, Saves } = T;
const S2 = require(GAME + '/society.js');
const REFERENCE = 'ecec09ef88056d09';

const p = T.openFixture('mature.s2w.txt').cur; p.sliced = false;
S.OFF.herds = true; S2.OFF.hunt = true; S.Planet.OFF_NEED = true; S.Planet.OFF_SPLIT = true; S.Planet.OFF_TOWNS = true; S.Planet.OFF_SPREAD = true;
require(GAME + '/diplomacy.js').OFF.all = true; require(GAME + '/tellings.js').OFF.all = true;
S.Planet.OFF_TONGUE = true; S.Planet.OFF_NAMES = true; require(GAME + '/works.js').OFF.shape = true;
p.runYears(10);

/* The suites' own strip(): the snapshot minus the three fields they delete before hashing. */
const strip = () => { const s = p.snapshot(); delete s.ledger; delete s.stageMs; delete s.cutoff; return Saves.hash({ x: s }); };
const full = strip();

const A = p.deadLines;
console.log('archive present:', !!A, A ? { chain: A.chain.length, shape: A.shape.length, deathsTotal: A.deathsTotal, dropped: A.dropped, tombDropped: A.tombDropped, tombLen: A.tomb.len } : null);

const keep = p.deadLines; delete p.deadLines;
const without = strip();
p.deadLines = keep; /* put the archive field back; the fixture itself stays grown by the ten years above */

console.log('with archive   :', full);
console.log('without archive:', without);
console.log('reference      :', REFERENCE);
const explains = without === REFERENCE && full !== without;
console.log('archive alone explains it:', explains);
console.log(explains ? 'CAUSE CONFIRMED: the death archive is the only difference between the measured and stored reference worlds.'
                     : 'CAUSE NOT CONFIRMED: the death archive does not account for the mismatch; do not re-cut the reference.');
process.exitCode = explains ? 0 : 1;
