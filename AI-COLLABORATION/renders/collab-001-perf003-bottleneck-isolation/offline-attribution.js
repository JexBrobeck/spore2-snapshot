const fs = require('node:fs');
const path = require('node:path');
const dir = process.argv[2];
const files = fs.readdirSync(dir);
const read = (test) => JSON.parse(fs.readFileSync(path.join(dir, files.find(test)), 'utf8'));
const run = read(n => /^descent-attribution-2/.test(n));
const rows = [...run.measurements.descents, run.measurements.fresh].map(sample => {
  const row = { tag: sample.tag, gap: sample.maxInterval, callbacks: sample.ownerFrames,
    windowCalls: sample.calls, windowGL: sample.gl, cpu: sample.profile?.attribution ?? null };
  if (!sample.trace) return row;
  const trace = read(n => n === path.basename(sample.trace.file));
  const events = trace.traceEvents;
  const target = sample.trace.summary.longestTask;
  const anchor = events.find(e => e.ph === 'X' && e.name === target.name &&
    Math.abs(e.ts / 1000 - target.startMs) < 0.001 && Math.abs(e.dur / 1000 - target.ms) < 0.001);
  if (!anchor) throw Error('Trace anchor not found for ' + row.tag);
  const end = anchor.ts + anchor.dur;
  const spans = events.filter(e => e !== anchor && e.ph === 'X' && e.dur > 0 && e.ts < end && e.ts + e.dur > anchor.ts)
    .map(e => ({ enclosesAnchor: e.ts <= anchor.ts && e.ts + e.dur >= end, name: e.name, pid: e.pid, tid: e.tid, fromMs: (Math.max(e.ts, anchor.ts) - anchor.ts) / 1000,
      toMs: (Math.min(e.ts + e.dur, end) - anchor.ts) / 1000 }))
    .sort((a,b) => a.fromMs-b.fromMs || b.toMs-a.toMs);
  const onThread = s => s.pid === anchor.pid && s.tid === anchor.tid; const main = spans.filter(s => onThread(s) && !s.enclosesAnchor);
  const points = [...new Set([0, anchor.dur / 1000, ...main.flatMap(s => [s.fromMs,s.toMs])])].sort((a,b) => a-b);
  const exclusive = {};
  for (let i=1;i<points.length;i++) {
    const [a,b] = [points[i-1], points[i]];
    const leaf = main.filter(s => s.fromMs <= a && s.toMs >= b)
      .sort((x,y) => (x.toMs-x.fromMs)-(y.toMs-y.fromMs))[0];
    const key = leaf?.name ?? 'FunctionCall self/unlabeled';
    exclusive[key] = (exclusive[key] || 0) + b-a;
  }
  row.trace = { anchor, sameThreadExclusive: exclusive,
    sameThreadTimeline: main, overlappingOtherThreads: spans.filter(s => !onThread(s)) };
  return row;
});
console.log(JSON.stringify(rows, null, 2));

