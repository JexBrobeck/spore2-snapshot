const gate = require(require('node:path').resolve('tests/v_visual005_r3.js'));
module.exports = async (page, log) => {
  const resize = page.setViewportSize.bind(page);
  page.setViewportSize = async ({width, height}) => {
    await resize({width, height:width === 360 ? 800 : height});
    log('Measured viewport ' + await page.evaluate(() => innerWidth + 'x' + innerHeight));
  };
  try { return await gate(page, log); }
  finally { page.setViewportSize = resize; }
};
