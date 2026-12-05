const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { check, num, done, GAME } = require('./lib.js');
const { Planet } = require(path.join(GAME, 'sim.js'));
const Demog = require(path.join(GAME, 'demog.js'));
const Ledger = require(path.join(GAME, 'ledger.js'));
const Memory = require(path.join(GAME, 'memory.js'));

const boats = fs.readFileSync(path.join(GAME, 'boats.js'), 'utf8');
const expose = boats.replace('const api = { OFF,', 'const api = { colonize, OFF,');
if (expose === boats) throw new Error('Could not expose private landing function for the fixture');

function landing({ enabled, natives = 70, unsettled = 0, offTowns = false, defect = false }) {
  const draws = [];
  const values = [0.13, 0.02, 0.1, 0.8, 0.51, 0.71];
  const W = 40, H = 5;
  const from = { id: 1, sp: 1, k: 2 * W + 8, name: 'Haven', res: natives, size: natives };
  const collision = { id: 2, k: 2 * W + 25, name: 'New Haven' };
  const destination = 2 * W + 14;
  const elev = new Float32Array(W * H);
  elev[from.k] = elev[destination] = 1;
  const id = new Int32Array(W * H);
  id[from.k] = 1;
  id[destination] = 2;
  const sp = {
    id: 1, land: true, name: 'Test', log: [], skills: { tools: 1, industry: 1 },
    boat: { form: 4, len: 90, sail: 1, oars: 1, power: 1, outrig: 0, twin: 1, nav: 1 },
    dem: { U: unsettled }, cover: new Float32Array(W * H),
  };
  const p = Object.assign(Object.create(Planet.prototype), {
    W, H, elev, year: 10, geoYears: 0, _stId: 2,
    rand() {
      const caller = new Error().stack.split('\n')[2].trim().split(' (')[0];
      const value = values[draws.length];
      if (value === undefined) throw new Error('Unexpected landing draw');
      draws.push([caller, value]);
      return value;
    },
  });
  const towns = [from, collision];
  const context = {
    Ledger, Memory, module: { exports: {} }, Persons: { castOf: () => [] },
    Demog: defect ? { ...Demog, fund(...args) { p.rand(); return Demog.fund(...args); } } : Demog,
  };
  vm.runInNewContext(expose, context, { filename: 'boats.js' });
  const old = [Planet.DEMOG, Planet.OFF_TOWNS];
  Planet.DEMOG = enabled;
  Planet.OFF_TOWNS = offTowns;
  try { context.module.exports.colonize(p, sp, [from], towns, id, {}, false); }
  finally { [Planet.DEMOG, Planet.OFF_TOWNS] = old; }
  return { draws, from, colony: towns[2], dem: sp.dem, cover: sp.cover[destination], ledger: p.ledger?.e };
}

const legacy = landing({ enabled: false });
const native = landing({ enabled: true });
const reserve = landing({ enabled: true, natives: 69, unsettled: 35 });
const refused = landing({ enabled: true, natives: 69, unsettled: 34 });
const offTowns = landing({ enabled: true, offTowns: true });
const defect = landing({ enabled: true, defect: true });
const sameTrace = (a, b) => JSON.stringify(a.draws) === JSON.stringify(b.draws);
check('Landing traversed source, survival and a naming collision', legacy.colony && legacy.draws.length === 5);
check('All landing outcomes preserve the disabled RNG trace',
  [native, reserve, refused, offTowns].every(result => sameTrace(legacy, result)));
check('Negative control detects an extra draw after naming', !sameTrace(legacy, defect));
check('Donor pays 35 native people and keeps 35', native.from.res === 35 && native.colony?.res === 35 && native.dem.U === 0);
check('Unsettled fallback pays when donor is below 2F', reserve.from.res === 69 && reserve.colony?.res === 35 && reserve.dem.U === 0);
check('Unaffordable landing only records refusal',
  !refused.colony && refused.from.res === 69 && refused.dem.U === 34 && refused.cover === 0 &&
  refused.dem.refused === 1 && refused.ledger?.some(entry => entry.k === 'founding-refused'));
check('OFF_TOWNS bypass matches legacy landing', JSON.stringify(offTowns) === JSON.stringify(legacy));
num('landingRng', Object.fromEntries(Object.entries({ legacy, native, reserve, refused, offTowns, defect })
  .map(([name, result]) => [name, result.draws])));
done();
