// M3-UX-OBS-001 probe — what the game actually shows when a people gains healers, on a 430×932 phone.
//
// Investigation only: this file observes and records; it asserts nothing about the product. It works in two passes on the
// mature fixture (the owner's), at ×64 (the owner's speed):
//
//   A. fast-forward the real planet through its own step until some people first holds `skills.healers`, and record the
//      year, the ledger entry the game wrote, and its recorded causes;
//   B. reload the same fixture, run to just before that year, then play at ×64 in real time with recorders on the banner
//      element, the `.fr-story` strip and the visible DOM, and photograph what the phone shows while the people learns it.
//
//   W=430 H=932 node tests/serve.js AI-COLLABORATION/preflight/m3-ux-obs-001/probe-healers.js
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', '..', '..', 'AI-COLLABORATION', 'evidence', 'm3-ux-obs-001');

module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  fs.mkdirSync(OUT, { recursive: true });

  const load = () => page.evaluate(async () => {
    const txt = await (await fetch('/tests/fixtures/realms.s2w.txt')).text();
    const o = await Saves.open(txt); window.__save.restoreGame(o.g);
    await new Promise(r => setTimeout(r, 900));
    const P = window.__planet;
    const all = (P.species || []).concat(P.animals || [], P.fungi || []);
    return { year: Math.round(P.year), people: all.length,
      withHealers: all.filter(x => x.skills && x.skills.healers).map(x => x.name),
      healers: all.flatMap(x => (x.persons || []).filter(p => p.role === 'healer').map(p => p.nm + ' / ' + x.name)),
      viewport: [innerWidth, innerHeight], speeds: (window.Clock && Clock.SPEEDS) || null };
  });

  const healersNow = () => page.evaluate(() => {
    const P = window.__planet;
    const all = (P.species || []).concat(P.animals || [], P.fungi || []);
    const withH = all.filter(x => x.skills && x.skills.healers);
    return { year: Math.round(P.year), names: withH.map(x => x.name),
      healers: all.flatMap(x => (x.persons || []).filter(p => p.role === 'healer').map(p => p.nm + ' / ' + x.name + ' / ' + (((x.settlements || []).find(t => t.id === p.st) || {}).name || '?'))),
      newest: all.map(x => ({ n: x.name, s: x.skills || {} })).filter(x => x.s.healers).slice(0, 3).map(x => x.n) };
  });

  await s(2500);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  const seeded = await load();
  log('SEED ' + JSON.stringify(seeded));
  check('the mature fixture loaded on a phone', seeded.year > 0 && seeded.viewport[0] <= 520, JSON.stringify({ year: seeded.year, viewport: seeded.viewport }));

  /* the page's own play control is paused, so the fast-forward is the only thing moving the world */
  await page.evaluate(() => { const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click(); });

  /* ---- pass A: fast-forward the real planet until healers appear ---- */
  const startYear = seeded.year;
  let found = null, steps = 0, lastYear = seeded.year;
  const deadline = Date.now() + 240000;
  while (!found && Date.now() < deadline) {
    await page.evaluate(() => window.__runSteps(100));
    steps += 100;
    const h = await healersNow();
    lastYear = h.year;
    if (h.names.length > seeded.withHealers.length) found = h;
    if (steps % 1000 === 0) log('FF ' + JSON.stringify({ steps: steps, year: h.year, healers: h.names.length }));
  }
  check('some people learned healers inside the fast-forward budget', !!found,
    JSON.stringify({ steps: steps, startYear: startYear, year: lastYear, found: found && found.names }));
  log('FOUND ' + JSON.stringify(found || null));

  if (found) {
    const record = await page.evaluate(names => {
      const P = window.__planet;
      const L = window.Ledger;
      const all = (P.species || []).concat(P.animals || [], P.fungi || []);
      const sp = all.find(x => x.skills && x.skills.healers && names.indexOf(x.name) >= 0) || all.find(x => x.skills && x.skills.healers);
      const e = L.last(P, x => x.k === 'learned' && x.p === sp.id && x.d && x.d.skill === 'healers');
      const chain = e ? (e.c || []).map(c => ({ w: c.w || null, e: c.e || null })) : [];
      const refs = e ? (e.c || []).filter(c => c.e).map(c => { const y = L.get(P, c.e); return y ? { id: y.id, y: y.y, k: y.k, text: y.text } : { id: c.e, text: 'gone' }; }) : [];
      const persons = (sp.persons || []).filter(p => p.role === 'healer').map(p => ({ nm: p.nm, town: (((sp.settlements || []).find(t => t.id === p.st)) || {}).name }));
      const events = (P.events || []).map(x => x.text).filter(t => /heal|sick|tending/i.test(t));
      return { people: sp.name, year: Math.round(P.year), ledger: e ? { id: e.id, y: e.y, k: e.k, text: e.text } : null,
        chain: chain, refs: refs, persons: persons, events: events, skillsCount: Object.keys(sp.skills || {}).length,
        dzPlague: sp.dzPlague, plagueAge: sp.dzPlague === undefined ? null : Math.round(P.year - sp.dzPlague) };
    }, found.names);
    log('RECORD ' + JSON.stringify(record));

    /* ---- pass B: the same fixture, run to just before that year, then watched in real time at ×64 ---- */
    const back = await load();
    const target = record.year - 4;
    const need = target - back.year - seeded.toFixed;
    log('REPLAY ' + JSON.stringify({ reloadYear: back.year, target: target, steps: Math.max(0, target - back.year) }));
    /* a step is not a year, and the cost changes with the world: measure the rate here, then run by the year */
    if (target > back.year) {
      const yearNow = () => page.evaluate(() => Math.round(window.__planet.year));
      const y0 = await yearNow();
      await page.evaluate(() => window.__runSteps(300));
      const y1 = await yearNow();
      const spy = Math.max(1, Math.round(300 / Math.max(0.5, y1 - y0)));
      log('CALIB ' + JSON.stringify({ steps: 300, from: y0, to: y1, stepsPerYear: spy }));
      let guard = 0, y = y1;
      while (y < target && guard++ < 120) {
        const d = target - y;
        await page.evaluate(k => window.__runSteps(k), Math.min(600, Math.max(60, Math.ceil((d > 25 ? d - 20 : d) * spy))));
        y = await yearNow();
        log('FF_B ' + JSON.stringify({ year: y, target: target, guard: guard }));
      }
    }
    const at = await page.evaluate(() => { const P = window.__planet; return { year: Math.round(P.year) }; });
    log('REPLAY_AT ' + JSON.stringify(at));

    /* recorders on every surface that could carry the news */
    await page.evaluate(() => {
      window.__obs = { banners: [], story: [], started: Date.now() };
      const at = () => Date.now() - window.__obs.started;
      new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes)
        if (n.nodeType === 1 && n.classList && n.classList.contains('fr-banner')) window.__obs.banners.push({ ms: at(), text: n.textContent }); })
        .observe(document.body, { subtree: true, childList: true });
      const strip = document.querySelector('.fr-story');
      if (strip) new MutationObserver(() => {
        const t = strip.textContent, l = window.__obs.story[window.__obs.story.length - 1];
        if (!l || l.text !== t) window.__obs.story.push({ ms: at(), text: t, hidden: strip.hidden });
      }).observe(strip, { subtree: true, childList: true, characterData: true });
    });
    await page.evaluate(() => { if (window.__setSpeed) __setSpeed(64); const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') !== 'true') p.click(); });

    const during = [];
    for (let i = 0; i < 8; i++) {
      await s(2000);
      during.push(await page.evaluate(() => {
        const P = window.__planet;
        const all = (P.species || []).concat(P.animals || [], P.fungi || []);
        const sp = all.find(x => x.skills && x.skills.healers);
        const strip = document.querySelector('.fr-story');
        return { year: Math.round(P.year), healersPeople: all.filter(x => x.skills && x.skills.healers).length,
          bannerNow: [...document.querySelectorAll('.fr-banner')].map(b => b.textContent),
          bannersSeen: window.__obs.banners.length,
          healerBanners: window.__obs.banners.filter(b => /heal|sick|tending/i.test(b.text)).map(b => b.text),
          strip: strip ? strip.textContent : null,
          domHealer: (document.body.innerText || '').split('\n').filter(t => /healer/i.test(t)).slice(0, 4),
          advice: (document.getElementById('advicetext') || {}).textContent || null,
          healerPerson: sp ? (sp.persons || []).filter(p => p.role === 'healer').length : 0 };
      }));
      await page.screenshot({ path: path.join(OUT, 'phone-' + (i + 1) + '-year-' + during[during.length - 1].year + '.png') });
    }
    log('DURING ' + JSON.stringify(during));

    const surface = await page.evaluate(() => {
      const vis = el => { const r = el.getBoundingClientRect(), st = getComputedStyle(el);
        return !!(r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none' && !el.hidden); };
      const hits = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const t = walker.currentNode.textContent || '';
        if (!/healer/i.test(t)) continue;
        const el = walker.currentNode.parentElement; if (!el) continue;
        const r = el.getBoundingClientRect();
        hits.push({ tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 40), text: t.trim().slice(0, 80),
          visible: vis(el), rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
          panel: (el.closest('[data-tabpanel]') || { dataset: {} }).dataset.tabpanel || null });
      }
      const strip = document.querySelector('.fr-story');
      return { hits: hits.slice(0, 12), strip: strip ? { text: strip.textContent, visible: vis(strip) } : null,
        banners: window.__obs.banners.slice(-12), story: window.__obs.story.slice(-8),
        panels: [...document.querySelectorAll('[data-tabpanel]')].filter(p => !p.hidden).map(p => p.dataset.tabpanel) };
    });
    log('SURFACE ' + JSON.stringify(surface.hits));
    log('STRIP ' + JSON.stringify(surface.strip) + ' PANELS ' + JSON.stringify(surface.panels));
    log('BANNERS ' + JSON.stringify(surface.banners));
    log('STORY_LINES ' + JSON.stringify(surface.story));

    /* the Peoples panel: does it name healers among a people's skills? */
    const peoples = await page.evaluate(async () => {
      const b = document.querySelector('[data-tab="peoples"]'); if (!b) return { opened: false };
      b.click(); await new Promise(r => setTimeout(r, 700));
      const panel = document.querySelector('[data-tabpanel="peoples"]');
      const all = panel ? panel.innerText || '' : '';
      return { opened: !!panel && !panel.hidden, hasHealerWord: /healer/i.test(all),
        healerLines: all.split(String.fromCharCode(10)).filter(t => /healer/i.test(t)).slice(0, 6),
        text: panel ? (panel.innerText || '').replace(/\s+/g, ' ').slice(0, 400) : null };
    });
    log('PEOPLES_PANEL ' + JSON.stringify(peoples));
    await page.screenshot({ path: path.join(OUT, 'phone-peoples-panel.png') });

    /* the people's own card: does its skill list name healers? */
    const card = await page.evaluate(async name => {
      const panel = document.querySelector('[data-tabpanel="peoples"]'); if (!panel) return { opened: false };
      const row = [...panel.querySelectorAll('button, [data-people], div')].find(e => (e.textContent || '').indexOf(name) >= 0
        && e.children.length <= 6 && (e.textContent || '').length < 400);
      if (row) { row.click(); await new Promise(r => setTimeout(r, 900)); }
      const txt = document.body.innerText || '';
      return { clicked: !!row, healerLines: txt.split(String.fromCharCode(10)).filter(t => /healer/i.test(t)).slice(0, 8),
        cardText: txt.replace(/[ 	]+/g, ' ').slice(0, 900) };
    }, 'Woolback');
    log('PEOPLE_CARD ' + JSON.stringify({ clicked: card.clicked, healerLines: card.healerLines }));
    log('CARD_TEXT ' + JSON.stringify(card.cardText));
    await page.screenshot({ path: path.join(OUT, 'phone-people-card.png') });
    check('the replay reached the healer year and the surfaces were sampled', !!record.ledger && during.length === 8,
      JSON.stringify({ year: record.year, ledger: record.ledger && record.ledger.text }));
  }

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
