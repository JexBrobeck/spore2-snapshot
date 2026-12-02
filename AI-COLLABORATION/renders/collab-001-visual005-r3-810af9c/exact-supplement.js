const base = require('./supplement');
const {check} = require('./rectangle-controls');
module.exports = async (page, log) => {
  const result = await base(page, log);
  const controls = await check(page);
  const ok = controls.hit.join(',') === 'true,false,false,true' &&
    controls.viewport.join('x') === process.env.W + 'x' + process.env.H;
  log((ok ? 'PASS ' : 'FAIL ') + 'Real rectangle pairs at exact viewport ' + JSON.stringify(controls));
  return {passed:result.passed+Number(ok),failed:result.failed+Number(!ok)};
};
