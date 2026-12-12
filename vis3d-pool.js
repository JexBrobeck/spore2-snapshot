'use strict';
// Research only. No scene, simulation, placement, draw or module-global mutable state.
// Kinds: terrain, water, plant lineage, fungus form, animal batch, effects, settlement.
const policy = Object.freeze({
  high: Object.freeze([135000,48]), low: Object.freeze([88000,40]),
  floor: Object.freeze([10000,1000,18000,4000,22000,1000,0]),
  calls: Object.freeze([1,1,3,2,13,1,0]),
  near: 10, mid: 22, nearWeight: 2, midWeight: 1, farWeight: 0.4,
  coverageExponent: 0.5, densityExponent: -0.5, coverageMin: 0.0001,
  ambient: 1, inspected: 1.5, followed: 2, selected: 4,
  hysteresis: 0.10, step: 100, settle: 6
});

// Caller-owned results, also used as scratch. Allocate once per independent output.
function storage(n) {
  return { triangles: new Int32Array(n), weight: new Float64Array(n),
    band: new Int8Array(n), counts: new Int32Array(7), calls: new Int32Array(7),
    floors: new Int32Array(7), total: 0, drawCalls: 0 };
}

function bandOf(distance, previous) {
  const h = policy.hysteresis;
  const near = policy.near * (previous < 0 ? 1 : previous === 0 ? 1+h : 1-h);
  const mid = policy.mid * (previous < 0 ? 1 : previous === 2 ? 1-h : 1+h);
  return distance <= near ? 0 : distance <= mid ? 1 : 2;
}

// Inputs ordered by stable id. Absent rows have zero instances. prev is a distinct
// previous band vector for the same ids or null. Returns false on infeasible input.
function allocate(rows, low, selected, prev, out) {
  const p = policy, ceiling = low ? p.low : p.high;
  const n = rows.length;
  if (out.triangles.length !== n || (prev && prev.length !== n) ||
      !Number.isInteger(selected) || selected < -1 || selected >= n) return false;
  out.counts.fill(0);
  out.calls.fill(0);
  out.floors.fill(0);
  out.triangles.fill(0);
  out.weight.fill(0);
  out.band.fill(-1);
  out.drawCalls = 0;
  out.total = 0;
  let sum = 0;
  for (let i=0; i<n; i++) {
    const r = rows[i], k = r.kind;
    if (!Number.isInteger(k) || k<0 || k>6 || !Number.isSafeInteger(r.instances) || r.instances<0) return false;
    if (!r.instances) {
      if (selected === i) return false;
      continue;
    }
    if (!Number.isFinite(r.distance) || r.distance<0 || !Number.isFinite(r.coverage) ||
        r.coverage<0 || r.coverage>1) return false;
    out.counts[k]++;
    const b = bandOf(r.distance, prev ? prev[i] : -1);
    out.band[i] = b;
    if (k === 5) continue; // fixed effects envelope
    const importance = selected === i ? p.selected : r.followed ? p.followed :
      r.inspected ? p.inspected : p.ambient;
    const distance = b === 0 ? p.nearWeight : b === 1 ? p.midWeight : p.farWeight;
    const w = distance * importance * Math.pow(Math.max(p.coverageMin,r.coverage),p.coverageExponent)
      * Math.pow(r.instances,p.densityExponent);
    out.weight[i] = w;
    sum += w;
  }
  for (let k=0; k<7; k++) {
    const count = out.counts[k];
    if (!count) continue;
    if ((k===0 || k===1 || k===5) && count>1) return false;
    // Animal batches share the same 13 category draws across subjects.
    const calls = k===4 ? p.calls[k] : count;
    out.calls[k] = calls;
    out.drawCalls += calls;
    const f = k===2 || k===3 ? p.floor[k]*Math.min(count,p.calls[k])/p.calls[k] : p.floor[k];
    out.floors[k] = f;
    out.total += f;
  }
  if (out.drawCalls > ceiling[1] || out.total > ceiling[0]) return false;
  const available = ceiling[0] - out.total;
  out.total = 0;
  for (let i=0; i<n; i++) {
    const k = rows[i].kind;
    if (!rows[i].instances) continue;
    const base = Math.ceil(out.floors[k]/out.counts[k]);
    out.floors[k] -= base;
    out.counts[k]--;
    const extra = sum ? p.step*Math.floor(available*out.weight[i]/sum/p.step) : 0;
    out.triangles[i] = base + extra;
    out.total += base + extra;
  }
  return out.total <= ceiling[0];
}

module.exports = { policy, storage, allocate, bandOf };
