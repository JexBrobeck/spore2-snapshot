'use strict';
const assert = require('node:assert/strict');

const wayOf = sp => {
  const skills = sp.skills || {};
  return sp.land && !skills.seafarm && (skills.farming || !skills.herding)
    ? (skills.farming ? 'farmer' : 'forager') : null;
};
const eligible = sp => wayOf(sp) && sp.skills.shelter && sp.skills.language && sp.wits >= 1;
const roster = p => new Map(p.animals.map(sp => [String(sp.id), sp]));
const groups = town => [[String(town.sp), town.dem.res], ...Object.entries(town.dem.guest || {})];
const nativeOrGuest = (town, id) => String(town.sp) === id ? town.dem.res : town.dem.guest[id] || 0;
const total = (sp, towns) => sp.dem.U + towns.reduce((n, t) => n + (t.dem ? nativeOrGuest(t, String(sp.id)) : 0), 0);

function reconcile(p, D, originalTowns) {
  const manifest = p.animals.map(sp => {
    const owned = p.settlements.filter(t => t.sp === sp.id);
    const observedResidents = owned.reduce((sum, town) => sum + town.size, 0);
    const towns = owned.map(t => ({ id: t.id, observedResidents: t.size }));
    const original = originalTowns.filter(t => t.sp === sp.id);
    if (!eligible(sp) || !owned.length) return { id: sp.id, name: sp.name, observedResidents, towns, original,
      status: eligible(sp) ? 'production-activation-pending' : 'unmapped', initializedU: null, assumedNativeResidents: null };
    assert(!sp.dem || sp.dem.legacy && sp.dem.U === null, 'Input already carries a demographic census');
    for (const t of owned) {
      assert(Number.isSafeInteger(t.size) && t.size >= 0, 'Legacy residents must be preserved as integers');
      assert(!t.dem, 'Input town is already mapped');
      t.dem = { res: t.size, guest: {} };
    }
    sp.dem = D.activate(wayOf(sp), p.year, observedResidents);
    assert.equal(sp.dem.U, Math.max(0, 3160 - observedResidents));
    return { id: sp.id, name: sp.name, observedResidents, towns, original, status: 'reconciled',
      initializedU: sp.dem.U, assumedNativeResidents: observedResidents, assumption: 'observed town size assigned to founding lineage' };
  });
  D.assertStocks(roster(p), p.settlements);
  return manifest;
}

function observe(p, D, Ledger) {
  const totals = new Map(), splits = new Map(), events = [], restorers = [];
  const count = id => {
    id = String(id);
    if (!totals.has(id)) totals.set(id, {
      initialization: 0, births: 0, ordinaryDeaths: 0, exceptionalDeaths: { calamity: 0, sack: 0, retirement: 0 },
      transfers: { leaving: 0, settling: 0, founding: 0, refugee: 0, abandonment: 0, absorption: 0, retirement: 0, split: 0 },
      crossings: { blocked: 0, allowed: 0 }, retirements: 0, maxNativeDonor: 0,
      foundings: { eligible: 0, affordable: 0, refused: 0, successful: 0,
        land: { eligible: 0, affordable: 0, refused: 0, successful: 0 },
        maritime: { eligible: 0, affordable: 0, refused: 0, successful: 0 } },
    });
    return totals.get(id);
  };
  const log = event => events.push({ year: p.year, step: p.step_, ...event });
  const found = (id, route, stat) => {
    count(id).foundings[stat]++;
    count(id).foundings[route][stat]++;
  };
  const wrap = (target, name, probe) => {
    const original = target[name], own = Object.getOwnPropertyDescriptor(target, name);
    Object.defineProperty(target, name, { configurable: true, value: function (...args) {
      return probe.apply(this, [original.bind(this), ...args]);
    } });
    restorers.push(() => own ? Object.defineProperty(target, name, own) : delete target[name]);
  };

  wrap(D, 'subyear', (run, world, byId) => {
    const mappedTowns = world.settlements.filter(t => t.dem).sort((a, b) => a.id - b.id);
    const expected = new Map();
    // Gross counts and allocations are model diagnostics. An independent expected-results table
    // for the flow arithmetic is exercised separately by t_settle_exposure.
    for (const [id, sp] of byId) {
      const way = wayOf(sp);
      const willInitialize = !sp.dem && eligible(sp) && !world.settlements.some(t => String(t.sp) === id);
      if (!D.active(sp) && !willInitialize) continue;
      const dem = willInitialize ? D.activate(way, world.year) : { ...sp.dem, way: way || sp.dem.way };
      if (willInitialize) {
        count(id).initialization += dem.U;
        log({ kind: 'activation', lineage: id, people: dem.U });
      }
      const towns = mappedTowns.filter(t => String(t.sp) === id || t.dem.guest[id]);
      const stocks = [dem.U, ...towns.map(t => nativeOrGuest(t, id))];
      const flow = D.flow(dem, stocks, D.capacity(world, { ...sp, dem }));
      expected.set(id, { towns, stocks, flow });
    }
    run(world, byId);
    for (const [id, { towns, stocks, flow }] of expected) {
      const row = count(id);
      row.births += flow.births;
      row.ordinaryDeaths += flow.deaths;
      assert.equal(total(byId.get(id), world.settlements),
        stocks.reduce((a, b) => a + b, 0) + flow.births - flow.deaths, 'Subyear ancestry budget ' + id);
      assert.equal(byId.get(id).dem.fB, flow.fB);
      assert.equal(byId.get(id).dem.fD, flow.fD);
      towns.forEach((t, i) => {
        const delta = nativeOrGuest(t, id) - flow.stocks[i + 1];
        if (delta > 0) row.transfers.settling += delta;
        else row.transfers.leaving -= delta;
      });
    }
  });
  wrap(p, 'growSettlements', (run, phase, ...args) => {
    if (phase === 'active') for (const sp of p.animals.filter(D.active)) {
      if (!sp.skills?.shelter || !sp.skills?.language || sp.wits < 1 || p.settlements.length >= 150) continue;
      const owned = p.settlements.filter(t => t.sp === sp.id);
      const full = owned.filter(t => t.target && t.size >= 0.85 * t.target)
        .sort((a, b) => b.size / b.target - a.size / a.target || a.id - b.id);
      if (owned.length && !full.length) continue;
      found(sp.id, 'land', 'eligible');
      if (full[0]?.dem) count(sp.id).maxNativeDonor = Math.max(count(sp.id).maxNativeDonor, full[0].dem.res);
      if (owned.length ? full[0].dem?.res >= 2 * D.DEFAULTS.party : sp.dem.U >= D.DEFAULTS.party) {
        found(sp.id, 'land', 'affordable');
      }
    }
    return run(phase, ...args);
  });
  wrap(D, 'fund', (run, dem, donor, daughter, ...args) => {
    const id = daughter.sp, route = daughter.colonyOf === undefined ? 'land' : 'maritime';
    const before = { native: donor?.dem?.res, U: dem.U };
    if (route === 'maritime') {
      found(id, route, 'eligible');
      count(id).maxNativeDonor = Math.max(count(id).maxNativeDonor, before.native || 0);
      if (before.native >= 2 * D.DEFAULTS.party || before.U >= D.DEFAULTS.party) found(id, route, 'affordable');
    }
    const ok = run(dem, donor, daughter, ...args);
    if (ok) {
      const nativeDebit = (before.native || 0) - (donor?.dem?.res || 0);
      assert.equal(nativeDebit + before.U - dem.U, D.DEFAULTS.party, 'Founding party budget');
      assert.equal(daughter.dem.res, D.DEFAULTS.party);
      count(id).transfers.founding += daughter.dem.res;
      log({ kind: 'funded', route, lineage: id, donor: donor?.id ?? null, tile: daughter.k, nativeDebit, unsettledDebit: before.U - dem.U });
    }
    return ok;
  });
  wrap(Ledger, 'add', (run, world, kind, entry) => {
    const result = run(world, kind, entry);
    if (world !== p) return result;
    if (kind === 'split' && splits.has(entry.p)) {
      const { parent, child, before } = splits.get(entry.p);
      const moved = total(child, p.settlements);
      assert.equal(total(parent, p.settlements) + moved, before, 'Split preserves combined budget');
      count(parent.id).transfers.split += moved;
      count(child.id).transfers.split += moved;
      log({ kind, parent: parent.id, child: child.id, people: moved });
      splits.delete(entry.p);
    }
    if (kind === 'founded' && D.active(p.animals.find(sp => sp.id === entry.p))) {
      found(entry.p, entry.x === undefined ? 'land' : 'maritime', 'successful');
      log({ kind, lineage: entry.p, town: entry.t, donor: entry.x ?? null, ledger: result });
    }
    if (kind === 'founding-refused') {
      found(entry.p, entry.d?.party ? 'maritime' : 'land', 'refused');
      log({ kind, lineage: entry.p, donor: entry.t ?? null, ledger: result });
    }
    if (kind === 'migration-blocked') {
      const towns = [entry.t, entry.x].map(id => p.settlements.find(t => t.id === id));
      const trip = towns.map(t => ({ id: t?.id, lineage: t?.sp, mapped: !!t?.dem }));
      for (const id of new Set(trip.map(t => t.lineage))) if (id !== undefined) count(id).crossings.blocked++;
      log({ kind, trip, ledger: result });
    }
    return result;
  });
  wrap(D, 'move', (run, from, to, n) => {
    const moved = run(from, to, n);
    for (const [id, amount] of moved) count(id).transfers.refugee += amount;
    log({ kind: 'refugee', from: from.id, to: to.id, moved });
    return moved;
  });
  wrap(D, 'flight', (run, from, to, n, sp, cause, report) => {
    const before = from.dem && to.dem ? new Map(groups(to)) : null;
    const moved = run(from, to, n, sp, cause, report);
    if (moved && !!from.dem !== !!to.dem) {
      count(sp.id).crossings.allowed++;
      log({ kind: 'migration-crossing-allowed', from: from.id, to: to.id, lineage: sp.id, cause });
    }
    if (moved && before) {
      const credits = groups(to).map(([id, amount]) => [id, amount - (before.get(id) || 0)]).filter(([, n]) => n);
      for (const [id, amount] of credits) count(id).transfers.refugee += amount;
      log({ kind: 'refugee', from: from.id, to: to.id, cause, moved: credits });
    }
    return moved;
  });
  wrap(D, 'remove', (run, town, amount) => {
    const dead = run(town, amount);
    for (const [id, n] of dead) count(id).exceptionalDeaths.calamity += n;
    log({ kind: 'calamity', town: town.id, dead });
    return dead;
  });
  wrap(D, 'sack', (run, town, people, migrate) => {
    let returned;
    const dead = run(town, people, () => {
      migrate();
      returned = groups(town).filter(([, n]) => n > 0);
    });
    for (const [id, n] of dead) count(id).exceptionalDeaths.sack += n;
    for (const [id, n] of returned) count(id).transfers.abandonment += n;
    log({ kind: 'sack', town: town.id, dead, returned });
    return dead;
  });
  wrap(D, 'abandon', (run, town, people) => {
    const returned = groups(town).filter(([, n]) => n > 0);
    run(town, people);
    for (const [id, n] of returned) count(id).transfers.abandonment += n;
    log({ kind: 'abandonment', town: town.id, returned });
  });
  wrap(D, 'absorb', (run, town, owner) => {
    const from = town.sp, stocks = groups(town);
    run(town, owner);
    if (owner !== from) for (const [id, n] of stocks) {
      assert.equal(nativeOrGuest(town, id), n, 'Absorption preserves ancestry');
      if (id === String(from) || id === String(owner)) count(id).transfers.absorption += n;
    }
    log({ kind: 'absorption', town: town.id, from, owner, stocks });
  });
  wrap(D, 'split', (run, parent, child, towns, fraction) => {
    // The caller changes town ownership after this function, then writes the split ledger entry.
    const before = total(parent, towns);
    run(parent, child, towns, fraction);
    splits.set(child.id, { parent, child, before });
  });
  wrap(D, 'retire', (run, sp, towns, people, cause) => {
    const returned = towns.filter(t => t.sp === sp.id && t.dem)
      .flatMap(t => Object.entries(t.dem.guest || {}));
    const change = run(sp, towns, people, cause);
    if (change.retired) {
      count(sp.id).retirements++;
      count(sp.id).exceptionalDeaths.retirement += change.deaths;
      for (const [id, n] of returned) count(id).transfers.retirement += n;
    }
    log({ kind: 'retirement', lineage: sp.id, cause, ...change, returned: change.retired ? returned : [] });
    return change;
  });
  return { count, events, ids: () => [...totals.keys()], close: () => restorers.reverse().forEach(restore => restore()) };
}

module.exports = { reconcile, observe, total, roster };
