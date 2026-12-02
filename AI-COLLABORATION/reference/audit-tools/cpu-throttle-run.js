const { applyCpuThrottle, cpuThrottleStatus } = require('./lib/cpu-throttle');
const targets = {
  preflight: './preflight', descent: './descent-attribution', smoke: './cpu-throttle-browser'
};

module.exports = async (page, log) => {
  const target = targets[process.env.AUDIT_TARGET];
  if (!target || !Object.hasOwn(targets, process.env.AUDIT_TARGET)) throw Error('Invalid AUDIT_TARGET');
  if (process.env.AUDIT_CPU === undefined) throw Error('AUDIT_CPU is required for a throttled audit');
  if (process.env.GITHUB_ACTIONS === 'true') {
    const provenance = require('./lib/provenance').verifyHostedProvenance();
    console.log('Audit provenance:', JSON.stringify(provenance));
  }
  let release;
  try { release = await applyCpuThrottle(page, process.env.AUDIT_CPU); }
  catch (error) {
    console.log('Audit CPU target failed:', JSON.stringify(cpuThrottleStatus(page)));
    throw error;
  }
  console.log('Audit CPU target:', JSON.stringify(cpuThrottleStatus(page)));
  try { return await require(target)(page, log); }
  finally { await release(); }
};
