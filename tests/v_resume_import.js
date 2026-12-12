// UX01-F1 production paths (GPT-R71-F1, F2): the real Load button and the real import panel, each used while boot is still
// decoding its own choice, and an import that fails after the world is back (partial) or whose goal window does not balance.
// Run with Q= (production page):  Q= W=430 H=932 node tests/serve.js tests/v_resume_import.js   (about 4 minutes)
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  /* through the page's own host, as in the other resume probes: probeDecode delays boot's decode (host.decodeRecord), and every
     restore is logged with the stored-form hash of what was restored and when; the game's code runs unchanged */
  await page.addInitScript(() => { let real = null; try { Object.defineProperty(window, '__save', { configurable: true, get: () => real, set: v => {
    const or = v.restoreGame, oi = v.idb;
    v.idb = (mode, fn) => { const slow = +(sessionStorage.getItem('probeSlow') || 0); return slow > 0 && mode === 'readonly' ? new Promise(r => setTimeout(() => r(oi(mode, fn)), slow)) : oi(mode, fn); };
    v.restoreGame = g => { (window.__restores = window.__restores || []).push({ h: window.Saves ? window.Saves.hash(g) : null, t: Date.now() }); return or(g); };
    v.decodeRecord = async b => { const d = +(sessionStorage.getItem('probeDecode') || 0); if (d) await new Promise(r => setTimeout(r, d)); return window.Saves.open(b); };
    real = v; } }); } catch (e) {} });
  const ready = () => page.waitForFunction(() => window.__save && window.Saves && window.__planet, null, { timeout: 60000 });
  const flag = (k, v) => page.evaluate(([k, v]) => { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, String(v)); }, [k, v]);
  const restores = () => page.evaluate(() => (window.__restores || []).slice());
  const now = () => page.evaluate(() => Date.now());
  const storedWorld = k => page.evaluate(async k => { const r = await window.__save.idb('readwrite', st => st.get(k)); return r ? window.Saves.hash((await window.Saves.open(r.bytes)).g) : null; }, k);
  /* GPT-R73-F2: a record is compared by a SHA-256 digest of its persisted bytes, not by its time stamp and size */
  const rec = () => page.evaluate(async () => { const r = await window.__save.idb('readwrite', st => st.get('auto')); if (!r) return null;
    const d = new Uint8Array(await crypto.subtle.digest('SHA-256', r.bytes)); return { when: r.meta.when, size: r.bytes.length, sha: Array.from(d, b => b.toString(16).padStart(2, '0')).join('') }; });
  const holding = () => page.evaluate(() => window.Saves.holding());
  const msg = () => page.evaluate(() => ((document.getElementById('savemsg') || {}).textContent || '').trim());
  const gameTab = () => page.evaluate(() => { const t = document.querySelector('#tabs [data-tab="game"]'); if (t) t.click(); const d = document.querySelector('[data-dock="game"]'); if (d) d.click(); });
  const fxText = await page.evaluate(async () => (await fetch('tests/fixtures/realms.s2w.txt')).text()).catch(() => null);
  const importViaPanel = async backed => {
    await gameTab(); await page.waitForTimeout(400);
    await page.evaluate(() => { const c = document.getElementById('svimpclose'); if (c) c.click(); }); await page.waitForTimeout(200);
    await page.evaluate(() => document.getElementById('svimport').click()); await page.waitForTimeout(300);
    await page.evaluate(t => { const a = document.getElementById('svpaste'); a.value = t; a.dispatchEvent(new Event('input', { bubbles: true })); }, fxText);
    await page.evaluate(() => document.getElementById('svcheck').click());
    const got = await page.waitForFunction(() => { const b = document.getElementById('svload'); return b && !b.disabled; }, null, { timeout: 30000 }).then(() => true, () => false);
    if (!got) { log('import panel never offered Load; panel says:', JSON.stringify(await page.evaluate(() => ((document.getElementById('svimp') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 300))), '| savemsg', JSON.stringify(await msg())); return false; }
    await page.evaluate(b => document.getElementById(b ? 'svload' : 'svloadunbacked').click(), backed);
    return true;
  };
  await ready();
  const sb0 = page.locator('[data-act="start"]'); if (await sb0.count() && await sb0.first().isVisible()) await sb0.first().click();
  await ready(); await page.waitForTimeout(3000);
  const fx = await page.evaluate(async t => window.Saves.hash((await window.Saves.open(t)).g), fxText);
  /* setup: slot1 holds S; the autosave holds a later world A and is the newest, so boot chooses A */
  await page.evaluate(() => window.Saves.saveTo('slot1', 'probe', true)); await page.waitForTimeout(1500); const S = await storedWorld('slot1');
  await page.evaluate(() => __runSteps(48)); await page.evaluate(() => window.Saves.autosave('', true)); await page.waitForTimeout(1500); const A = await storedWorld('auto');
  ok(!!S && !!A && S !== A && !!fx && fx !== A, 'setup: slot1, the newer autosave and the import fixture are three different worlds');

  // 1. the real Load button, tapped twice, while boot is still decoding the autosave: the player's slot1 stands
  await flag('probeDecode', 6000); await page.reload(); await ready(); await page.waitForTimeout(800);
  await gameTab(); await page.waitForTimeout(400); const t1 = await now();
  await page.evaluate(() => document.querySelector('#svslots [data-sv="load"][data-slot="slot1"]').click()); await page.waitForTimeout(700); /* a second tap inside 450 ms is taken as the same tap */
  await page.evaluate(() => document.querySelector('#svslots [data-sv="load"][data-slot="slot1"]').click());
  await page.waitForTimeout(9000); await flag('probeDecode', null);
  const R1 = (await restores()).filter(x => x.t >= t1);
  log('restores after the Load taps:', JSON.stringify(R1.map(x => [x.h === S ? 'slot1' : x.h === A ? 'autosave' : x.h])), '| holding', await holding());
  ok(R1.length === 1 && R1[0].h === S && !(await holding()), 'the real Load button during boot\'s decode: slot1 is restored once and boot restores nothing after it');

  // 2. the real import panel, backed, while boot is still decoding: the imported world stands, and the autosave then holds it
  await page.evaluate(() => window.Saves.autosave('', true)); await page.waitForTimeout(600);
  await page.evaluate(async () => { const r = await window.__save.idb('readwrite', st => st.get('auto')); r.meta.when = Date.now() + 60000; await window.__save.idb('readwrite', st => st.put(r, 'auto')); });
  const A2 = await storedWorld('auto');
  await flag('probeDecode', 8000); await page.reload(); await ready(); await page.waitForTimeout(500);
  const t2 = await now(); await importViaPanel(true);
  await page.waitForTimeout(11000); await flag('probeDecode', null);
  const R2 = (await restores()).filter(x => x.t >= t2), auto2 = await page.evaluate(async () => { const r = await window.__save.idb('readwrite', st => st.get('auto')); return r ? (await window.Saves.open(r.bytes)).preview : null; });
  const fxPrev = await page.evaluate(async t => (await window.Saves.open(t)).preview, fxText);
  log('restores after the import:', JSON.stringify(R2.map(x => x.h === fx ? 'import' : x.h === A2 ? 'autosave' : x.h)), '| autosave now holds', JSON.stringify(auto2 && { planet: auto2.planet, year: auto2.year }), '| fixture', JSON.stringify({ planet: fxPrev.planet, year: fxPrev.year }), '| holding', await holding());
  ok(R2.length === 1 && R2[0].h === fx && !(await holding()), 'the real backed import during boot\'s decode: the import is restored once and boot restores nothing after it');
  /* GPT-R73-F2: this check claims lineage, not exact identity: the world keeps running between the import and its autosave */
  ok(!!auto2 && auto2.planet === fxPrev.planet && auto2.year >= fxPrev.year && (await storedWorld('auto')) !== A2, 'the autosave after the import holds the imported world (same planet, same or later year), not the waiting one');

  // 3. GPT-R71-F2: an import that fails after the world is back writes nothing and keeps protection, even with no hold before
  const before3 = await rec(); const h3a = await holding();
  await page.evaluate(() => { window.__realGoalsLoad = Goals.load; Goals.load = () => { throw new Error('probe: goals failed'); }; });
  await importViaPanel(true); await page.waitForTimeout(3000);
  await page.evaluate(() => { Goals.load = window.__realGoalsLoad; });
  const m3 = await msg(), h3 = await holding(), w3 = await page.evaluate(() => window.Saves.autosave('')), after3 = await rec();
  log('hold before', h3a, '| savemsg', JSON.stringify(m3), '| holding', h3, '| unforced autosave wrote', w3, '| autosave', JSON.stringify({ before: before3, after: after3 }));
  ok(h3a === false && /only in part/.test(m3) && h3 === true && w3 === false && after3.sha === before3.sha, 'a partial import keeps the partial-load warning, schedules no write, and protects the existing autosave byte for byte');

  // 4. GPT-R71-F2: a backed import whose goal window does not balance keeps protection and writes nothing
  await page.evaluate(() => { window.Saves.commitReplacement('probe reset'); });
  await page.evaluate(() => window.Saves.autosave('', true)); await page.waitForTimeout(800); const before4 = await rec();
  await page.evaluate(() => { window.__realRelease = Goals.release; Goals.release = () => false; });
  await importViaPanel(true); await page.waitForTimeout(3000);
  await page.evaluate(() => { Goals.release = window.__realRelease; });
  const m4 = await msg(), h4 = await holding(); await page.waitForTimeout(1000); const w4 = await page.evaluate(() => window.Saves.autosave('')), after4 = await rec();
  log('savemsg', JSON.stringify(m4), '| holding', h4, '| unforced autosave wrote', w4, '| autosave', JSON.stringify({ before: before4, after: after4 }));
  ok(/goal record could not be released/.test(m4) && h4 === true && w4 === false && after4.sha === before4.sha, 'an import whose window does not balance keeps protection and the existing autosave is untouched');
  // 5. GPT-R73-F1: a slow manual load that a later New Game overtakes applies nothing; the New Game owns the world, the hold and the status
  await page.evaluate(() => window.Saves.commitReplacement('probe reset'));
  await gameTab(); await page.waitForTimeout(400);
  await flag('probeSlow', 4000); const t5 = await now();
  await page.evaluate(() => document.querySelector('#svslots [data-sv="load"][data-slot="slot1"]').click()); await page.waitForTimeout(700);
  await page.evaluate(() => document.querySelector('#svslots [data-sv="load"][data-slot="slot1"]').click()); await page.waitForTimeout(300);
  await page.evaluate(() => { const b = document.getElementById('newgame'); if (b) b.click(); }); await page.waitForTimeout(600);
  const sb5 = page.locator('[data-act="start"]'); if (await sb5.count()) await sb5.first().click();
  await page.waitForTimeout(1500); const tNG5 = await now(); const seed5 = await page.evaluate(() => __planet.p.seed); /* busy() builds the new game on a later frame */
  await page.waitForTimeout(7000); await flag('probeSlow', null);
  const R5 = (await restores()).filter(x => x.t >= t5), m5 = await msg(), h5 = await holding(), seed5b = await page.evaluate(() => __planet.p.seed);
  const w5 = await page.evaluate(() => window.Saves.autosave('')); await page.waitForTimeout(1500); const st5 = await storedWorld('auto');
  log('restores after the slow Load:', JSON.stringify(R5.map(x => [x.h === S ? 'slot1' : x.h, x.t >= tNG5 ? 'after New Game' : 'before'])), '| seed kept', seed5b === seed5, '| holding', h5, '| savemsg', JSON.stringify(m5), '| autosave wrote', w5, '| stored is slot1', st5 === S);
  ok(R5.length === 0 && seed5b === seed5 && h5 === false && !/^Loaded Slot 1/.test(m5) && w5 === true && st5 !== S, 'a slow manual load overtaken by a New Game applies nothing; the New Game is kept and autosaved');
  log('scope: these checks show refusal of new writes during the hold; a write already queued before a hold was raised is not exercised here');
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
