const rates = new WeakMap();

function requestedRate(value) {
  if (value === undefined) return null;
  if (!/^[0-9]+$/.test(String(value)) || Number(value) < 1 || Number(value) > 20) {
    throw new Error('CPU must be a whole number from 1 to 20');
  }
  return Number(value);
}

async function applyCpuThrottle(page, value) {
  const requested = requestedRate(value);
  const status = { requested, applied: null };
  rates.set(page, status);
  if (requested === null) return async () => {};
  let session;
  try {
    session = await page.context().newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate', { rate: requested });
    status.applied = requested;
  } catch (error) {
    if (session) await session.detach().catch(() => {});
    throw new Error('CPU throttle could not be applied at rate ' + requested, { cause: error });
  }
  return async () => {
    try { await session.send('Emulation.setCPUThrottlingRate', { rate: 1 }); }
    finally { await session.detach(); }
  };
}

function cpuThrottleStatus(page) {
  return { ...rates.get(page) };
}

module.exports = { requestedRate, applyCpuThrottle, cpuThrottleStatus };
