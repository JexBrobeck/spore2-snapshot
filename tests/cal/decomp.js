// Build 108, spec 6.2: decompose the war rate. wars/year = eligible pairs × checks per pair per year ×
// P(declare|check) × (1 − blocked). Runs the same fixture, seed and calendar years at two paces and reports
// each factor, plus the grievance stock the declarations are drawn from.
//   node tests/cal/decomp.js --fixture=realms --seed=4 --years=100
const path = require('path');
const T = require(path.join(__dirname, '..', 'lib.js'));
const { openFixture, S } = T;
const Lg = require(path.join(T.GAME, 'ledger.js'));
const D = require(path.join(T.GAME, 'diplomacy.js'));
const args = {};
for (const a of process.argv.slice(2)) { const m = a.match(/^--([^=]+)(?:=(.*))?$/); if (m) args[m[1]] = m[2] === undefined ? true : (isNaN(+m[2]) ? m[2] : +m[2]); }
const FIX = args.fixture || 'realms', SEED = +args.seed || 4, YEARS = +args.years || 100;

const run = pace => {
  const f = openFixture(FIX + '.s2w.txt'), p = f.cur;
  p.sliced = false; p.p.geo = pace;
  const r = new S.Planet(Object.assign({}, S.DEFAULTS, { seed: SEED })); p.rs = r.rs.slice();
  const y0 = p.year, n0 = p.ledger ? p.ledger.n : 0, t0 = Date.now();
  while (p.year < y0 + YEARS) p.step();
  p.flushYear();
  const L = Lg.entries(p).filter(e => e.id > n0), c = k => L.filter(e => e.k === k).length;
  /* the grievance book: what the war decisions are drawn from */
  const G = D.book(p).g || {};
  let gsum = 0, gpairs = 0, gmax = 0;
  for (const k of Object.keys(G)) { const v = G[k].reduce((t, x) => t + x.w, 0); if (v > 0) { gsum += v; gpairs++; gmax = Math.max(gmax, v); } }
  /* eligible pairs: realms with a town whose seat is within reach of another realm's town */
  const realms = p.realms || [], st = p.settlements || [];
  let pairs = 0;
  for (let i = 0; i < realms.length; i++) for (let j = i + 1; j < realms.length; j++) {
    const a = realms[i], b = realms[j];
    const A = st.find(s => s.id === a.seat) || st.find(s => s.realm === a.id), B = st.find(s => s.id === b.seat) || st.find(s => s.realm === b.id);
    if (!A || !B) continue;
    const di = Math.abs((A.k % p.W) - (B.k % p.W));
    if (Math.hypot(Math.min(di, p.W - di), ((A.k / p.W) | 0) - ((B.k / p.W) | 0)) <= 10) pairs++;
  }
  const years = p.year - y0, dec = c('war') && L.filter(e => e.k === 'war' && e.d && e.d.aim).length;
  return {
    pace, years, steps: pace === 1 ? years : Math.round(years / pace), ms: Date.now() - t0,
    realms: realms.length, eligiblePairs: pairs, checks: pairs * (pace === 1 ? years : years / pace),
    declarations: dec, raids: c('raid'), conquests: c('conquest') + c('sack'), famines: c('famine'),
    grievanceStock: +gsum.toFixed(2), grievancePairs: gpairs, meanGrievance: +(gsum / Math.max(1, gpairs)).toFixed(2), maxGrievance: +gmax.toFixed(2),
    warsOpen: (p.wars || []).filter(w => !w.ended).length, hosts: (p.hosts || []).length
  };
};
const one = run(1), ten = run(10);
const per = (r, k) => +(r[k] / r.years * 100).toFixed(2);
console.log(JSON.stringify({
  fixture: FIX, seed: SEED, years: YEARS,
  pace1: one, pace10: ten,
  per100Years: { pace1: { war: per(one, 'declarations'), raid: per(one, 'raids'), conquest: per(one, 'conquests'), famine: per(one, 'famines') },
                 pace10: { war: per(ten, 'declarations'), raid: per(ten, 'raids'), conquest: per(ten, 'conquests'), famine: per(ten, 'famines') } }
}, null, 1));
