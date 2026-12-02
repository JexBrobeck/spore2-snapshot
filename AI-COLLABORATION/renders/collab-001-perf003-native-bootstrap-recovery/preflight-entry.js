const path = require('node:path');
const { waitForBootstrap } = require('./bootstrap-readiness');
module.exports = async (page, log) => {
  await waitForBootstrap(page);
  return require(path.resolve('AI-COLLABORATION/reference/audit-tools/cpu-throttle-run'))(page, log);
};
