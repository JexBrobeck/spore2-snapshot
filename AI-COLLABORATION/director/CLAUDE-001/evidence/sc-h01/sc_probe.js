// SC-H01 discriminator (evidence only, never registered). Mirrors v_stepclock's setup, then:
//  ARM U (unmodified shape): half in one evaluate, completing call in the next; records state at the END of the
//        half evaluate and at the START of the completing evaluate, so any autonomous advancement in between shows.
//  ARM S (synchronized): pause via the real Play button, then half + completing call inside ONE evaluate.
module.exports = async (page, log) => {
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await page.waitForTimeout(6000);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await page.evaluate(() => { if (window.__sheet) __sheet('powers'); }); await page.waitForTimeout(300);
  if (await page.evaluate(() => __sys().creative)) await page.click('#creative');
  await page.evaluate(() => { if (window.__sheet) __sheet(null); }); await page.waitForTimeout(200);
  log('SC-PROBE creative=' + await page.evaluate(() => __sys().creative));
  const snap = `(() => { const p = __planet; return { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0, half: !!p._half, playing: document.getElementById('play').getAttribute('aria-pressed') }; })()`;
  const drive = () => page.evaluate(() => { const p = __planet; p.splitSteps = true; let n = 0; while (n < 300 && !(p._job && p._job.length)) { __test.step(); n++; } return n; });
  // ARM U
  await drive();
  const half = await page.evaluate((snap) => { const p = __planet; p.splitSteps = true;
    for (let i = 0; i < 12; i++) { const r = __test.step(); if (r === false) return { end: eval(snap) }; } return null; }, snap);
  const comp = await page.evaluate((snap) => { const start = eval(snap); const r = __test.step(); return { start, r, z: eval(snap) }; }, snap);
  const moved = half && (half.end.s !== comp.start.s || half.end.t !== comp.start.t || half.end.half !== comp.start.half);
  const U = { halfFound: !!half, autonomousBetween: !!moved, end: half && half.end, start: comp.start, r: comp.r, ds: comp.z.s - comp.start.s };
  log('SC-PROBE U ' + JSON.stringify(U));
  // ARM S
  await page.evaluate(() => { const b = document.getElementById('play'); if (b.getAttribute('aria-pressed') === 'true') b.click(); });
  await page.waitForTimeout(300);
  await drive();
  const S = await page.evaluate((snap) => { const p = __planet; p.splitSteps = true; const dt = 1 / (window.STEPS_PER_YEAR || 48);
    for (let i = 0; i < 12; i++) { const a = eval(snap); const r = __test.step(); const m = eval(snap);
      if (r === false) { const r2 = __test.step(); const z = eval(snap);
        return { playing: a.playing, halfUntouched: a.t === m.t && a.b === m.b && a.s === m.s, r2, ds: z.s - m.s, dtOk: Math.abs((z.t - m.t) - dt) < 1e-9, paid: z.b - m.b }; } }
    return null; }, snap);
  log('SC-PROBE S ' + JSON.stringify(S));
  const sOk = S && S.playing === 'false' && S.halfUntouched && S.r2 === true && S.ds === 1 && S.dtOk && S.paid > 0;
  log((sOk ? 1 : 0) + ' passed, ' + (sOk ? 0 : 1) + ' failed');
};
