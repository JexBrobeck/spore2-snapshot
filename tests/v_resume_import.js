// UX01-F1 production paths (GPT-R71-F1, F2): the real Load button and the real import panel, each used while boot is still
// decoding its own choice, and an import that fails after the world is back (partial) or whose goal window does not balance.
// Run with Q= (production page):  Q= W=430 H=932 node tests/serve.js tests/v_resume_import.js   (about 6 minutes)
// SENTINEL-R74-F29: case 5's slow read is a scheduling control, not a claim about how play behaves. IndexedDB reads are asynchronous,
// so a read that resolves after a later tap is a legal ordering; the control makes that ordering happen every run instead of rarely.
// SENTINEL-R74-F30: the backed path writes and verifies its recovery copy before it replaces anything, so its speed is never a
// risk to the copy; case 2 now records that the copy exists before the replacement, and case 6 covers the superseded copy.
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  /* through the page's own host, as in the other resume probes: probeDecode delays boot's decode (host.decodeRecord), and every
     restore is logged with the stored-form hash of what was restored and when; the game's code runs unchanged */
  await page.addInitScript(() => { let real = null; try { Object.defineProperty(window, '__save', { configurable: true, get: () => real, set: v => {
    const or = v.restoreGame, oi = v.idb;
    /* SENTINEL-R74-F31: probeFailStage makes a write to a staging key fail, so the recovery copy's failure path can be reached. */
    v.idb = (mode, fn) => { const slow = +(sessionStorage.getItem('probeSlow') || 0); const failStage = sessionStorage.getItem('probeFailStage') === '1';
      const wrap = st => failStage && mode === 'readwrite' ? new Proxy(st, { get(t, p) { if (p === 'put') return (rec, key) => { if (typeof key === 'string' && key.indexOf('import-backup-stage-') === 0) throw new Error('probe: stage write failed'); return t.put(rec, key); }; const v2 = t[p]; return typeof v2 === 'function' ? v2.bind(t) : v2; } }) : st;
      const go = () => oi(mode, st => fn(wrap(st)));
      return slow > 0 && mode === 'readonly' ? new Promise(r => setTimeout(() => r(go()), slow)) : go(); };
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
  const holding = () => page.evaluate(() => typeof window.Saves.holding === 'function' ? window.Saves.holding() : 'absent'); /* a build before UX01-F1 has no holding() */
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
  /* SENTINEL-R74-F31: the failing copy write resolves in a fraction of a second, so the overtake must run in the same task as
     the Load click; that is the only ordering in which a superseded failure can happen. */
  const confirmWithOvertake = async () => {
    await gameTab(); await page.waitForTimeout(400);
    await page.evaluate(() => { const c = document.getElementById('svimpclose'); if (c) c.click(); }); await page.waitForTimeout(200);
    await page.evaluate(() => document.getElementById('svimport').click()); await page.waitForTimeout(300);
    await page.evaluate(t => { const a = document.getElementById('svpaste'); a.value = t; a.dispatchEvent(new Event('input', { bubbles: true })); }, fxText);
    await page.evaluate(() => document.getElementById('svcheck').click());
    const got = await page.waitForFunction(() => { const b = document.getElementById('svload'); return b && !b.disabled; }, null, { timeout: 30000 }).then(() => true, () => false);
    if (!got) return false;
    await page.evaluate(() => { document.getElementById('svload').click(); if (window.Saves.commitReplacement) window.Saves.commitReplacement('probe overtake'); });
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
  /* SENTINEL-R74-F30: the backed path wrote and verified its copy before it replaced anything, so the copy exists and is not the import */
  const bk2 = await storedWorld('import-backup');
  ok(bk2 !== null && bk2 !== fx, 'the backed import left a recovery copy of the world from before it replaced anything');

  // 3. GPT-R71-F2: an import that fails after the world is back writes nothing and keeps protection, even with no hold before
  const before3 = await rec(); const h3a = await holding();
  await page.evaluate(() => { window.__realGoalsLoad = Goals.load; Goals.load = () => { throw new Error('probe: goals failed'); }; });
  await importViaPanel(true); await page.waitForTimeout(3000);
  await page.evaluate(() => { Goals.load = window.__realGoalsLoad; });
  const m3 = await msg(), h3 = await holding(), w3 = await page.evaluate(() => window.Saves.autosave('')), after3 = await rec();
  log('hold before', h3a, '| savemsg', JSON.stringify(m3), '| holding', h3, '| unforced autosave wrote', w3, '| autosave', JSON.stringify({ before: before3, after: after3 }));
  ok(h3a === false && /only in part/.test(m3) && h3 === true && w3 === false && after3.sha === before3.sha, 'a partial import keeps the partial-load warning, schedules no write, and protects the existing autosave byte for byte');

  // 4. GPT-R71-F2: a backed import whose goal window does not balance keeps protection and writes nothing
  await page.evaluate(() => { if (window.Saves.commitReplacement) window.Saves.commitReplacement('probe reset'); });
  await page.evaluate(() => window.Saves.autosave('', true)); await page.waitForTimeout(800); const before4 = await rec();
  await page.evaluate(() => { window.__realRelease = Goals.release; Goals.release = () => false; });
  await importViaPanel(true); await page.waitForTimeout(3000);
  await page.evaluate(() => { Goals.release = window.__realRelease; });
  const m4 = await msg(), h4 = await holding(); await page.waitForTimeout(1000); const w4 = await page.evaluate(() => window.Saves.autosave('')), after4 = await rec();
  log('savemsg', JSON.stringify(m4), '| holding', h4, '| unforced autosave wrote', w4, '| autosave', JSON.stringify({ before: before4, after: after4 }));
  ok(/goal record could not be released/.test(m4) && h4 === true && w4 === false && after4.sha === before4.sha, 'an import whose window does not balance keeps protection and the existing autosave is untouched');
  /* SENTINEL-R74-F28: the source slot is verified immediately before case 5 races on it, so an empty or replaced slot1
     cannot make that case pass for the wrong reason or fail for a setup reason. */
  const slot1At5 = await storedWorld('slot1');
  ok(slot1At5 === S, 'setup before case 5: slot1 still holds the world the case loads');

  // 5. GPT-R73-F1: a slow manual load that a later New Game overtakes applies nothing; the New Game owns the world, the hold and the status
  await page.evaluate(() => window.Saves.commitReplacement ? window.Saves.commitReplacement('probe reset') : 'absent');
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
  /* 6. SENTINEL-R74-F26, F31, F32, F33: superseded imports. The control shows the failure path still speaks when it owns the choice;
     the superseded case shows the copy kept and labelled, no status, and no delayed write. */
  /* case 4 leaves the goal record held until a reload, and a held window refuses every later import, so case 6 starts from a
     fresh page; boot then opens the newest save by itself, as the successor does, and the hold is free again. */
  await page.reload(); await ready(); await page.waitForTimeout(3000);
  await page.evaluate(() => window.Saves.commitReplacement ? window.Saves.commitReplacement('probe reset') : 'absent');
  await flag('probeFailStage', 1);
  await importViaPanel(true); await page.waitForTimeout(3500);
  const m6a = await msg();
  ok(/Could not verify a recovery copy/.test(m6a), 'a recovery copy that cannot be verified says so while the import is still the choice');
  await flag('probeFailStage', null);
  await page.evaluate(() => { const m = document.getElementById('savemsg'); if (m) m.textContent = ''; }); /* the control's own message must not be read as this case's */
  await flag('probeFailStage', 1); await flag('probeSlow', 3000);
  const started6b = await confirmWithOvertake();
  await page.waitForTimeout(6000);
  const m6b = await msg(), note6 = await page.evaluate(() => localStorage.getItem('spore2.backupNote') || '');
  await flag('probeFailStage', null); await flag('probeSlow', null);
  log('superseded failed import: savemsg', JSON.stringify(m6b), '| backup note', JSON.stringify(note6));
  ok(started6b && !/Could not verify a recovery copy/.test(m6b) && !/did not finish/.test(m6b), 'a superseded import publishes no status about a copy it can no longer describe');
  /* the kept-copy case: a copy that was promoted before the choice moved is labelled, and the slot says where it came from */
  await page.evaluate(() => window.Saves.commitReplacement ? window.Saves.commitReplacement('probe reset') : 'absent');
  await flag('probeSlow', 3000);
  await importViaPanel(true); await page.waitForTimeout(700);
  await page.evaluate(() => window.Saves.commitReplacement ? window.Saves.commitReplacement('probe overtake') : 'absent');
  await page.waitForTimeout(6000); await flag('probeSlow', null);
  const m6c = await msg(), note6c = await page.evaluate(() => localStorage.getItem('spore2.backupNote') || ''), bk6 = await storedWorld('import-backup');
  log('kept copy: savemsg', JSON.stringify(m6c), '| note', JSON.stringify(note6c), '| copy', bk6 === null ? 'none' : 'present');
  ok(bk6 !== null && /a later choice overtook/.test(note6c), 'a copy promoted before a later choice is kept and the slot is labelled');
  ok(!/^Loaded the world from/.test(m6c) && !/^Autosave is waiting/.test(m6c), 'the superseded import says nothing it did not do and schedules no write');

  /* 7. SENTINEL-R74-F27: a manual load a later choice overtook returns its own value, not false */
  await page.evaluate(() => window.Saves.commitReplacement ? window.Saves.commitReplacement('probe reset') : 'absent');
  await flag('probeSlow', 2500);
  const l7 = await page.evaluate(async () => { const p = window.Saves.loadFrom('slot1'); await new Promise(r => setTimeout(r, 200)); if (window.Saves.commitReplacement) window.Saves.commitReplacement('probe overtake'); return p; });
  await page.waitForTimeout(3000); await flag('probeSlow', null);
  log('superseded manual load returned', JSON.stringify(l7));
  ok(l7 === 'stale', 'a manual load a later choice overtook returns stale, so no caller reads it as an empty slot or a failed load');

  /* 8. SENTINEL-R76-F37: the label belongs to the copy. A copy that an import replaces leaves no label behind, even when that
     import then loads only in part and returns before any status is written. */
  await page.evaluate(() => window.Saves.commitReplacement ? window.Saves.commitReplacement('probe reset') : 'absent');
  const note8a = await page.evaluate(() => localStorage.getItem('spore2.backupNote') || '');
  await page.evaluate(() => { window.__realGoalsLoad = Goals.load; Goals.load = () => { throw new Error('probe: goals failed'); }; });
  await importViaPanel(true); await page.waitForTimeout(4000);
  await page.evaluate(() => { Goals.load = window.__realGoalsLoad; });
  const note8 = await page.evaluate(() => localStorage.getItem('spore2.backupNote') || ''), bk8 = await storedWorld('import-backup');
  log('replaced copy: label before', JSON.stringify(note8a), '| after', JSON.stringify(note8), '| copy', bk8 === null ? 'none' : 'present');
  ok(note8a.length > 0 && bk8 !== null && note8 === '', 'the label is cleared when its copy is replaced, so no label describes a copy that is gone');

  log('scope: these checks show refusal of new writes during the hold; a write already queued before a hold was raised is not exercised here');
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
