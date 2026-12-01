const { applyCpuThrottle, cpuThrottleStatus } = require('./lib/cpu-throttle');

module.exports = async (page, log) => {
  const primary = cpuThrottleStatus(page);
  const fresh = await page.context().newPage();
  try {
    const release = await applyCpuThrottle(fresh, '4');
    try {
      await fresh.goto('about:blank');
      const secondary = cpuThrottleStatus(fresh);
      console.log('CPU target evidence', JSON.stringify({ primary, secondary }));
      if (primary.requested !== 4 || primary.applied !== 4 || secondary.requested !== 4 || secondary.applied !== 4) {
        throw Error('Expected both browser targets to acknowledge CPU=4');
      }
    } finally { await release(); }
  } finally { await fresh.close(); }
  log('1 passed, 0 failed');
};
