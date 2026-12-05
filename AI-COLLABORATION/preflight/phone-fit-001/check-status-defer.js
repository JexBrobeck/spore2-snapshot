// PF-R2-F01 focused control — the deferred save status.
// Run: NODE_PATH=... W=400 H=850 bun tests/serve.js AI-COLLABORATION/preflight/phone-fit-001/check-status-defer.js
// The guard is driven with a double on window.__fingerBusy (the same function the page's writers consult), not with a
// synthetic touch: this control is about message ordering, and the touch side is PF-10's own subject.
module.exports = async (page, log) => {
  const s = ms => page.waitForTimeout(ms);
  let pass = 0, fail = 0;
  const check = (n, ok, detail) => { if (ok) pass++; else fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n}${detail ? ' — ' + detail : ''}`); };

  await page.waitForFunction(() => window.Saves && window.__planet && document.getElementById('savemsg'));
  await s(1200);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click(); });
  await s(400);

  const r = await page.evaluate(async () => {
    const el = document.getElementById('savemsg');
    const delay = ms => new Promise(res => setTimeout(res, ms));
    el.textContent = 'status-defer start'; el.dataset.kind = '';
    const real = window.__fingerBusy;
    let busy = true;
    window.__fingerBusy = () => busy;             /* a finger is down for the whole first half of this control */
    const seen = [];
    const obs = new MutationObserver(() => { const t = el.textContent; if (!seen.length || seen[seen.length - 1] !== t) seen.push(t); });
    obs.observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['data-kind'] });

    const older = await Saves.saveTo('slot1', 'status-defer older');
    await delay(150);
    const newer = await Saves.saveTo('slot2', 'status-defer newer');
    const afterOlder = { text: el.textContent, seen: seen.length };
    await delay(400);                              /* both 350 ms retries have come due while the guard is still up */
    const afterNewer = { text: el.textContent, seen: seen.length };
    busy = false;                                  /* the lift */
    await delay(1600);                             /* every retry chain has fired at least three times */
    obs.disconnect();
    window.__fingerBusy = real;
    return { older, newer, afterOlder, afterNewer, seen, final: el.textContent, kind: el.dataset.kind };
  });

  const quiet = r.afterOlder.seen === 0 && r.afterNewer.seen === 0 && r.afterOlder.text === 'status-defer start' && r.afterNewer.text === 'status-defer start';
  check('PF-R2-F01a no savemsg mutation while the guard is active', quiet, JSON.stringify({ afterOlder: r.afterOlder, afterNewer: r.afterNewer }));

  /* Two statuses waited for the same lift, so two retries existed. The fix lets exactly one of them publish — the newer
     one, whichever retry happens to come due first — and drops the other. The pre-fix code publishes both, in an order set
     by their retry phases, so "exactly one, and it is the newer" is the phase-independent form of the contract. */
  const isOlder = t => /Slot 1/.test(t), isNewer = t => /Slot 2/.test(t);
  const published = r.seen.filter(t => isOlder(t) || isNewer(t));
  check('PF-R2-F01b a newer status supersedes an older deferred one (exactly one publishes, and it is the newer)',
    published.length === 1 && isNewer(published[0]),
    JSON.stringify({ seen: r.seen, published }));

  check('PF-R2-F01c the latest message is the one on screen after release', isNewer(r.final) && !isOlder(r.final) && r.kind === 'ok',
    JSON.stringify({ final: r.final, kind: r.kind }));

  return { passed: pass, failed: fail };
};
