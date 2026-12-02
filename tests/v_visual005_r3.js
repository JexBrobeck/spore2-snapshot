// VISUAL-005 r3 page checks (Chromium via tests/serve.js).
//   node tests/serve.js tests/v_visual005_r3.js
// What is new in r3: the rail/crumb clearance is a real two-dimensional rectangle test at three widths, with a
// positive control (two rectangles that do overlap must be detected) and a negative control (separated rectangles
// must not be). The r2 vertical-only assertion (rail.bottom > clock.top) is superseded: it could pass while the two
// elements still intersected horizontally.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  const measure = () => page.evaluate(() => {
    const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const hit = (a, b) => !!a && !!b && a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
    const rail = document.querySelector('.fr-atlas'), time = document.querySelector('.fr-time'), crumbs = document.getElementById('crumbs');
    const R = rect(rail), T = rect(time), C = rect(crumbs);
    const zero = { l: 0, t: 0, r: 0, b: 0 };
    return {
      railTime: hit(R, T), railCrumbs: hit(R, C), crumbsTime: hit(C, T),
      // controls: a rectangle always intersects itself (positive); a zero-size rectangle never does (negative)
      positive: hit(R, R), negative: hit(R, zero),
      clip: [rail && rail.scrollWidth > rail.clientWidth + 1, crumbs && crumbs.scrollWidth > crumbs.clientWidth + 1],
      w: innerWidth, rects: { R, T, C }
    };
  });

  await s(4000);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(600);

  for (const width of [360, 400, 1400]) {
    await page.setViewportSize({ width, height: 850 });
    await s(700);
    const m = await measure();
    check(`No 2-D overlap at ${width}px (rail/time, rail/crumbs, crumbs/time)`,
      !m.railTime && !m.railCrumbs && !m.crumbsTime, JSON.stringify(m.rects));
    check(`Rect intersection detects an overlap at ${width}px (positive control)`, m.positive === true);
    check(`Rect intersection ignores a separated pair at ${width}px (negative control)`, m.negative === false);
    check(`The rail and the trail are not clipped at ${width}px`, !m.clip[0] && !m.clip[1], JSON.stringify(m.clip));
  }

  const nav = await page.evaluate(() => { const el = document.getElementById('crumbs'); return { role: el.getAttribute('role'), name: el.getAttribute('aria-label') }; });
  check('The trail is a named navigation landmark', nav.role === 'navigation' && /Location trail/.test(nav.name || ''), JSON.stringify(nav));

  const two = await page.evaluate(async () => {
    window.__setTool('moveland'); await new Promise(r => setTimeout(r, 900));
    const a = window.__atlasArm, txt = document.querySelector('.fr-arm-t').textContent, x = document.querySelector('.fr-arm-x').getAttribute('aria-label');
    window.__setTool('inspect'); return { text: txt, cancel: x, stage: a && a.twoStage };
  });
  check('A two-stage tool says cancelling cannot undo an effect already made',
    two.stage === true && /cannot undo a land move already made/.test(two.text) && /stops the remaining tap/.test(two.cancel), two.text);

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
