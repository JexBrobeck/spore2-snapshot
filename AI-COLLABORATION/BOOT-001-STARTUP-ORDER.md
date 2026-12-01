# BOOT-001 — startup initialization and dependency order

**Branch:** `boot-001-frame-init` (successor candidate; **not** merged, **not** an approved baseline)
**Baseline:** `2caed7592d12c417c87a0affb346bd037c8e2f56` remains the frozen M1 candidate. This branch is a proposed
correction on top of it and does not replace it, and the audit tooling still names `2caed75` as its frozen target.
**Scope:** startup order only. No gameplay, simulation, renderer, clock, save or diagnostic behaviour is changed.

---

## 1. What was failing

Two ordering defects compounded into the cascading page errors. Neither is a timing preference; both are
initialization-order bugs.

### 1.1 `__sys` published before `frame` was initialized

`loop.js` published the system snapshot first and declared the loop counters five lines later:

```js
window.__sys = () => ({ system, cur, sel, view, …, frame, probe: probeAt, … });   // closes over `frame`
buildSliders(); legendCard(); readouts(); lineageList(); designerParts(); powersPanel(); draw();
let frame = 0, aTick = 0;                                                          // declared here
```

`frame` is a script-scope `let`. Until that statement executes, the binding is in its **temporal dead zone**, so any
call to `__sys()` in that window throws `ReferenceError: Cannot access 'frame' before initialization`. The three
statements between publication and declaration — the initial UI and drawing calls — run inside exactly that window.

**Confirmed by executed evidence.** The approved Windows run of PERF-002 (`88eb64d`, cherry-picked as `6cb4c93`)
produced `E_PAGE_ERROR — Cannot access 'frame' before initialization` in its raw preflight JSON, and its checkpoint
reads the same temporal dead zone out of frozen `loop.js` — line 10 calls `draw()`, line 11 declares `let frame`. The
mechanism above is therefore confirmed against the frozen build, not inferred only from reading it.

### 1.2 `Saves` was not guaranteed to exist when the loop used it

`saves.js` sets a **property**, not a lexical binding:

```js
window.Saves = api;      // saves.js:356
```

`ui.js` and `places.js` call `Saves.esc` through the bare name. Before `saves.js` executes, `Saves` is an unresolved
identifier, so those calls throw `ReferenceError: Saves is not defined`.

The ordering made that reachable. The game's parts are injected dynamically:

```html
const BOOT = ["game.js","render.js","closeview.js","places.js","ui.js","input.js","powers.js","view.js","loop.js"];
requestAnimationFrame(() => setTimeout(() => bootGame(…), 30));   // the old scheduling
```

`BOOT` scripts are appended to the body with `async = false`, which orders them **among themselves** but does not
make them parser-blocking. The static scripts that follow the inline block — `frame.js`, `panel.js`, `mapui.js`,
`start.js`, **`saves.js`**, `story.js`, `goals.js` — are still being parsed and executed while the boot fetch is in
flight. Nothing ordered `saves.js` before `loop.js`; a 30 ms guess usually did, and did not guarantee it.

### 1.3 Why it cascaded

`loop.js`'s initial calls are `buildSliders(); legendCard(); readouts(); lineageList(); designerParts(); powersPanel();
draw();` — and `lineageList()` builds rows with `Saves.esc`. If `Saves` was missing, that call threw **before**
`let frame = 0, aTick = 0;` executed. The rest of `loop.js` never ran: `tick` was never scheduled, and `frame` and
`aTick` were never initialized. From that point on, **every** `__sys()` call threw the TDZ error — `frame.js`,
`panel.js`, `mapui.js`, `goals.js`, `story.js` all call it — so one missing dependency produced a page-wide cascade,
which is what the audit observed.

---

## 2. The correction

Two changes, the smallest that remove both causes.

### 2.1 `loop.js` — declare before anything can read

```js
// ---- main loop ----------------------------------------------------------
let frame = 0, aTick = 0;                 // moved here: before __sys and before the initial UI calls
window.__legend = …; window.__sys = () => ({ …, frame, … });
buildSliders(); legendCard(); readouts(); …
```

The declaration is now above its first possible reader. If an initial UI call still throws for any other reason, the
counters are already initialized and `__sys()` stays usable — one failed panel no longer disables the whole page's
diagnostics.

### 2.2 `index.html` — deterministic readiness instead of a delay

```js
function bootWhenReady() { requestAnimationFrame(() => bootGame(() => { document.getElementById('splash').hidden = true; })); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootWhenReady, { once: true });
else bootWhenReady();
```

`DOMContentLoaded` fires only after every parser-inserted script — including `saves.js` — has executed, so `Saves`,
`frame.js`'s helpers and the assembled UI all exist before any `BOOT` script runs. The 30 ms `setTimeout` is gone: it
was a guess about fetch timing, and the replacement is a guarantee. The `requestAnimationFrame` is kept so the splash
paints once before the game's parts evaluate, which is what the original comment intended.

No `var` was used to hide the error, no exception is caught or suppressed, no delay was introduced, and the test
harness does not bypass initialization — it asserts the boot actually completed.

---

## 3. Ordering, before and after

| Step | Before | After |
|---|---|---|
| 1 | Inline script schedules boot on `rAF + 30 ms` | Inline script waits for `DOMContentLoaded` |
| 2 | Parser continues: `frame.js`, `panel.js`, `mapui.js`, `start.js`, `saves.js`, … (racing the boot fetch) | Parser finishes those scripts; only then is boot scheduled |
| 3 | `BOOT` scripts may evaluate **before** `saves.js` | `BOOT` scripts evaluate **after** every static dependency |
| 4 | `loop.js`: publishes `__sys`, then calls `lineageList()` → may throw on missing `Saves` | `loop.js`: declares `frame`/`aTick` first |
| 5 | If step 4 throws, `frame` stays in TDZ forever → all `__sys()` calls throw | `frame`/`aTick` initialized before any reader; `__sys()` remains usable |
| 6 | `tick` may never be scheduled | `tick` scheduled; splash cleared on completion |

---

## 4. Regression coverage

`tests/v_boot_order.js` asserts the observable properties, not the source text. It waits for the application to
report that it is ready, then asserts:

1. Readiness within a 30 s ceiling, with the elapsed time, the initial state and the final state recorded.
2. `Saves` is available with a working `esc`.
3. `__sys()` is readable and does not throw, and reports a finite, non-negative `frame`.
4. `frame` and `aTick` are `number` in the page's scope — not a temporal dead zone.
5. `tick` is installed: the animation loop exists.
6. The splash is cleared, and the start screen is **initialized**: its overlay exists, `window.__startScreen.open`
   and `.close` are functions, and `#newgame` exists. The card is not required at this point — see §5.2.
7. Playback is active (`#play` `aria-pressed`), and the frame counter **advances**; advancement is required only once
   readiness and playback are established.
8. After progression, the start screen is **opened and closed through its own interface**, and the card is required
   to render while it is open.
9. **No page error** from before the first observation to the end.

Two deliberate omissions. A source-order assertion would pass even while the runtime order was still wrong, which is
the bug being fixed. And no fixed sleep stands in for readiness: a timeout names the conditions still unsatisfied
rather than asserting against a page that may simply still be starting.

---

## 5. Verification status

- `node --check loop.js` and the ordering proof over the source (declaration offset < `__sys` offset < initial-call
  offset; boot gated on `DOMContentLoaded`; no `setTimeout` boot) — **executed here**.
- `tests/v_boot_order.js` — syntax-checked here; **executed by independent verification on Windows** (`a4a97d0`).
  Its R1 revision below is syntax-checked here and **not executed** (Chromium cannot start in this environment: 24
  missing shared libraries, no root).
- No browser was available in this environment. Chromium cannot start here (24 missing shared libraries, no root),
  so neither the cascade nor this correction has been observed running.
- **What the evidence establishes, and what it does not.** The Windows evidence confirms that both defects fired in the
  frozen build. It does **not** establish the failure chain. The checkpoint reports eighteen page errors; the preflight
  JSON holds exactly one error and no stack trace, and its page-error listener attaches only after the runner has
  navigated, so earlier boot errors are invisible to it. How many errors the chain produced, in what order, and whether
  `Saves is not defined` preceded the frame exception remain unestablished, and this document claims none of it. The
  correction addresses two confirmed ordering defects; it is not a validated repair of an observed cascade.

### 5.1 Runtime evidence and the BOOT-001-R1 correction

Independent verification of `15fb9a9` ran six fresh launches — three at 1400×850 and three at 400×850 emulated. One
desktop launch passed all eleven assertions; the other two desktop launches and all three phone-emulated launches
failed seven. **No launch raised a page error**, and `Saves` was available in every launch.

Every failed launch reported `frame null -> 0`: `__sys()` was unreadable at the first observation, and the second
observation 700 ms later reported `frame 0`. The counter and the snapshot became available *between* the two reads.

That is the premature-observation qualification, observed rather than inferred, and it is narrower than it looks. It
establishes that **initialization progressed between the two reads**. It does **not** establish that the complete
application had finished starting, that every subsystem was ready, or that boot had completed by the second read —
only that something moved. The first version asserted at the moment the page happened to be handed over.

**BOOT-001-R1** corrects the test only:

- The immediate first observation is replaced by a wait on eight named conditions the application establishes itself
  (`Saves`, readable `__sys()`, initialized `frame` and `aTick`, installed loop, cleared splash, initialized start
  screen — overlay, interface and `#newgame`, not the unopened card), polled every 100 ms.
- The ceiling is **30 s**, and it is an observation ceiling — not an application delay, not a performance acceptance
  threshold. A startup slower than the old 700 ms window still passes.
- Elapsed time, the initial state and the final state are recorded; on timeout the still-unsatisfied conditions are
  named in the failure.
- Frame progression is observed only after readiness, and only when playback is active; otherwise advancement is not
  required and the reason is recorded.
- Assertion messages state what was actually found instead of printing a fixed `ok`, and the page-error listener is
  removed by its own callback reference.
- Every substantive startup assertion from the first version is preserved.

No production file is touched by R1: `index.html` and `loop.js` are unchanged, and nothing delays or resequences the
application.

### 5.2 R1-01 — start-screen readiness under `?nostart`

The first R1 predicate required the start screen's card (`.fr-startcard`) during readiness. That is wrong, and the
source says so:

- `start.js:48` publishes the interface — `window.__startScreen = { open, close }`.
- `start.js:9` creates the overlay and appends it (`:49`), so the overlay exists from initialization.
- `start.js:15` builds the card inside `render()`, and `render()` is called from `open()` (`:46`).
- `start.js:55` opens the screen only when the world has not been started before **and** the query has no `nostart`.
- `tests/serve.js:19` navigates with `?nostart` by default.

So under the runner's own default a healthy application has an initialized, deliberately closed start screen and no
card at all. Requiring the card during readiness would have failed a healthy build at the 30 s ceiling — a false
negative in the test, not a defect in the game.

**Initialization and presentation are now separate questions.**

- Readiness requires the overlay, `window.__startScreen.open`/`.close` as functions, and `#newgame`.
- After readiness and frame progression, the test calls `window.__startScreen.open()`, requires the card to exist with
  its `NEW GAME` heading and the overlay to be visible, then calls `close()` and requires the overlay to be hidden
  again.

That exercises the interface the way the application does, instead of demanding that a suppressed screen behave as
though it had been opened. Nothing is skipped: the card is still verified, at the moment it can legitimately exist.

**Known remaining limitation:** the ordering guarantee covers parser-inserted scripts. A future dependency loaded
dynamically after `DOMContentLoaded` would need its own readiness signal; the loop now fails one panel instead of the
whole page, but it would still fail.

---

## 6. What this branch does not authorise

Nothing beyond startup order. M1 stays frozen at `2caed75`; M2–M6 stay held; no performance optimization, reference
hash, save format or visual change is included. Merging this branch is a decision for the acceptance review, not for
the author of the correction.
