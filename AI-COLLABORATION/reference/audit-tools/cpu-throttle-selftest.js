const assert = require('node:assert/strict');
const { requestedRate, applyCpuThrottle, cpuThrottleStatus } = require('./lib/cpu-throttle');

async function main() {
  assert.equal(requestedRate(undefined), null);
  assert.equal(requestedRate('20'), 20);
  for (const value of ['', '0', '21', '2.5', 'NaN', ' 4']) assert.throws(() => requestedRate(value));
  const calls = [];
  const page = { context: () => ({ newCDPSession: async target => {
    assert.equal(target, page);
    return { send: async (name, params) => calls.push([name, params]), detach: async () => calls.push('detach') };
  } }) };
  const release = await applyCpuThrottle(page, '4');
  assert.deepEqual(cpuThrottleStatus(page), { requested: 4, applied: 4 });
  await release();
  assert.deepEqual(calls, [['Emulation.setCPUThrottlingRate', { rate: 4 }],
    ['Emulation.setCPUThrottlingRate', { rate: 1 }], 'detach']);
  let detached = false;
  const unsupported = { context: () => ({ newCDPSession: async () => ({
    send: async () => { throw Error('unsupported'); }, detach: async () => { detached = true; }
  }) }) };
  await assert.rejects(applyCpuThrottle(unsupported, '4'), /could not be applied/);
  assert.deepEqual(cpuThrottleStatus(unsupported), { requested: 4, applied: null });
  assert.equal(detached, true);
  console.log('14 passed, 0 failed');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
