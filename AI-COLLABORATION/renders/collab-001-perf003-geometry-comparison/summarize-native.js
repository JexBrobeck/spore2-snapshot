const fs = require('node:fs');
const { strict: assert } = require('node:assert');

function exclusive(frame) {
  const sums = {};
  const children = new Map();
  for (const row of frame.rows) {
    const siblings = children.get(row.parent) || [];
    siblings.push(row);
    children.set(row.parent, siblings);
  }
  for (const [index, row] of [[null, { ...frame, name: 'unlabeled' }], ...frame.rows.entries()]) {
    const inclusive = row.end - row.start;
    const owned = (children.get(index) || []).reduce((sum, child) => sum + child.end - child.start, 0);
    assert.ok(inclusive >= -1e-6 && inclusive - owned >= -1e-6, 'invalid span nesting');
    const bucket = sums[row.name] ||= { inclusive: 0, exclusive: 0, calls: 0 };
    bucket.inclusive += inclusive;
    bucket.exclusive += Math.max(0, inclusive-owned);
    bucket.calls++;
  }
  return sums;
}
function summarize(input) {
  return input.windows.map(w => ({
    pair: w.pair, detailed: w.detailed, failure: w.failure, errors: w.errors,
    observations: w.observations.map(o => {
      if (o.first) return { entry: o.entry, before: o.before, after: o.after,
        firstMs: o.first.end-o.first.start, triggerMs: o.trigger.end-o.trigger.start,
        first: exclusive(o.first), trigger: exclusive(o.trigger), visual: o.visual };
      const intervals = o.stamps.slice(1).map((stamp,i) => stamp-o.stamps[i]).sort((a,b) => a-b);
      const meanFrame = o.frames.reduce((sum,f) => sum+f.end-f.start,0) / o.frames.length;
      const total = {};
      for (const frame of o.frames) {
        for (const [name, bucket] of Object.entries(exclusive(frame))) {
          const combined = total[name] ||= { inclusive: 0, exclusive: 0, calls: 0 };
          for (const key of Object.keys(combined)) combined[key] += bucket[key];
        }
      }
      return { entry:o.entry, before:o.before, elapsed:o.ended-o.started, distinct:new Set(o.stamps).size,
        frames:o.frames.length, p95:intervals[Math.ceil(intervals.length*.95)-1],
        max:intervals.at(-1), meanFrame, total };
    })
  }));
}
if (require.main === module) console.log(JSON.stringify(summarize(JSON.parse(fs.readFileSync(process.argv[2],'utf8'))),null,2));
module.exports = { exclusive, summarize };
