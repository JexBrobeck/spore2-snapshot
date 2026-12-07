// Build 72b: the Next box, opened, is not covered by the powers bar: every point inside it is the box itself, and its text scrolls.
const path = require('path');
const { openTray } = require('./trays.js');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
  const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  await s(5000); await openTray(page, 'journal');
  const r = await page.evaluate(async () => {
    const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click();
    const a = document.getElementById('advice'), t = document.getElementById('advicetext');
    t.textContent = 'Plants are established but no animals yet. They arise in the sea once there is plankton and about 3% oxygen, over tens of millions of years: turn on deep time for a million years a step, or build the first animal in the Cells view. '.repeat(2);
    if (!a.classList.contains('open')) a.click(); await new Promise(r => setTimeout(r, 400));
    const b = a.getBoundingClientRect(), bad = [];
    for (let i = 1; i < 6; i++) for (let j = 1; j < 4; j++) { const x = b.left + (b.width * i) / 6, y = b.top + (b.height * j) / 4, el = document.elementFromPoint(x, y); if (!el || !(el === a || a.contains(el))) bad.push(`${Math.round(x)},${Math.round(y)}:${el ? el.className || el.tagName : 'none'}`); }
    const before = a.scrollTop; a.scrollTop = 60; const moved = a.scrollTop - before;
    return { bad, w: Math.round(b.width), h: Math.round(b.height), sh: a.scrollHeight, moved };
  });
  await page.screenshot({ path: path.join(__dirname, 'results', 'v_advice_open.png') });
  check('Opened, nothing covers the Next box', r.bad.length === 0, 'all 15 points hit the box', r.bad.join(' ') || `all clear (${r.w}×${r.h})`);
  check('Its long text scrolls', r.sh <= r.h + 20 || r.moved > 0, 'scrolls', `scrollHeight ${r.sh}, moved ${r.moved}`);
  log(pass + ' passed, ' + fail + ' failed');
};
