const fs = require('node:fs');
const run = require('./perf004-dynamic');

module.exports = async (page, log) => {
  const output = process.env.QA_CPU_PROFILE;
  if (!output) throw Error('Set QA_CPU_PROFILE to a durable output path');
  const session = await page.context().newCDPSession(page);
  await session.send('Profiler.enable');
  await session.send('Profiler.start');
  let tally;
  try {
    await run(page, (...args) => { tally = args; });
  } finally {
    const { profile } = await session.send('Profiler.stop');
    fs.writeFileSync(output, JSON.stringify(profile));
    await session.detach();
  }
  log(...tally);
};
