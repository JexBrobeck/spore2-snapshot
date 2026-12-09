# DRAFT — LS-HARN-06: S-04.journal follows the authoritative record

Status: draft only. The harness fix is not applied. This document is evidence on the playtest branch; the
patch goes onto the next pin after DIR-D287, together with S-02, S-09, S-13 and the LS-ZOOM-01 fix.
Scope: `AI-COLLABORATION/preflight/layout-shell-001/check-layout-shell.js` and
`AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js`. Harness only; no product file changes.

## Why the current check fails (547edbc, 430x932 / 390x844)

`S-04.journal` does two things the product does not promise:

1. It takes the expected subject from the row's **visible words**:
   `Story.subjectForText(window.__planet, srcText)`. Any row whose words happen to contain a town name
   becomes a `town`, even when the producer recorded the row as an `event` (seen: asked town 51,
   shown event 173; asked town 50, shown event 172). The expectation is inferred, so the assertion fails
   on a correct product.
2. It collects the Why? buttons once (`const whys = ...slice(0,3)`), then clicks them one by one with a
   450 ms wait between clicks. The Journal is repainted on its 900 ms ingest beat and when the tray opens.
   A repaint clears `#ls-journal-list` (`jList.textContent = ''`) and builds new rows and new buttons.
   A button collected before that repaint is detached, and its click does not reach the delegated handler
   on `jList` (`frame.js:588`). The check reads whatever card was left, so a dead control can read as a
   stale pass (390 log: one row asked null, shown null). This is the same class as the dead Why? in
   AUD-D283.

The authoritative record already exists in the page. `window.__journal().entries` returns the entries as
recorded, each with `id` (the row's `data-j`), `lid` (ledger id, the row's `data-jlid`) and `sub` (the
subject the producer kept, or `null`). For a row with a ledger id the authority is the ledger record
itself: `window.Ledger.get(window.__planet, lid)` returns the entry, and `Story.whyById` opens
`{type:'event', id: lid}` (`story.js:359-361`). The Journal's `sub` is then a claim to compare with the
ledger, not the source of the expectation. For a row without a ledger id the authority is `sub`, which
the row handler opens (`frame.js:584-592`). The harness must use both, and re-find the control on the
current row at click time.

## Edit 1 — check-layout-shell.js: replace the Journal block (lines ~982-1006)

Before:

```js
      /* --- Journal: two Why? resolve to DISTINCT subjects, and each opened sheet IS that subject --- */
      const j = await openTray('journal');
      const whys = j ? [...j.querySelectorAll('button,[role="button"]')].filter(e => e.tagName === 'BUTTON' && /why/i.test(L.name(e))).slice(0, 3) : [];
      const rows = [];
      for (const w of whys) {
        w.click(); await sleep(450);
        const card = document.querySelector('.st-why, [data-why]');
        const txt = card ? card.textContent.replace(/\s+/g, ' ').trim() : '';
        const src = w.closest('li,div');
        const srcText = src ? src.textContent.trim() : '';
        let asked = null, shown = null;
        try { asked = window.Story && Story.subjectForText ? Story.subjectForText(window.__planet, srcText) : null; } catch (e) {}
        try { shown = card && card.dataset && card.dataset.subject ? JSON.parse(card.dataset.subject) : (card && window.__whySubject) || null; } catch (e) {}
        if (!shown && window.__lastWhy && window.__lastWhy.sub) shown = window.__lastWhy.sub;
        rows.push({ asked: asked ? { kind: asked.kind || asked.type, id: asked.id } : null, shown: shown ? { kind: shown.kind || shown.type, id: shown.id } : null, card: txt.slice(0, 60) });
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(220);
      }
      const ids = rows.map(r => r.asked && r.asked.id).filter(v => v != null);
      out.journal = { opened: !!j, whys: whys.length, rows,
        distinct: new Set(ids.map(String)).size >= 2,
        matches: rows.length > 0 && rows.every(r => r.asked && r.shown && String(r.asked.id) === String(r.shown.id)) };
      await closeAll();
```

After:

```js
      /* --- Journal: every Why? opens ITS OWN row's recorded subject ---
         LS-HARN-06 (AUD-D283 / DIR-D285): (1) the expected subject is the one the producer recorded for the
         row, never a reading of the row's words. For a row with a ledger id it is the LEDGER's own record
         (Ledger.get(P, lid) → {type:'event', id: lid}), and the Journal's sub is compared with it; for a
         row without one it is window.__journal().entries[].sub, keyed by the row's data-j;
         (2) the current Why? control is found and clicked in ONE page task, so a repaint between them
         cannot leave a dead reference; (3) __lastWhy is cleared before each click, so an answer to the
         previous row can never stand in for this one. A row whose record has no subject must answer
         "not recorded", and is not counted as a subject comparison. */
      const j = await openTray('journal');
      const journalRows = await rq(() => {
        const list = document.getElementById('ls-journal-list');
        if (!list) return [];
        const recs = (window.__journal ? (window.__journal().entries || []) : []);
        const world = window.Story && Story.worldOf ? Story.worldOf(window.__planet) : null;
        return [...list.querySelectorAll('li[data-j]')].slice(0, 3).map(li => {
          const rec = recs.find(e => e.id === li.dataset.j) || null;
          const sub = rec && rec.sub ? rec.sub : null;
          const lid = rec && rec.lid != null ? rec.lid : (li.dataset.jlid || null);
          const L = lid != null && window.Ledger && window.Ledger.get ? window.Ledger.get(window.__planet, +lid) : null;
          /* the authoritative subject: the ledger's own record for a ledger id, else the Journal's kept sub */
          const auth = L ? { kind: 'event', id: L.id, w: null }
            : (sub ? { kind: sub.kind || sub.type, id: sub.id, w: sub.w === undefined ? null : String(sub.w) } : null);
          return { j: li.dataset.j, jlid: lid == null ? null : String(lid), hasLid: lid != null, ledgerFound: !!L,
            sub: sub ? { kind: sub.kind || sub.type, id: sub.id, w: sub.w === undefined ? null : String(sub.w) } : null,
            auth,
            world: world === null ? null : String(world),
            text: (li.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) };
        });
      });
      const rows = [];
      for (const want of journalRows) {
        /* one task: find the row as it is NOW, read its current recorded subject, click its current Why? */
        const got = await rq(id => {
          const list = document.getElementById('ls-journal-list');
          const li = list && [...list.querySelectorAll('li[data-j]')].find(x => x.dataset.j === id);
          if (!li) return { found: false };
          const b = li.querySelector('.ls-why');
          if (!b) return { found: true, why: false };
          const live = b.isConnected && !b.disabled && !b.closest('[hidden]');
          window.__lastWhy = null;                 /* no stale answer may pass for this row */
          b.click();
          const card = document.querySelector('.st-why');
          const open = !!(card && !card.hidden && card.getClientRects().length);
          const last = window.__lastWhy || null;
          const shown = last && last.sub ? last.sub : null;
          return { found: true, why: true, live, cardOpen: open, none: !!(last && last.ex && last.ex.none),
            shown: shown ? { kind: shown.kind || shown.type, id: shown.id } : null,
            card: (last && last.ex && last.ex.title) ? String(last.ex.title).slice(0, 60) : '' };
        }, want.j);
        rows.push({ asked: want.auth, askedWorld: want.world, shown: got.shown || null, ...got, j: want.j, jlid: want.jlid,
          hasLid: want.hasLid, ledgerFound: want.ledgerFound, subSeen: want.sub, rowText: want.text });
        await rq(() => { const c = document.querySelector('.st-why'); if (c) c.hidden = true; });
        await sleep(220);
      }
      /* a row is comparable only when its authoritative record names a subject; a Journal sub's world token
         must be this world's, while a ledger id is resolved in this world by construction */
      const cmp = rows.filter(r => r.asked && r.asked.id != null
        && (r.hasLid ? r.ledgerFound : (r.asked.w === null || r.askedWorld === null || r.asked.w === r.askedWorld)));
      out.journal = { opened: !!j, whys: rows.filter(r => r.found && r.why).length, rows,
        comparable: cmp.length,
        distinct: new Set(cmp.map(r => String(r.asked.id))).size >= 2,
        dead: rows.filter(r => r.found && r.why && (!r.live || !r.cardOpen)).map(r => r.j),
        /* a row whose kept sub is not the ledger event it names: reported, and a product finding, not a harness one */
        subMismatch: rows.filter(r => r.hasLid && r.ledgerFound && (!r.subSeen || String(r.subSeen.id) !== String(r.asked.id) || r.subSeen.kind !== 'event')).map(r => r.j),
        matches: cmp.length >= 1 && cmp.every(r => r.cardOpen && r.shown && String(r.asked.id) === String(r.shown.id)),
        note: 'asked is the ledger record for a row with a lid (else __journal().entries[].sub); subSeen is the Journal sub; shown is __lastWhy.sub from the click just made' };
      await closeAll();
```

Keep the assertion at line 1158 unchanged in form; it now reads:

```js
    assert('S-04.journal', !!(j4.opened && j4.whys >= 1 && j4.matches), J(j4));
```

A clean run on 547edbc should now PASS at 430x932 and 390x844 even when the
recorded subject is an `event` and the row's words also name a town. If a row's
Why? is missing or dead, `why`/`cardOpen` make `matches` false and `dead` names
the row.

## Edit 2 — check-layout-shell.js: replace the stale `whywrong` plant (line ~574)

The current `whywrong` patches `Story.whyForText`. Since DIR-D262 D the Journal
rows call `Story.show(e.sub)` / `Story.whyById(...)` directly (`frame.js:584-592`),
so `whywrong` no longer bites `S-04.journal` and is a MISSED control.

Before:

```js
      case 'whywrong': { if (!window.Story || !Story.whyForText) return done('no Story API', false); const first = (Story.candidates(window.__planet) || [])[0]; Story.whyForText = function (text) { return Story.show(first, text); }; return done('every Why? opening the same first subject', true); }
```

After (same key, same TARGET, now scoped to the Journal and still a real mutation):

```js
      /* LS-HARN-06: the wrong-subject plant must reach the trigger the Journal actually uses. The row handler
         calls Story.show(the recorded subject); this wrapper opens ANOTHER row's recorded subject instead,
         but only for a click inside #ls-journal-list, so the advice card and every other Why? stay honest. */
      case 'whywrong': {
        if (!window.Story || !Story.show || !window.__journal) return done('no Story API', false);
        const real = Story.show.bind(Story);
        document.addEventListener('click', ev => { window.__lsWhyInJournal = !!(ev.target.closest && ev.target.closest('#ls-journal-list')); }, true);
        Story.show = function (sub, lead) {
          const fromJournal = !!window.__lsWhyInJournal; window.__lsWhyInJournal = false;
          if (fromJournal && sub) {
            const list = document.getElementById('ls-journal-list');
            const recs = (window.__journal().entries || []);
            const other = list ? [...list.querySelectorAll('li[data-j]')]
              .map(li => recs.find(e => e.id === li.dataset.j)).filter(e => e && e.sub)
              .find(e => String(e.sub.id) !== String(sub.id) || String(e.sub.kind || e.sub.type) !== String(sub.kind || sub.type)) : null;
            if (other) return real(other.sub, lead);
          }
          return real(sub, lead);
        };
        return done('every Journal Why? opening another recorded entry\'s subject', !!document.getElementById('ls-journal-list'));
      }
```

## Edit 3 — check-layout-shell.js: add the dead-Why? plant (after `whywrong`)

```js
      /* LS-HARN-06: the dead-control plant. It leaves every row and its words in place and disables the
         only control that can answer, so a reference taken before the repaint (or a disabled control) can
         never open the subject. The fixed check must report cardOpen false and fail, not read a stale card. */
      case 'whydead': {
        const kill = () => document.querySelectorAll('#ls-journal-list .ls-why').forEach(b => {
          if (!b.disabled) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); b.tabIndex = -1; }
        });
        const iv = setInterval(kill, 60); kill();
        return done('every Journal Why? control disabled, so no click can open its subject', !!document.getElementById('ls-journal-list'));
      }
```

A disabled button does not dispatch a click, so neither the old stale reference
nor a fresh reference can open a card. The fixed check clears `__lastWhy` before
each click and requires `cardOpen`, so it fails with `dead` naming every row.

## Edit 4 — run-layout-shell.js: register the new plant (TARGET, line ~39)

```js
  whywrong: 'S-04.journal',
  whydead: 'S-04.journal',
```

`whywrong` keeps its key and target. `whydead` is new. Both are scoped by the
runner's `ONLY` to S-04, and both must EARN against a clean twin that is green.

## How each AUD-D283 condition is met

| Condition | Where | Evidence |
| --- | --- | --- |
| expected subject from the authoritative record | `journalRows` reads `window.__journal().entries`, keyed by `li.dataset.j`; uses `rec.sub`; never calls `subjectForText` | asked event 173 stays event 173 even when the row's words say "Sylhya"; a town row asks town |
| Expected subject for a ledger row from the ledger | `journalRows` builds `auth` from `Ledger.get(P, lid)` → `{kind:'event', id}`; `asked` is `auth`, `subSeen` is the Journal sub, and `subMismatch` names a row where they disagree | a clean run on 547edbc: `asked.id` equals the ledger id for every lid row; `subMismatch` is empty unless the product keeps a different sub |
| Why? re-found after each repaint | the find, the `__lastWhy = null`, and `b.click()` happen in one `rq` task on the row's **current** `.ls-why`; the row is re-selected by `data-j` every iteration | a repaint between iterations cannot detach the control; `live` requires `isConnected && !disabled` |
| plant for a wrong subject | `whywrong`, rewritten to intercept clicks inside `#ls-journal-list` and call `Story.show` with another row's `sub` | clean twin PASS, planted run FAILs `S-04.journal` with `asked.id !== shown.id` |
| plant for a dead Why? | `whydead`, disables the current `.ls-why` controls | clean twin PASS, planted run FAILs with `dead.length > 0`, `cardOpen false` |

## Test plan (when it goes onto the pin)

1. Clean twin at 547edbc, `MATRIX=chromium:430x932,chromium:390x844`:
   `S-04.journal` PASS; `rows[].asked` are `event` ids for the storage-pits rows; no `dead`.
2. `CONTROLS=1 W=430 H=932 PLANTS=whywrong,whydead`:
   both EARNED (clean PASS, planted FAIL, installed true, no page errors). The runner exits 0.
3. Full matrix: no new failures outside S-04; the r4 clean list otherwise unchanged.
4. On the Linux tier: the check must not depend on locale, fonts or platform timing. It reads the page's
   own record and clicks in one task, so the only time it depends on is the 220 ms between rows.

## Notes / limits

- `__journal()` is the product's test handle (`frame.js:585`), already used by other checks. It is a
  read-only projection of `jLog`, the same `sub` the row handler opens. If a future build removes it,
  the check must fall back to `li.dataset.jlid` + `Ledger.get(P, id)`, then to INCONCLUSIVE, never to text.
- Seeded ledger rows (the last 12 entries) carry `sub: {type:'event', id, w}`; typed inference rows may
  carry no `w`. The world token is compared only when both sides have one.
- A row with no recorded subject is allowed to answer "not recorded"; it is not compared by id, and
  `comparable >= 1` keeps the check from passing on an empty Journal.
- The 450 ms wait between rows is reduced to 220 ms; the click is synchronous with the lookup, so the
  wait only lets the sheet settle. No product behavior is exercised differently.
- No dependency, no product edit, no new allowlist entry. The two plants are page mutations in the
  existing `plantFn` registry and report `installed: false` when the Journal list does not exist, so a
  missed install is INVALID, not a silent pass.

---

## Appendix — S-09 tap point on a zoomed page (DIR-D286)

The S-09 touch path must not reset the page scale. It must take the point from `visualViewport` and prove
the delivered target:

```js
const vv = await rq(() => ({ s: visualViewport.scale, ox: visualViewport.offsetLeft, oy: visualViewport.offsetTop,
  w: visualViewport.width, h: visualViewport.height }));
const dockAt = await rq(() => { const b = document.querySelector('[data-dock="experiment"]'); const r = b.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
const seen = dockAt.x >= vv.ox && dockAt.x <= vv.ox + vv.w && dockAt.y >= vv.oy && dockAt.y <= vv.oy + vv.h;
if (!seen) { out.s09 = { finding: 'dock outside visual viewport at scale ' + vv.s, vv, dockAt }; return INCONCLUSIVE; }
const sent = [dockAt.x - vv.ox, dockAt.y - vv.oy];   /* calibrated: the page receives sent + offset */
await page.touchscreen.tap(Math.round(sent[0]), Math.round(sent[1]));
const got = await rq(() => window.__lastTapTarget);  /* the recorder names the element that received the tap */
assert('S-09.kill.reachTouch', got === 'dock' && trayOpen === 'experiment', J({ vv, dockAt, sent, got }));
```

- `window.__lastTapTarget` is filled by the existing in-page recorder (a window capture `pointerdown`
  listener); it names the dock or the element that took the tap instead.
- The mapping was calibrated on Chromium 159 at 547edbc with the page at scale 1.9265 (offset 76,155):
  sending `(376,904)` delivered `clientX 452, clientY 1059`, and `(578,1443)` delivered `(654,1598)` —
  `sent + offset` in both trials. The scale is recorded and used for the visibility test, not applied to
  the point.
- At the found S-09 failure (scale 2.064, offset 194,462) the dock is **inside** the visible window by 26 ×
  9 px, so the correct point is `(182,442)`; the wrong point was the reason the control was not reached.
- If the dock is outside the visual viewport, the row reports **"dock outside visual viewport at scale
  X"** as a finding. It is not "control unreachable" and not a silent retry on a new page.

---

## S-13 (draft) — the Ground-and-back round trip, one targeted check (DIR-D287)

A(3) is ruled unresolved, so the successor carries this check: a pause, a deep zoom to Ground and back to
Region must leave the phone chrome and the world state as they were. Added to the draft only; not applied.

Run: candidate `547edbc`, Chromium, `430x932`, fixture `mature`. Group S-13 is phone-only; at a desktop
width it prints `notApplicable('S-13')` like S-05.

### The steps and their rows

1. **Pause.** Read `#play` (`index.html:239`, `aria-pressed`): if its name is `Pause`, click it once and
   wait 400 ms; then the name is `Play`. `S-13.paused` = `#play` names `Play` and `__planet.year` holds
   still over 1200 ms (the world is paused; the `#clock` element is hidden at 430, see below).
2. **Hash before.** `h0 = rq(() => Saves.hash(Saves.snapshot()))`.
3. **Zoom in to Ground.** `rq(() => { for (let i = 0; i < 4; i++) __zoomStep(1.6); })` takes the camera
   from 1.8 to about 11.8 (`scaleName()` in `render.js:104`: `>= 8` is `Ground`). Wait 500 ms after each
   step, or run the four steps with a 400 ms wait between them. `S-13.ground.scale` = `/^Ground/` matches
   the `#scalebar` text (`"Ground ×11.8"`, `view.js:12`).
4. **At Ground, assert the chrome.**
   - `S-13.ground.status`: `#stage .ls-topl` (frame.js:477-482) is present, visible (display, size, not in
     a `[hidden]` host), hit-tests to itself at its centre, and its text names the year (`/Year\s+\d/`).
   - `S-13.ground.dock`: `.ls-dock` visible; all four `.ls-dockbtn` (time, journal, atlas, experiment) are
     >= 44 px and hit-test to themselves.
   - **The clock at 430 is the top line's year.** `#clock` (`index.html:229`) rides in `header`, which
     `frame.js:62` moves into `.fr-status` inside `.fr-top`, and `.fr-top` is hidden at 430
     (`frame.css`, the `ls-phone` hide list). The phone's clock face is therefore the top line's
     `"<planet> · Year N · <season>"` (`paintTop`, `frame.js:655-660`). `S-13.ground.clock`: the top
     line's year equals `Math.round(__planet.year)` as the frame last painted it (allow the one-frame
     lag: read it twice 400 ms apart and require the second to match). If the Owner means the `#clock`
     element itself, that is a product question, not a harness one: it is hidden at 430 by design.
   - Tap `.ls-dockbtn[data-dock="time"]`; one tray opens (`[data-tray]` visible, not `[hidden]`).
     `S-13.ground.play`: `#play` is visible in the Time tray (`frame.js:63` puts it in `.fr-time`, and
     `placeAll` moves `.fr-time` into `TRAY.time.body`) and hit-tests to itself. Close the tray with
     its `.ls-x`.
   - Tap `.ls-dockbtn[data-dock="atlas"]`; `S-13.ground.tray` = one tray is visible and its head names
     Atlas (`frame.js:462`). Close it.
5. **Zoom out to Region.** `rq(() => { for (let i = 0; i < 4; i++) __zoomStep(1 / 1.6); })` back to about
   1.8 (`< 4` is `Region`). `S-13.region.scale` = `/^Region/` matches `#scalebar` (`"Region ×1.8"`).
6. **At Region, assert the same chrome.**
   - `S-13.region.status`: the top line is visible and hit-testable. **This is the planted row.**
   - `S-13.region.dock`: same four buttons, >= 44 px, reachable.
   - Tap Time, assert `#play` visible in it; close. Tap Journal, assert its tray opens and its list is
     visible; close.
7. **Hash after.** `h1 = rq(() => Saves.hash(Saves.snapshot()))`; `S-13.hash` = `h1 === h0`. The zoom and the
   trays must not change the world.
8. **Play responds.** With the Time tray open, click `#play`; within 1500 ms its name becomes `Pause` and the
   clock text changes (`S-13.play`). Click it again to pause; the check leaves the clock running only if this
   row fails. This runs **after** `S-13.hash`, because Play advances the clock on purpose.

Group row: `check('S-13', ['S-13.paused','S-13.ground.scale','S-13.ground.status','S-13.ground.dock',
'S-13.ground.clock','S-13.ground.play','S-13.ground.tray','S-13.region.scale','S-13.region.status',
'S-13.region.dock','S-13.hash','S-13.play'], J({ h0, h1, clock: clockFrames }))`.

### The plant that must fail the check

`plantFn` case `n07`: hide the status line on zoom-out. Arm on the first Ground reading, fire on the next
Region reading, and report whether it installed and fired:

```js
case 'n07': {
  const iv = setInterval(() => {
    const top = document.querySelector('#stage .ls-topl'), el = document.getElementById('scalebar');
    if (!top || !el) return;
    const m = window.__plantN07 || (window.__plantN07 = { installed: true, fired: 0, armed: false });
    clearInterval(iv);                       /* install once; the watcher below keeps running */
    const watch = setInterval(() => {
      if (/^Ground/.test(el.textContent)) m.armed = true;
      else if (m.armed && /^Region/.test(el.textContent) && !top.hidden) {
        top.hidden = true; top.style.display = 'none'; m.fired++;      /* the mutation */
      }
    }, 80);
  }, 80);
  break;
}
```

Expected planted run: `S-13.region.status` **FAIL** (`visible:false`, the element is in the DOM and hidden),
the group `S-13` FAIL, the plant reports `installed:true, fired:1`. Not INVALID: the mutation happened and the
product was correct before it. In the clean run the same rows PASS and `fired` is absent. If a candidate
hides the status line itself on zoom-out, the clean run fails the same row — that is the check's purpose.

### Wiring notes

- `S-13` runs only when `phone`; the status loop at `:2298` already labels every group it did not run, so add
  `S-13` to the phone branch there and `notApplicable('S-13')` outside it.
- `__zoomStep` is a product handle (`loop.js:14`), already used by S-05's boundary rows; no new product
  surface is needed. The check must read `#scalebar` **text**, not `cam.tz`, so it sees what the player sees.
- The round trip is deliberately the same stop pair the Owner reaches by pinch; S-05 pins the pinch itself,
  so this row is a state check, not a gesture check.
