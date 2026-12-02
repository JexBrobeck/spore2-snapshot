/* spike2/procedural/budget.js — AOD-002: one resource-budget contract for generated content.
 *
 * Generated content (trees, animals, settlements, tiles) is admitted through a single contract rather than each system
 * inventing its own cap. The contract is deliberately dull and testable:
 *
 *   - **Hard caps.** A per-category cap and an optional total cap. Nothing is ever admitted past either, so a report can
 *     be checked against the cap instead of trusting the caller.
 *   - **Deterministic eviction.** When a cap is reached, the admitted item with the oldest logical tick loses; ties are
 *     broken by ascending canonical id. Because that is a total order, the surviving set does not depend on the order the
 *     requests arrived in.
 *   - **Deferred, not dropped.** Items that cannot be admitted are queued, and admitted in the same deterministic order
 *     once `release` frees room. A deferred item is therefore reported separately from a rejected one — the former may
 *     still happen, the latter never will.
 *   - **No wall clock.** Time is a caller-supplied logical tick (or a monotonic counter). Two runs with the same ticks
 *     admit exactly the same set, which matters for reproducible evidence.
 *
 * Pure data. No DOM, no THREE, no time, no writes.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SpikeBudget = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function cmpItem(a, b) {
    if (a.tick !== b.tick) return a.tick - b.tick;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  }

  /**
   * @param {object} o
   *   categoryCaps  { [category]: bytes } — category caps; an absent category is uncapped
   *   totalCap      optional total cap across categories
   *   policy        'evict' (default) or 'defer' — what to try when a request does not fit
   */
  function createBudget(o) {
    var opt = o || {};
    var caps = Object.assign({}, opt.categoryCaps || {});
    var totalCap = opt.totalCap === undefined ? Infinity : opt.totalCap;
    var policy = opt.policy === 'defer' ? 'defer' : 'evict';

    var admitted = new Map();   // id -> { id, category, cost, tick }
    var deferred = [];          // { id, category, cost, tick }
    var deferredById = new Map();
    var clock = 0;
    var stats = { requested: 0, admitted: 0, deferred: 0, rejected: 0, evicted: 0, released: 0, replayed: 0 };

    function capFor(category) {
      return caps[category] === undefined ? Infinity : caps[category];
    }
    function usedIn(category) {
      var n = 0;
      admitted.forEach(function (e) { if (e.category === category) n += e.cost; });
      return n;
    }
    function usedTotal() {
      var n = 0;
      admitted.forEach(function (e) { n += e.cost; });
      return n;
    }
    function fits(category, cost) {
      return usedIn(category) + cost <= capFor(category) && usedTotal() + cost <= totalCap;
    }
    function nextTick(t) {
      if (t === undefined || t === null || !isFinite(t)) return ++clock;
      clock = Math.max(clock, t);
      return t;
    }

    /** Deterministic victim order inside one category: oldest tick first, then ascending id. */
    function victims(category) {
      var list = [];
      admitted.forEach(function (e) { if (e.category === category) list.push(e); });
      list.sort(cmpItem);
      return list;
    }

    function drain() {
      var progressed = true;
      while (progressed) {
        progressed = false;
        deferred.sort(cmpItem);
        for (var i = 0; i < deferred.length; i++) {
          var d = deferred[i];
          if (fits(d.category, d.cost)) {
            deferred.splice(i, 1);
            deferredById.delete(d.id);
            admitted.set(d.id, { id: d.id, category: d.category, cost: d.cost, tick: d.tick });
            stats.admitted++;
            stats.replayed++;
            progressed = true;
            break;
          }
        }
      }
    }

    /**
     * @param {{category:string, id:string, cost:number, tick?:number}} req
     * @returns {{status:'admitted'|'deferred'|'rejected', reason?:string, evicted:string[]}}
     */
    function request(req) {
      var r = req || {};
      var id = r.id;
      var category = r.category || 'default';
      var cost = r.cost;
      stats.requested++;

      if (typeof id !== 'string' || !id) { stats.rejected++; return { status: 'rejected', reason: 'id', evicted: [] }; }
      if (admitted.has(id) || deferredById.has(id)) { stats.rejected++; return { status: 'rejected', reason: 'duplicate', evicted: [] }; }
      if (typeof cost !== 'number' || !isFinite(cost) || cost <= 0) { stats.rejected++; return { status: 'rejected', reason: 'cost', evicted: [] }; }
      if (cost > capFor(category)) { stats.rejected++; return { status: 'rejected', reason: 'oversize', evicted: [] }; }

      var tick = nextTick(r.tick);
      var evicted = [];

      if (!fits(category, cost) && policy === 'evict') {
        // Only items that rank *below* the candidate may be evicted. Because ranking is a total order, a candidate that
        // arrives with an equal tick loses to a smaller id no matter what order the requests came in, so the surviving
        // set is order-independent rather than dependent on arrival.
        var need = usedIn(category) + cost - capFor(category);
        if (usedTotal() + cost > totalCap) need = Math.max(need, cost + usedTotal() - totalCap);
        var list = victims(category).filter(function (e) { return cmpItem(e, { tick: tick, id: id }) < 0; });
        var freed = 0;
        for (var j = 0; j < list.length; j++) freed += list[j].cost;
        if (freed >= need) {
          for (var i = 0; i < list.length && need > 0; i++) {
            admitted.delete(list[i].id);
            stats.evicted++;
            evicted.push(list[i].id);
            need -= list[i].cost;
          }
        }
      }

      if (fits(category, cost)) {
        admitted.set(id, { id: id, category: category, cost: cost, tick: tick });
        stats.admitted++;
        drain();
        return { status: 'admitted', evicted: evicted };
      }

      deferred.push({ id: id, category: category, cost: cost, tick: tick });
      deferredById.set(id, true);
      stats.deferred++;
      return { status: 'deferred', reason: 'capacity', evicted: evicted };
    }

    function release(id) {
      var e = admitted.get(id);
      if (e) {
        admitted.delete(id);
        stats.released++;
        drain();
        return { released: true, cost: e.cost, category: e.category };
      }
      if (deferredById.has(id)) {
        for (var i = deferred.length - 1; i >= 0; i--) if (deferred[i].id === id) deferred.splice(i, 1);
        deferredById.delete(id);
        return { released: true, cost: 0, category: null, cancelled: true };
      }
      return { released: false, cost: 0, category: null };
    }

    /** Refresh an admitted item's recency without changing its cost. */
    function touch(id, tick) {
      var e = admitted.get(id);
      if (!e) return false;
      e.tick = nextTick(tick);
      return true;
    }

    function report() {
      var cats = {};
      Object.keys(caps).forEach(function (c) {
        cats[c] = { cap: caps[c], used: usedIn(c), admitted: 0 };
      });
      admitted.forEach(function (e) {
        if (!cats[e.category]) cats[e.category] = { cap: Infinity, used: 0, admitted: 0 };
        cats[e.category].admitted++;
      });
      var list = [];
      admitted.forEach(function (e) { list.push({ id: e.id, category: e.category, cost: e.cost, tick: e.tick }); });
      list.sort(cmpItem);
      return {
        policy: policy,
        totalCap: totalCap === Infinity ? null : totalCap,
        totalUsed: usedTotal(),
        counts: { requested: stats.requested, admitted: stats.admitted, deferred: stats.deferred, rejected: stats.rejected, evicted: stats.evicted, released: stats.released, replayed: stats.replayed },
        categories: cats,
        admitted: list,
        deferred: deferred.slice().sort(cmpItem),
        deferredCount: deferred.length
      };
    }

    return {
      request: request,
      release: release,
      touch: touch,
      report: report,
      capFor: capFor,
      usedIn: usedIn,
      usedTotal: usedTotal,
      has: function (id) { return admitted.has(id) || deferredById.has(id); }
    };
  }

  return { createBudget: createBudget, compare: cmpItem };
});
