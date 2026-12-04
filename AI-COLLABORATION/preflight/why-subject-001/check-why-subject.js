// WHY-SUBJECT-001 checks. Run: NODE_PATH=... bun tests/serve.js AI-COLLABORATION/preflight/why-subject-001/check-why-subject.js
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '../../..');
const FX = ['living', 'ancient', 'wartorn'].map(n => fs.readFileSync(path.join(ROOT, `tests/fixtures/${n}.s2w.txt`), 'utf8'));

module.exports = async (page, log) => {
  const s = ms => page.waitForTimeout(ms);
  let pass = 0, fail = 0;
  const check = (n, ok, detail) => { if (ok) pass++; else fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n}${detail ? ' — ' + detail : ''}`); };
  await s(3200);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click(); });

  const all = [];
  for (const text of FX) {
    await page.evaluate(async t => { const o = await Saves.open(t); Saves.apply(o, 'fixture'); }, text);
    await s(250);
    const list = await page.evaluate(() => Story.candidates(__planet).map(c => ({ kind: c.kind, key: c.key, text: c.text, sub: c.sub })));
    all.push(...list);
  }
  // a fresh world after 30 s at x16
  await page.reload();
  await s(3200);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') !== 'true') pl.click(); const b = document.querySelector('.fr-speed [data-x="16"]'); if (b) b.click(); });
  await s(30000);
  await page.evaluate(() => { const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); });
  await s(300);
  all.push(...await page.evaluate(() => Story.candidates(__planet).map(c => ({ kind: c.kind, key: c.key, text: c.text, sub: c.sub }))));

  const synth = await page.evaluate(() => {
    const P = __planet, h = P.hist || [], b = h.length ? h[h.length - 1] : { y: P.year };
    const Q = Object.create(Object.getPrototypeOf(P)); Object.assign(Q, P);
    const q0 = Object.assign({}, b, { y: P.year - 1, landRain: 1000, plants: 60 });
    const q1 = Object.assign({}, b, { y: P.year, landRain: 700, plants: 40 });
    Q.hist = [q0, q1];
    const list = Story.candidates(Q).map(c => ({ kind: c.kind, key: c.key, text: c.text, sub: c.sub }));
    const old = window.__planet, out = {}; window.__planet = Q;
    for (const c of list) {
      const ex = Story.explain(Q, c.sub);
      if (/^Rain on land/.test(c.text)) out.rain = { line: c.text, sub: c.sub, title: ex.title, observation: ex.observation, none: ex.none, steps: (ex.steps || []).map(s => s.text) };
      if (/^Plant cover/.test(c.text)) out.plant = { line: c.text, sub: c.sub, title: ex.title, observation: ex.observation, none: ex.none, steps: (ex.steps || []).map(s => s.text) };
    }
    window.__planet = old;
    return { list, out };
  });
  all.push(...synth.list);

  // WS-01: each climate line names the measure its subject opens
  const want = t => /Rain on land/.test(t) ? ['climate', 'rain'] : /Plant cover/.test(t) ? ['climate', 'plants'] : /Global mean temperature|world is (warming|cooling)/.test(t) ? ['climate', 'T'] : /Ice (cover|is)/.test(t) ? ['climate', 'ice'] : /sea/i.test(t) ? ['climate', 'sea'] : null;
  const mis = all.filter(c => { const w = want(c.text); return w && !(c.sub && c.sub.type === w[0] && c.sub.what === w[1]); }).map(c => ({ text: c.text, sub: c.sub }));
  const climateN = all.filter(c => want(c.text)).length;
  check('WS-01 every climate line opens its own measure', climateN > 0 && mis.length === 0, JSON.stringify({ climateN, mis }));

  // WS-02: rain line's What happened is the rain series with the line's start/end values
  const rain = synth.out.rain || {};
  const nums = rain.line ? (rain.line.replace(/,/g, '').match(/[\d.]+/g) || []) : [];
  check('WS-02 rain line: What happened cites the rain series, same start/end', /^Rain on land/.test(rain.title) && nums.length >= 2 && rain.observation.replace(/,/g, '').includes(nums[0]) && rain.observation.replace(/,/g, '').includes(nums[1]), JSON.stringify({ line: rain.line, title: rain.title, observation: rain.observation, none: rain.none, steps: rain.steps }));

  // WS-03: plant-cover line opens the existing plants explanation
  const plant = synth.out.plant || {};
  check('WS-03 plant-cover line opens the plants explanation', /^Plant cover on land/.test(plant.title) && !/^Global mean temperature/.test(plant.title) && (plant.steps || []).length > 0, JSON.stringify({ line: plant.line, title: plant.title, observation: plant.observation, none: plant.none, steps: plant.steps }));

  // WS-04: singular/plural year grammar in every candidate line
  const bad = all.filter(c => { const m = c.text.match(/ in (\d+) years?\.$/); return m && ((+m[1] === 1 && !/ in 1 year\.$/.test(c.text)) || (+m[1] !== 1 && / in \d+ year\.$/.test(c.text))); }).map(c => c.text);
  check('WS-04 "in 1 year" singular and "in N years" plural', bad.length === 0, JSON.stringify({ bad }));

  // WS-05: the same synthetic scenario produces the identical key order as base 61b09cd
  const BASE_KEYS = ['ord:Plant cover', 'ord:Rain on land'];
  const keys = synth.list.map(c => c.key);
  check('WS-05 candidate keys and order unchanged from base', JSON.stringify(keys) === JSON.stringify(BASE_KEYS), JSON.stringify({ keys }));

  // WS-06: protected files byte-identical, world fingerprint unchanged after every sheet is opened
  const protectedDiff = cp.execSync('git diff --name-only 61b09cd -- sim.js culture.js saves.js speech.js tests references', { cwd: ROOT, encoding: 'utf8' }).trim();
  const before = await page.evaluate(() => Saves.hash(Saves.snapshot()));
  const subs = all.filter((c, i) => all.findIndex(x => x.key === c.key) === i).slice(0, 15).map(c => c.sub);
  await page.evaluate(subs => { for (const sub of subs) { try { Story.show(sub); } catch (e) {} } }, subs);
  const after = await page.evaluate(() => Saves.hash(Saves.snapshot()));
  check('WS-06 protected files identical and sheets do not change the world', protectedDiff === '' && before === after, JSON.stringify({ protectedDiff, before, after, sheets: subs.length }));

  return { passed: pass, failed: fail };
};
