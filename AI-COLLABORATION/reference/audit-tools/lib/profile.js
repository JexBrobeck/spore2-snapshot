/* audit-tools/lib/profile.js — CPU profiles for the audit tools (PERF-002 TOOL-02).
 *
 * A frame summary says a frame took 46 ms. It cannot say which function spent them, and the three questions
 * M1 still depends on are all attribution questions: Patch.step (simulation), drawPatch / patchCard (the
 * close-up's own drawing), reliefKey (terrain rebuilds) and the renderer's submission work.
 *
 * So each measurement window is wrapped in a CDP CPU profile, the raw `.cpuprofile` is preserved, and the
 * profile is reduced to self-time per function and per named bucket. Self-time comes from `samples` +
 * `timeDeltas` (the time the inspector attributed to the sampled node), not from `hitCount`, which excludes
 * optimised and native frames.
 *
 * Verified against the CDP schema in node_modules/playwright-core/types/protocol.d.ts, not against a mock:
 *   Profiler.enable / setSamplingInterval { interval } / start {} / stop → { profile }
 *   Profile = { nodes: ProfileNode[], startTime, endTime, samples?, timeDeltas? }
 *   ProfileNode = { id, callFrame: { functionName, url, lineNumber, columnNumber }, children? }
 * If the profile lacks samples or timeDeltas, attribution returns { ok: false } and the caller must not claim
 * function costs — an empty attribution is reported as unavailable, never as zero.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const A = require('./audit');

/** App functions the audit must be able to see, keyed to the source file that defines them. */
const BUCKETS = [
  { id: 'patch.step', what: 'simulation step of the close-up patch', match: (n) => n.functionName === 'step' && /closeup\.js/.test(n.url) },
  { id: 'drawPatch', what: 'close-up patch drawing', match: (n) => n.functionName === 'drawPatch' },
  { id: 'patchCard', what: 'close-up card drawing', match: (n) => n.functionName === 'patchCard' },
  { id: 'reliefKey', what: 'terrain window key / structural rebuild trigger', match: (n) => n.functionName === 'reliefKey' },
  { id: 'render.submit', what: 'renderer submission (three.js render path and GL calls)', match: (n) => /^(render|renderBufferDirect|renderObject|renderObjects|setProgram|program|drawElements|drawArrays|bufferSubData|texImage2D|texSubImage2D|uniform\w*)$/.test(n.functionName) && (/three/.test(n.url) || n.functionName === 'drawElements' || n.functionName === 'drawArrays') },
  { id: 'gc', what: 'garbage collector', match: (n) => /garbage collector/i.test(n.functionName) },
  { id: 'idle', what: 'idle (not attributable to script)', match: (n) => n.functionName === '(idle)' },
  { id: 'program', what: 'engine program overhead', match: (n) => n.functionName === '(program)' },
];

/** Start a CPU profile on an existing CDP session. Returns a handle for stop(). */
async function start(cdp, opts) {
  const o = opts || {};
  const interval = Math.max(1, Number(o.interval) || 100); /* microseconds */
  await cdp.send('Profiler.enable', {});
  try { await cdp.send('Profiler.setSamplingInterval', { interval }); } catch (e) { /* older builds: the default interval is used */ }
  await cdp.send('Profiler.start', {});
  return { interval, startedAt: new Date().toISOString() };
}

/** Stop, preserve the raw profile and reduce it. Never throws: a profile failure is reported, not fatal. */
async function stop(cdp, ctx) {
  const c = ctx || {};
  let profile = null;
  try {
    const r = await cdp.send('Profiler.stop', {});
    profile = r && r.profile ? r.profile : null;
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e), file: null, attribution: null };
  }
  if (!profile) return { ok: false, error: 'Profiler.stop returned no profile', file: null, attribution: null };

  const attribution = attribute(profile);
  const raw = {
    ok: true,
    tool: c.tool || 'audit',
    tag: c.tag || null,
    mode: c.mode || null,
    implementationHead: c.implementationHead || null,
    intervalMicros: c.interval || null,
    profile,
  };
  const file = A.uniquePath(c.tool || 'audit', '.cpuprofile.json', c.mode ? 'profile-' + c.mode : 'profile');
  const written = A.writeJson(file, raw);
  if (!written.ok) return { ok: false, error: written.error, file, attribution };
  return {
    ok: true,
    file,
    bytes: written.bytes,
    nodes: (profile.nodes || []).length,
    samples: (profile.samples || []).length,
    durationMs: Number.isFinite(profile.endTime) && Number.isFinite(profile.startTime)
      ? A.round(profile.endTime - profile.startTime) : null,
    attribution,
  };
}

/**
 * Self-time per function and per bucket, from samples + timeDeltas.
 * Returns { ok:false, reason } when the profile cannot support attribution — never zeros pretending to be data.
 */
function attribute(profile) {
  const p = profile || {};
  if (!Array.isArray(p.samples) || !Array.isArray(p.timeDeltas) || p.samples.length === 0) {
    return { ok: false, reason: 'the profile carries no samples/timeDeltas, so function costs cannot be attributed' };
  }
  if (!Array.isArray(p.nodes) || p.nodes.length === 0) {
    return { ok: false, reason: 'the profile carries no nodes, so function costs cannot be attributed' };
  }
  const byId = new Map();
  for (const n of p.nodes) {
    const cf = n.callFrame || {};
    byId.set(n.id, {
      functionName: cf.functionName || '(anonymous)',
      url: cf.url || '',
      line: Number.isFinite(cf.lineNumber) ? cf.lineNumber + 1 : null,
    });
  }
  const selfMicros = new Map();
  let total = 0;
  const n = Math.min(p.samples.length, p.timeDeltas.length);
  for (let i = 0; i < n; i++) {
    const dt = p.timeDeltas[i];
    if (!Number.isFinite(dt) || dt <= 0) continue;
    total += dt;
    const id = p.samples[i];
    selfMicros.set(id, (selfMicros.get(id) || 0) + dt);
  }
  if (total <= 0) return { ok: false, reason: 'every sample delta was zero, so no function cost can be attributed' };

  const functions = [];
  const buckets = {};
  for (const b of BUCKETS) buckets[b.id] = { id: b.id, what: b.what, ms: 0, pct: 0, functions: 0 };

  for (const [id, micros] of selfMicros) {
    const f = byId.get(id);
    if (!f) continue;
    const ms = micros / 1000;
    functions.push({ functionName: f.functionName, url: f.url, line: f.line, selfMs: A.round(ms), pct: A.round(ms / (total / 1000) * 100) });
    const hit = BUCKETS.find(b => { try { return b.match(f); } catch (e) { return false; } });
    const key = hit ? hit.id : 'other';
    if (!buckets[key]) buckets[key] = { id: 'other', what: 'everything not in a named bucket', ms: 0, pct: 0, functions: 0 };
    buckets[key].ms = A.round(buckets[key].ms + ms);
    buckets[key].functions += 1;
  }
  const totalMs = total / 1000;
  for (const k of Object.keys(buckets)) buckets[k].pct = A.round(buckets[k].ms / totalMs * 100);
  functions.sort((a, b) => b.selfMs - a.selfMs);

  const named = ['patch.step', 'drawPatch', 'patchCard', 'reliefKey', 'render.submit'];
  const missing = named.filter(k => !buckets[k] || buckets[k].ms === 0);
  return {
    ok: true,
    totalMs: A.round(totalMs),
    samples: n,
    functions: functions.length,
    top: functions.slice(0, 20),
    buckets: Object.keys(buckets).map(k => buckets[k]).sort((a, b) => b.ms - a.ms),
    namedMissing: missing,
    note: missing.length
      ? 'these required buckets never appeared on the stack: ' + missing.join(', ') + ' — the run cannot attribute them, which is not the same as zero cost'
      : 'all required buckets appeared on the stack',
  };
}

module.exports = { start, stop, attribute, BUCKETS };
