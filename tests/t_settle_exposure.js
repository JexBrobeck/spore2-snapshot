const path = require('node:path');
const { check, num, done, GAME, openFixture } = require('./lib.js');
const { Planet } = globalThis.PlanetSim;
const D = require(path.join(GAME, 'demog.js'));
const Persons = require(path.join(GAME, 'persons.js'));
const Ledger = require(path.join(GAME, 'ledger.js'));

const F = 35;
const index = people => new Map(people.map(sp => [String(sp.id), sp]));
const lineage = (id, way, U = 0) => ({
  id, name: 'Lineage ' + id, land: true, wits: 1, social: 1, share: 0.2, cFood: 1, log: [],
  skills: { shelter: {}, language: {}, ...(way === 'farmer' ? { farming: { q: 0.25 } } : {}) },
  dem: { ...D.activate(way, 0), U },
});
const town = (id, sp, k, res, guest = {}) => ({
  id, sp, k, name: 'Town ' + id, tier: 0, dem: { res, guest },
  size: res + Object.values(guest).reduce((sum, n) => sum + n, 0),
});
const population = (sp, towns) => sp.dem.U + towns.reduce((sum, t) =>
  sum + (t.sp === sp.id ? t.dem.res : t.dem.guest[sp.id] || 0), 0);
const equal = (actual, expected) => JSON.stringify(actual) === JSON.stringify(expected);
const events = (p, kind, since = 0) => (p.ledger?.e || []).filter(e => e.k === kind && e.id > since);

function territory(way) {
  const W = 60, H = 24, N = W * H;
  const p = Object.assign(Object.create(Planet.prototype), {
    W, H, N, year: 0, p: { geo: 1 }, settlements: [], species: [],
    elev: new Float32Array(N), npp: new Float32Array(N), flow: new Float32Array(N), rand: () => 0.5,
  });
  const sp = lineage(1, way, D.DEFAULTS.cohort);
  // Pottery is a production food skill and leaves the demographic way classified as forager.
  if (way === 'forager') sp.skills.pottery = { q: 0.675 };
  p.animals = [sp];
  sp.cover = new Float32Array(N);
  for (let y = 4; y <= 18; y++) {
    for (let x = 5; x <= 47; x++) {
      const k = y * W + x;
      p.elev[k] = 10;
      p.npp[k] = 1;
      sp.cover[k] = 0.5;
    }
  }
  for (const [x, cover] of [[12, 0.9], [19, 0.8], [26, 0.7], [33, 0.6]]) {
    sp.cover[11 * W + x] = cover;
  }
  return { p, sp };
}

function productive(way) {
  const { p, sp } = territory(way);
  const attempts = { eligible: 0, affordable: 0, successful: 0 };
  const targets = new Map(), transfers = [];
  let maxNativeDonor = 0, initial, firstDaughterYear;
  const fund = D.fund;
  const grow = p.growSettlements;
  p.growSettlements = function (phase, rates) {
    if (phase === 'active' && this.settlements.length) {
      maxNativeDonor = Math.max(maxNativeDonor, ...this.settlements.map(t => t.dem.res));
      const full = this.settlements.filter(t => t.target && t.size >= 0.85 * t.target)
        .sort((a, b) => b.size / b.target - a.size / a.target || a.id - b.id);
      if (full.length && this.settlements.length < 150) {
        attempts.eligible++;
        if (full[0].dem.res >= 2 * F) attempts.affordable++;
      }
    }
    grow.call(this, phase, rates);
    if (phase === 'prepare') {
      for (const t of this.settlements) {
        const values = targets.get(t.id) || new Set();
        values.add(t.target);
        targets.set(t.id, values);
      }
    }
  };
  D.fund = (dem, donor, daughter, ...args) => {
    const before = population(sp, p.settlements), natives = donor?.dem.res;
    const ok = fund(dem, donor, daughter, ...args);
    if (ok && donor) {
      attempts.successful++;
      firstDaughterYear ??= p.year;
      transfers.push({ year: p.year, donor: donor.id, natives, target: donor.target,
        debited: natives - donor.dem.res, credited: daughter.dem.res,
        pDelta: population(sp, [...p.settlements, daughter]) - before });
    }
    return ok;
  };
  try {
    for (let year = 1; year <= 24; year++) {
      p.year = year;
      p.dem = { job: year, sub: 0, span: 1 };
      for (const step of p._settlementDemography(true)) { /* production preparation, flow and founding */ }
      if (year === 1) initial = p.settlements.map(t => t.dem.res);
    }
  } finally { D.fund = fund; }
  const founded = events(p, 'founded');
  const report = { way, K: D.capacity(p, sp), initial, targets: Object.fromEntries(
    [...targets].map(([id, values]) => [id, [...values]])), maxNativeDonor, attempts, firstDaughterYear,
    laterSubyears: 24 - firstDaughterYear, final: { P: population(sp, p.settlements), U: sp.dem.U,
      natives: p.settlements.map(t => t.dem.res) }, transfers };
  check(way + ' grows naturally from one founding party and then founds ledgered daughters',
    equal(initial, [F]) && sp.dem.way === way && firstDaughterYear > 1 && report.laterSubyears >= 5 &&
    maxNativeDonor >= 2 * F && attempts.successful > 0 &&
    attempts.eligible === attempts.affordable + events(p, 'founding-refused').length &&
    attempts.affordable >= attempts.successful && founded.length === 1 + attempts.successful &&
    founded.every(e => p.settlements.some(t => e.p === sp.id && e.t === t.id)) &&
    transfers.every(t => t.natives >= 2 * F && t.debited === F && t.credited === F && t.pDelta === 0));
  num(way, report);
}

function threshold(natives, guests = 0, mutant) {
  const { p, sp } = territory('forager');
  const other = lineage(2, 'farmer');
  const donor = town(1, sp.id, 11 * p.W + 12, natives, guests ? { [other.id]: guests } : {});
  p.settlements = [donor];
  p._stId = donor.id;
  p.growSettlements('prepare');
  const before = [population(sp, p.settlements), population(other, p.settlements)];
  const fund = D.fund;
  if (mutant === 'no-debit') {
    D.fund = (dem, source, daughter, ...args) => fund(dem, structuredClone(source), daughter, ...args);
  }
  if (mutant === 'insufficient-natives' || mutant === 'guest-funded') {
    // Plant a false preflight read, then execute the funding fault on the actual stocks.
    Object.defineProperty(donor.dem, 'res', { configurable: true, get: () => 2 * F });
    D.fund = (dem, source, daughter) => {
      Object.defineProperty(source.dem, 'res', {
        configurable: true, enumerable: true, writable: true,
        value: mutant === 'guest-funded' ? natives : natives - F,
      });
      if (mutant === 'guest-funded') source.dem.guest[other.id] -= F;
      source.size -= F;
      daughter.dem = { res: F, guest: {} };
      daughter.size = F;
      return true;
    };
  }
  try { p.growSettlements('active'); } finally { D.fund = fund; }
  const daughter = p.settlements[1];
  return { natives, guests, target: donor.target, stocks: [donor.dem.res, donor.dem.guest[other.id] || 0],
    before, after: [population(sp, p.settlements), population(other, p.settlements)],
    founded: events(p, 'founded').map(e => [e.p, e.t]),
    refused: events(p, 'founding-refused').map(e => [e.p, e.t]), count: sp.dem.refused || 0,
    daughter: daughter && [daughter.id, daughter.sp, daughter.dem.res, daughter.size] };
}

function foundingControls() {
  const ok = threshold(70), denied = threshold(69), mixed = threshold(35, 35);
  const success = row => equal(row.daughter, [2, 1, F, F]) && equal(row.founded, [[1, 2]]);
  const paid = row => success(row) && equal(row.stocks, [row.natives - F, row.guests]) &&
    equal(row.before, row.after) && row.count === 0 && row.refused.length === 0;
  const refused = row => !row.daughter && !row.founded.length && row.count === 1 &&
    equal(row.refused, [[1, 1]]) && equal(row.stocks, [row.natives, row.guests]) && equal(row.before, row.after);
  check('The same production target and site refuse 69 natives and accept 70 at F=35',
    F === D.DEFAULTS.party && ok.target === denied.target && 69 >= 0.85 * denied.target && paid(ok) && refused(denied));
  check('The same target and site refuse a 70-person donor with 35 natives and 35 guests',
    mixed.target === ok.target && refused(mixed));
  const noDebit = threshold(70, 0, 'no-debit');
  const insufficient = threshold(69, 0, 'insufficient-natives');
  const guestFunded = threshold(35, 35, 'guest-funded');
  check('The clean 70-native twin passes and the missed debit creates exactly F extra people',
    paid(ok) && success(noDebit) && !paid(noDebit) && noDebit.after[0] === noDebit.before[0] + F);
  check('The clean 69-native twin refuses and the insufficient-natives mutant founds despite conservation',
    refused(denied) && success(insufficient) && !refused(insufficient) && equal(insufficient.before, insufficient.after));
  check('The clean mixed twin refuses and the guest-funded mutant rewrites F people between ancestries',
    refused(mixed) && success(guestFunded) && !refused(guestFunded) &&
    equal(guestFunded.after, [guestFunded.before[0] + F, guestFunded.before[1] - F]));
  num('threshold', { ok, denied, mixed, noDebit, insufficient, guestFunded });
}

function migration({ unmapped, mutant } = {}) {
  Planet.DEMOG = false;
  const p = openFixture('wartorn.s2w.txt').cur;
  p.flushYear();
  p.p.geo = 1;
  Planet.DEMOG = true;
  for (const sp of p.animals) sp.dem = D.activate('farmer', p.year, D.DEFAULTS.cohort);
  for (const t of p.settlements) {
    t.size = Math.round(t.size);
    t.dem = { res: t.size, guest: {} };
  }
  const { W } = p;
  const campaign = globalThis.Campaign;
  const move = D.move, add = Ledger.add, fleeShare = Persons.fleeShare, decide = Persons.OFF.decide;
  let result;
  globalThis.Campaign = {
    year(world, towns, years, long, ctx) {
      const source = towns.find(t => t.land !== false && t.size >= 100 &&
        towns.some(o => o.sp !== t.sp && o.land !== false && o.size > 0));
      const haven = towns.find(t => t.sp !== source.sp && t.land !== false && t.size > 0);
      const havenTile = Array.from({ length: 8 }, (_, i) => source.k - source.k % W + (source.k % W + i + 1) % W)
        .find(k => p.elev[k] > 0 && !towns.some(t => t.k === k));
      if (havenTile === undefined) throw new Error('No land for foreign haven in the flight radius');
      haven.k = havenTile;
      const refugee = ctx.byId.get(source.sp), host = ctx.byId.get(haven.sp);
      const pair = [refugee, host];
      refugee.dem = { ...D.activate('farmer', p.year), U: 0 };
      host.dem = { ...D.activate('forager', p.year), U: 20 };
      source.size = source.dem.res = 296;
      haven.size = haven.dem.res = 80;
      for (const t of towns) {
        t.short = 0;
        t.besieged = t !== haven;
      }
      const legacy = unmapped === 'source' ? source : unmapped === 'haven' ? haven : null;
      if (legacy) {
        delete legacy.dem;
        ctx.byId.get(legacy.sp).dem = { U: null, legacy: true };
      }
      const census = () => pair.map(sp => population(sp, towns));
      const read = () => ({
        towns: [source, haven].map(t => [t.size, t.dem?.res ?? null, t.dem?.guest[refugee.id] || 0]),
        U: pair.map(sp => sp.dem.U),
        P: legacy ? null : census(),
      });
      const beforeSack = legacy ? null : census();
      const start = world.ledger?.n || 0;
      let before, after, hidden, route;
      Persons.OFF.decide = true;
      Persons.fleeShare = (model, from, sp, why) => {
        if (from === source && why === 'sack') {
          before = read();
          if (mutant === 'allow-crossing') {
            const mapped = legacy === source ? haven : source;
            hidden = mapped.dem;
            delete mapped.dem; // Force the legacy transfer branch past the mixed-mapping guard.
          }
        }
        return fleeShare(model, from, sp, why);
      };
      Ledger.add = (model, kind, entry) => {
        if (entry.t === source.id && (kind === 'migrated' || kind === 'migration-blocked')) {
          if (hidden) (legacy === source ? haven : source).dem = hidden;
          route = kind;
          after = read();
        }
        return add(model, kind, entry);
      };
      D.move = (from, to, n) => {
        if (mutant === 'migration-as-death') return D.remove(from, n);
        const moved = move(from, to, n);
        if (mutant === 'host-ancestry') {
          delete to.dem.guest[from.sp];
          to.dem.res += n;
        }
        return moved;
      };
      ctx.conquer(haven, source, host, refugee, false, 'sack', 'fixture sack');
      const deaths = pair.map(sp => events(p, 'sack-deaths', start)
        .filter(e => e.p === sp.id && e.t === source.id).reduce((sum, e) => sum + e.d.n, 0));
      const routes = ['migrated', 'migration-blocked'].flatMap(kind => events(p, kind, start)
        .map(e => [kind, e.t, e.x, e.p ?? null, e.q ?? null, e.d?.n ?? null]));
      result = { before, after, beforeSack, afterSack: legacy ? null : census(), deaths, routes, route,
        ids: [source.id, haven.id, refugee.id, host.id], blocked: pair.map(sp => sp.dem.blocked?.sack || 0) };
      if (!legacy && !mutant) result.continuation = { haven: structuredClone(haven),
        host: lineage(host.id, 'forager', host.dem.U), refugee: lineage(refugee.id, 'farmer', refugee.dem.U) };
    },
  };
  try { p.growCivil(); } finally {
    globalThis.Campaign = campaign;
    D.move = move;
    Ledger.add = add;
    Persons.fleeShare = fleeShare;
    Persons.OFF.decide = decide;
  }
  if (!result) throw new Error('Campaign fixture did not reach the production sack path');
  return result;
}

function migrationControls() {
  const good = migration(), deaths = migration({ mutant: 'migration-as-death' });
  const rewrite = migration({ mutant: 'host-ancestry' });
  const ledgered = r => {
    const [from, to, refugee, host] = r.ids;
    return refugee !== host && equal(r.routes, [['migrated', from, to, refugee, host, 40]]) &&
      equal(r.before.towns, [[266, 266, 0], [80, 80, 0]]);
  };
  const mapped = r => ledgered(r) && equal(r.after.towns, [[226, 226, 0], [120, 80, 40]]) &&
    equal(r.before.P, r.after.P) && equal(r.before.U, r.after.U) && equal(r.deaths, [30, 0]) &&
    equal(r.afterSack, [r.beforeSack[0] - 30, r.beforeSack[1]]) && equal(r.blocked, [0, 0]);
  check('Production sack migration preserves each mapped lineage and credits the foreign guest pool', mapped(good));
  check('The clean mapped twin passes and ledgered migration-as-death loses 40 people',
    mapped(good) && ledgered(deaths) && !mapped(deaths) &&
    equal(deaths.after.P, [deaths.before.P[0] - 40, deaths.before.P[1]]));
  check('The clean mapped twin passes and rewriting 40 guests changes each lineage P despite global balance',
    mapped(good) && ledgered(rewrite) && !mapped(rewrite) &&
    equal(rewrite.after.P, [rewrite.before.P[0] - 40, rewrite.before.P[1] + 40]));
  const { continuation, ...mappedReport } = good;
  num('mapped migration', { clean: mappedReport, deaths, rewrite });
  for (const unmapped of ['source', 'haven']) {
    const clean = migration({ unmapped }), defect = migration({ unmapped, mutant: 'allow-crossing' });
    const direction = unmapped === 'source' ? 'Unmapped → mapped' : 'Mapped → unmapped';
    const blocked = r => equal(r.before, r.after) &&
      equal(r.routes, [['migration-blocked', r.ids[0], r.ids[1], null, null, null]]) &&
      equal(r.blocked, unmapped === 'source' ? [0, 1] : [1, 0]);
    check(direction + ' blocks at the production migration boundary with unchanged stocks', blocked(clean));
    check(direction + ' clean twin passes and a planted crossing changes stocks and records success',
      blocked(clean) && !blocked(defect) && defect.route === 'migrated' &&
      defect.before.towns[0][0] > defect.after.towns[0][0] && defect.before.towns[1][0] < defect.after.towns[1][0] &&
      equal(defect.blocked, [0, 0]));
    num(direction, { clean, defect });
  }
  return continuation;
}

function mixedSubyears({ haven, host, refugee }) {
  const byId = index([host, refugee]);
  const world = { W: 1, H: 1, year: 0, elev: [1], npp: [0], settlements: [haven] };
  const stocks = () => [host.dem.U, haven.dem.res, refugee.dem.U, haven.dem.guest[refugee.id], haven.size];
  check('The hand table starts with the actual receiving town and the two unsettled pools', equal(stocks(), [20, 80, 226, 40, 120]));
  // Hand-computed with the frozen rates and unavailable capacity. Allocation details are in the supplemental report.
  const expected = [
    { target: 101, vitalOnly: [20, 80, 228, 41, 121], stocks: [23, 77, 230, 39, 116],
      totals: [100, 269], carries: [0.275, 0, 0.64, 0.98] },
    { target: 141, vitalOnly: [23, 77, 231, 40, 117], stocks: [17, 83, 231, 40, 123],
      totals: [100, 271], carries: [0.55, 0, 0.4, 0.05] },
  ];
  const measured = [];
  for (const row of expected) {
    world.year++;
    const vitalTown = structuredClone(haven);
    delete vitalTown.target;
    // Leaving and settling are inactive without a target. A copy exposes the vital allocation separately.
    const vitalHost = structuredClone(host), vitalRefugee = structuredClone(refugee);
    D.subyear({ ...world, settlements: [vitalTown] }, index([vitalHost, vitalRefugee]));
    const vitalOnly = [vitalHost.dem.U, vitalTown.dem.res, vitalRefugee.dem.U,
      vitalTown.dem.guest[refugee.id], vitalTown.size];
    haven.target = row.target;
    D.subyear(world, byId);
    D.assertStocks(byId, world.settlements);
    const actual = { target: haven.target, vitalOnly, stocks: stocks(),
      totals: [population(host, [haven]), population(refugee, [haven])],
      carries: [host.dem.fB, host.dem.fD, refugee.dem.fB, refugee.dem.fD] };
    check('Mixed town subyear ' + world.year + ' matches independent stocks, totals and carries',
      equal(actual.vitalOnly, row.vitalOnly) && equal(actual.stocks, row.stocks) && equal(actual.totals, row.totals) &&
      actual.carries.every((n, i) => Math.abs(n - row.carries[i]) < 1e-10));
    measured.push(actual);
  }
  num('mixed subyears', { expected, measured });
}

Planet.DEMOG = true;
try {
  productive('forager');
  productive('farmer');
  foundingControls();
  mixedSubyears(migrationControls());
} finally { Planet.DEMOG = false; }
done();
