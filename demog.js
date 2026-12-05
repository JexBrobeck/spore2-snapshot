/* Integer population operations for the opt-in settlement experiment. */
(function (root) {
  'use strict';

  const DEFAULTS = Object.freeze({
    cohort: 3160, mortality: 0.03, zeroCapacityLoss: 0.25, sackLoss: 0.10,
    foragerNet: 0.00275, farmerNet: 0.01,
    foragerDensity: 0.0316, farmerDensity: 1.414, party: 35,
  });

  function apportion(total, weights) {
    const sum = weights.reduce((a, b) => a + b, 0);
    if (!sum) return weights.map(() => 0);
    const quota = weights.map(weight => total * weight / sum);
    const counts = quota.map(Math.floor);
    const remainder = total - counts.reduce((a, b) => a + b, 0);
    const order = quota.map((_, index) => index)
      .sort((a, b) => (quota[b] - counts[b]) - (quota[a] - counts[a]) || a - b);
    for (const index of order.slice(0, remainder)) counts[index]++;
    return counts;
  }

  function activate(way, year, residents = 0, cohort = DEFAULTS.cohort) {
    return { U: Math.max(0, cohort - residents), fB: 0, fD: 0, way, on: year };
  }

  function flow(dem, stocks, capacity, rates = DEFAULTS) {
    const people = stocks.reduce((a, b) => a + b, 0);
    const net = dem.way === 'farmer' ? rates.farmerNet : rates.foragerNet;
    const available = Number.isFinite(capacity) && capacity > 0;
    const rawBirths = people ? (capacity === 0 ? 0 : (rates.mortality + net) * people) + dem.fB : 0;
    let rawDeaths = 0;
    if (people) {
      rawDeaths = (capacity === 0 ? rates.zeroCapacityLoss * people
        : rates.mortality * people + (available ? net * people * people / capacity : 0)) + dem.fD;
    }
    const births = Math.floor(rawBirths);
    const deaths = Math.min(people, Math.floor(rawDeaths));
    const add = apportion(births, stocks);
    const remove = apportion(deaths, stocks);
    return {
      stocks: stocks.map((stock, i) => stock - remove[i] + add[i]),
      births, deaths, fB: rawBirths - births, fD: deaths === people ? 0 : rawDeaths - deaths,
    };
  }

  function size(town) {
    return town.res + Object.values(town.guest || {}).reduce((a, b) => a + b, 0);
  }

  function counts(town) {
    return [[String(town.sp), town.res], ...Object.entries(town.guest || {})];
  }

  function resize(town, id, delta) {
    if (String(town.sp) === id) town.res += delta;
    else {
      town.guest ||= {};
      const count = (Object.hasOwn(town.guest, id) ? town.guest[id] : 0) + delta;
      if (count) town.guest[id] = count;
      else delete town.guest[id];
    }
    town.size = size(town);
  }

  function distribute(town, amount) {
    const residents = counts(town);
    const shares = apportion(Math.min(size(town), amount), residents.map(([, n]) => n));
    return residents.map(([id], index) => [id, shares[index]]).filter(([, n]) => n);
  }

  function remove(town, amount) {
    const removed = distribute(town, amount);
    for (const [id, n] of removed) resize(town, id, -n);
    return removed;
  }

  function move(source, destination, amount) {
    const moved = remove(source, amount);
    for (const [id, n] of moved) resize(destination, id, n);
    return moved;
  }

  function abandon(town, lineages) {
    for (const [id, n] of remove(town, size(town))) lineages.get(id).dem.U += n;
  }

  function sack(town, lineages, migrate) {
    const losses = remove(town, Math.round(size(town) * DEFAULTS.sackLoss));
    migrate();
    abandon(town, lineages);
    return losses;
  }

  function absorb(town, owner) {
    if (String(town.sp) === String(owner)) return;
    const previous = counts(town);
    town.sp = owner;
    town.res = 0;
    town.guest = {};
    for (const [id, n] of previous) if (n) resize(town, id, n);
    town.size = size(town);
  }

  function fund(dem, source, destination, allowUnsettled, party = DEFAULTS.party) {
    if (source && source.res >= 2 * party) resize(source, String(source.sp), -party);
    else if (allowUnsettled && dem.U >= party) dem.U -= party;
    else return false;
    destination.res = destination.size = party;
    destination.guest = {};
    return true;
  }

  function canRetire(lineage, towns, cause) {
    const id = String(lineage.id);
    return cause === 'extinct' || !towns.some(town => String(town.sp) !== id && town.guest?.[id]);
  }

  function retire(lineage, towns, lineages, cause) {
    if (!canRetire(lineage, towns, cause)) return { retired: false };
    const id = String(lineage.id);
    const own = towns.filter(town => String(town.sp) === id);
    const abroad = towns.filter(town => String(town.sp) !== id && town.guest?.[id]);

    let deaths = lineage.dem.U;
    for (const town of own) {
      deaths += town.res;
      for (const [guest, count] of Object.entries(town.guest || {})) {
        lineages.get(guest).dem.U += count;
      }
      town.res = town.size = 0;
      town.guest = {};
    }
    for (const town of abroad) {
      deaths += town.guest[id];
      resize(town, id, -town.guest[id]);
    }
    delete lineage.dem;
    return { retired: true, deaths };
  }

  function assertStocks(lineages, towns) {
    const integer = count => Number.isSafeInteger(count) && count >= 0;
    for (const lineage of lineages.values()) {
      if (!lineage.dem || lineage.dem.U === null) continue;
      const { U, fB, fD } = lineage.dem;
      if (!integer(U) || !(fB >= 0 && fB < 1 && fD >= 0 && fD < 1)) {
        throw new Error('Invalid demographic stock for lineage ' + lineage.id);
      }
    }
    for (const town of towns) {
      if (town.res === undefined && town.guest === undefined) continue;
      if (!integer(town.res) || town.size !== size(town)) {
        throw new Error('Invalid demographic size for town ' + town.id);
      }
      for (const [id, count] of Object.entries(town.guest || {})) {
        if (id === String(town.sp) || !integer(count) || lineages.get(id)?.dem?.U == null) {
          throw new Error('Invalid guest stock for town ' + town.id + ', lineage ' + id);
        }
      }
    }
  }

  const api = { DEFAULTS, apportion, activate, flow, size, remove, move, abandon, sack, absorb, fund, canRetire, retire, assertStocks };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Demog = api;
})(typeof window !== 'undefined' ? window : globalThis);
