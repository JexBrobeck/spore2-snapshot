// M3-UX-OBS-001 probe B — the strip's own candidate list at the year healers are learned.
//
// The main probe watches the screen. This one asks the product's own story engine what it had to offer at that moment:
// `Story.candidates(P)` is the exact list the 30-second strip chooses from, with the rank each candidate carries. It
// exists to quote the strip's wording for a healer discovery, and the rank it competes at.
//
//   W=430 H=932 node tests/serve.js AI-COLLABORATION/preflight/m3-ux-obs-001/probe-strip.js
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  await s(2500);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !w.hidden) w.click(); });
  await page.evaluate(async () => {
    const txt = await (await fetch('/tests/fixtures/realms.s2w.txt')).text();
    const o = await Saves.open(txt); window.__save.restoreGame(o.g);
    await new Promise(r => setTimeout(r, 900));
    const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click();
  });

  let found = null;
  for (let i = 0; i < 90 && !found; i++) {
    await page.evaluate(() => window.__runSteps(100));
    const h = await page.evaluate(() => {
      const P = window.__planet;
      const all = (P.species || []).concat(P.animals || [], P.fungi || []);
      const withH = all.filter(x => x.skills && x.skills.healers);
      return { year: Math.round(P.year), names: withH.map(x => x.name) };
    });
    if (h.names.length) found = h;
  }
  check('healers were reached for the strip probe', !!found, JSON.stringify(found || null));
  if (!found) { log(pass + ' passed, ' + fail + ' failed'); return { passed: pass, failed: fail }; }

  /* the learning year, then the years after it: a discovery candidate has a three-year window, and its year test is
     read against the history's last year, which can lag the world by one */
  let hit = null, dumps = [];
  for (let i = 0; i < 6 && !hit; i++) {
    if (i) await page.evaluate(() => window.__runSteps(80));
    const dump = await page.evaluate(() => {
      const P = window.__planet;
      const cs = window.Story.candidates(P) || [];
      const healer = cs.filter(c => /heal/i.test(c.text));
      const all = (P.species || []).concat(P.animals || [], P.fungi || []);
      const sp = all.find(x => x.skills && x.skills.healers);
      const hist = P.hist || [];
      return { year: Math.round(P.year), histLast: hist.length ? hist[hist.length - 1].y : null,
        skill: sp && sp.skills.healers ? { year: sp.skills.healers.year, taught: sp.skills.healers.taught, q: sp.skills.healers.q } : null,
        count: cs.length, healer: healer,
        all: cs.map(c => c.rank + ':' + c.kind + ':' + c.text).slice(0, 10) };
    });
    dumps.push(dump);
    log('STRIP_YEAR ' + JSON.stringify({ year: dump.year, histLast: dump.histLast, skill: dump.skill, count: dump.count, all: dump.all }));
    if (dump.healer.length) hit = dump;
  }
  log('HEALER_CANDIDATE ' + JSON.stringify(hit ? hit.healer : []));
  check('the strip offered a healer discovery candidate in the years around the learning', !!hit,
    JSON.stringify(dumps.map(d => ({ year: d.year, healer: d.healer.length }))));

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
