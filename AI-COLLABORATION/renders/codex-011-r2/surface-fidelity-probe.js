const path = require('node:path');
const rf = require(path.resolve('tests/rendered-frame.js'));
const gate = require(path.resolve('tests/v_3d_surface.js'));

module.exports = async (page, log) => {
  const verify = rf.verify;
  rf.verify = function (...args) {
    const result = verify.apply(this, args);
    console.log('R2_FIDELITY', JSON.stringify({ stats: result.stats, failures: result.failures }));
    return result;
  };
  try { return await gate(page, log); }
  finally { rf.verify = verify; }
};
