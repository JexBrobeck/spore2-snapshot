const path = require('node:path');
const { waitForBootstrap } = require(path.join(process.env.GEOMETRY_BOOT, 'bootstrap-readiness'));
module.exports = async (page, log) => {
  await waitForBootstrap(page);
  return require(path.resolve('tests', process.env.GEOMETRY_GATE))(page, log);
};
