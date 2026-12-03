# VISUAL-006 M5 R3 — Navigation reliability and resource lifecycle

> **Archive record**
> Revision: 1 · 2026-12-01 · basis `visual-006-m5-living-planet`: M5 R2 at `0b5b950`, R3 implementation at `3826240`
> Status: **submitted for independent verification.** Canonical integration not authorised and not attempted.
> Scope: QA-007 (cold planet navigation), QA-008 (texture lifecycle), and the M6/M7 architecture submission
> (`VISUAL-007-M6-ARCHITECTURE-PROPOSAL.md`, already delivered at `a06dd07` and extended by §6 below).

A bounded correction package: two defects that would have become worse under the continuous-world architecture, no
visual refinement, no simulation change, no save-format change.

---

## 1. QA-007 — cold planet navigation

### 1.1 Root cause

The gesture was never the problem. The **selection card built a world**.

`render.js` `sysCard()` began with `const b = ..., P = ensurePlanet(b)`, and `sysCard()` is what
`legendCard()` draws when a body is selected. `ensurePlanet()` (`game.js:28`) constructs the planet and runs its
first year; on a cold world Codex measured **1,461 ms**. The 3D gesture layer calls `legendCard()` on the *first*
tap of a double tap, then decides on the second:

```js
const now = performance.now(), twice = lastBody === hit.body && now - lastTap < 400;
```

With 1,461 ms of work inside the first tap's handler, the second tap's `now` was already ~1.5 s past `lastTap`, so
`twice` was false: the double tap became two selections and the planet was never entered. Warm worlds worked
because `ensurePlanet` returns the existing planet, which is exactly why the failure was cold-only.

The defect had a second face worth naming: **looking at a planet advanced it by a year**, because building its card
ran its first year. That is "advancing unrelated worlds" in the sense the Director forbade.

### 1.2 The correction

Four changes, none of them a longer timeout:

1. **Selection no longer initialises.** `sysCard()` reads `b.planet || null` and, when a world has not been built,
   shows only what the body itself records (size, sunlight, moons, ownership) plus one line: *"Its land and its life
   are made when you enter. Looking at it does not build it."* Rows that need a built world are absent, not zero.
2. **Gestures are timed by the event.** `lift()` takes `e.timeStamp` and the gesture window is evaluated on event
   timestamps, so work in a handler cannot stretch a 180 ms double tap into a 1,641 ms one. `TAP_MS` is still 400.
3. **One door for entering.** `input.js` `enterPlanet(i, {view})` is the only path that builds a world: it is
   idempotent for the same world (a second press while building returns false), it shows the existing splash as an
   honest loading state *before* the work starts, and it refuses to land a build the player has superseded.
   The card's **go** button and the 3D double tap both use it. A warm world is entered with no loading state at all.
4. **Stale completions are cancelled.** `vis3d-nav.js` `createGate()` hands out tokens; `cancel()` (called when the
   card's ←/→/claim is used) and any newer `begin()` invalidate older tokens, so a slow cold build cannot replace the
   planet the player chose afterwards.

Nothing about simulation initialisation changed: `ensurePlanet` still builds once, runs the same first year
deterministically, and touches only that world. Save compatibility is untouched (no record changed shape).

### 1.3 Measured

Same page, same save, cloud browser (not player hardware):

| Measurement | Before (mechanism) | After (measured) |
|---|---|---|
| Selecting a cold world (the first tap's work) | 1,461 ms — builds the world inside the gesture window (Codex) | **1.4 ms** — card only |
| Cold entry, end to end | — (gesture failed) | **1,223 ms**, then **929 ms** on a second cold world: build behind a painted loading state |
| Double press for the same cold world | two builds possible | **precisely 1 build** (`begins` +1, second ignored) |
| Two worlds asked for back to back | first could land late | first **never built** (`bodies[1].planet === null`), second landed, `rejected` 1 |
| Warm re-entry | — | **0 ms**, same planet object, clock and play state unchanged |
| Paused clock / unrelated worlds | card advanced the world it described | home year unchanged across the whole session; `playing` unchanged |
| Gesture window | 400 ms, stretched by handler time | 400 ms, measured on event timestamps — the unit test covers a 1,461 ms block between taps |

The loading state is the existing splash: one line naming the world being surveyed, painted before the work starts.
It is the honest transition the directive asked for, and it is the only visible change to cold navigation.

---

## 2. QA-008 — planet texture lifecycle

### 2.1 What was happening

Three disposals and three allocations per identity switch: the surface field, the cloud texture and the ocean
roughness were disposed and immediately rebuilt, and a warm return paid the same cost again. Two further causes were
found while measuring:

- **The field key included the simulated year** (`PRES.textureKey` = seed, W, H, *year*, tier, index). The drawn field
  is a pure function of the recorded arrays, so a year that changed nothing in them rebuilt and disposed an identical
  768 × 384 texture — once per year of clock, for ever.
- **The "never show another world late" branch keyed on the data fingerprint**, so every yearly data change was treated
  as undeferrable. With a running clock this produced **23 texture installs, 23 allocations and 23 disposals in 4.4 s**
  on a single warm return — the storm Codex saw as "substantial warm-return frame intervals".

### 2.2 The correction

- **A bounded surface cache** (`vis3d-cache.js`, `max: 3`) keyed by *world identity + data fingerprint + resolution*.
  Eviction is explicit and disposes exactly the evicted value; `clear()` disposes everything it holds, so the module
  still owns its textures and disposes each once.
- **A separate weather cache** (cloud + ocean, `max: 3`) with the same key rules, so a worker refinement of the field
  never disposes clouds that are still on screen.
- **Only one entry per world**: when the full field lands, the fast first field that stood in for it is dropped.
- **A warm return is a hit, not a rebuild**: the world's own last field is remembered (`fieldFor`, bounded to 16 world
  keys) and installed from the cache. It is the same planet's geography a few seconds old — never another planet's.
- **World identity and data vintage are separated.** The immediate branch keys on `worldKey` (seed, grid, view target,
  tier); a data change on the same world is the refresh job and is what the existing 20 s floor is for. This is the
  behaviour the original comments described but did not implement.
- **Late replies are abandoned.** A worker reply still in flight for the world you left is cancelled by bumping the
  request sequence, because a cached world installs nothing that would otherwise displace the pending request — without
  this, a late reply could install another planet's geography over the current one.
- **Context loss**: cached textures are marked `needsUpdate` on `webglcontextrestored` so they are re-uploaded rather
  than assumed present.

### 2.3 Measured

| Measurement | Result |
|---|---|
| First field, cold | **53–87.6 ms** synchronous at the fast size, then a **122–259 ms** worker refinement at full size |
| Worker vs synchronous field | **byte-for-byte identical**: 32,768 bytes, identical summary, 177 distinct byte values in the sample (so the comparison has teeth) |
| Warm return, cache hit | `mode: "cache"`, build **0 ms**, **0** allocations, **0** disposals, one material swap; texture key is the same world's |
| Rebuild storm | **23 installs / 4.4 s → 1 install / 3.6 s** with the clock paused after the world/data split |
| Cache bound | `max: 3`; observed size 3 with two worlds held; every eviction disposed exactly one texture |
| Weather | separate cache, 3 entries, 0 disposals on observed warm returns |

### 2.4 Limits of this evidence

The cloud browser tab is throttled (its animation frames ran at ~200 ms), so **no frame-time claim is made here**:
the numbers above are build, allocation and disposal counts, which are not affected by frame pacing. Independent
frame pacing on hardware-accelerated Windows remains Codex's assignment (PERF-004).

---

## 3. What changed, and what did not

| File | Change |
|---|---|
| `vis3d-nav.js` (new) | event-timed double taps; the enter gate |
| `vis3d-cache.js` (new) | bounded LRU with explicit, counted disposal |
| `index.html` | loads the two modules before the game parts |
| `render.js` | the planet card no longer builds a world |
| `input.js` | `enterPlanet()` — the single, idempotent, cancellable door; the go action uses it |
| `vis3d-loader.js` | gestures measured on `e.timeStamp`; the double tap enters through `enterPlanet` |
| `vis3d.js` | surface + weather caches; world/data key split; late-reply cancellation; per-world remembered field; context-restore marking |
| `tests/t_m5r3.js` (new) | 52 checks: gesture maths under a 1,461 ms block, gate semantics, cache eviction and identity, byte-for-byte worker equality, and source guards against the old shapes returning |
| `tests/t_m5r2.js` | two source-shape assertions updated to the renamed keys (same property, new form) |
| `tests/run.js` | `t_m5r3` registered in both tiers |

**Unchanged:** the simulation, the save format, the acceptance thresholds, the 20 s refresh floor's value, and
canonical `main`.

## 4. Verification executed

| Suite | Result |
|---|---|
| `t_m5r3` (new) | **52 passed, 0 failed** |
| `t_m5r2` | 27 / 0 |
| `t_vis3d` | 36 / 0 |
| `t_vis3d_surface` | 54 / 0 |
| `t_rendered_frame` | 43 / 0 |
| `t_m4_immersion` | 14 / 0 |
| `t_m5_geography` | 18 / 0 |
| `t_m5_exploration` | 17 / 0 |
| `t_runner_gate` | 12 / 0 |
| `t_saves_model` | 15 / 0 |

**288 checks across ten suites, 0 failures.** The full tier has not been re-run for this package; the suites above are
the ones the changed files touch.

## 5. Remaining limitations

1. Page-level gates remain unexecuted here (the local Chromium cannot start in this environment). The browser evidence
   above is a scripted session in the cloud browser, not the page gate suite.
2. The cloud browser is not player hardware; no frame-time or GPU attribution is claimed.
3. A warm return still costs **one** worker-refined field if the world's data changed since the cached one — correct,
   but it means "warm" is free only while the data is unchanged.
4. Mobile interaction was not re-tested for these paths (R2's viewport evidence stands unchanged).
5. The cache holds three fields at up to 768 × 384 RGBA (~1.2 MB each plus mipmaps), which is bounded but is a
   per-session cost that should be re-measured against the M6 chunk budget.

## 6. What this means for M6 and M7

The architecture proposal (`VISUAL-007-M6-ARCHITECTURE-PROPOSAL.md`, `a06dd07`) already answers the directive's M6
checklist: global surface coordinates (§3), simulation tiles versus render chunks (§4), neighbour discovery and
streaming (§5), terrain edge continuity (§6), chunk loading and eviction (§5, §8), resource preparation (§8, §14),
streaming priorities (§5), camera translation (§5, §9), longitude wrapping and polar handling (§9), settlement
placement compatibility and persistent building identity (§13). Three R3 findings sharpen it:

- **Chunk keys must be world + data + resolution**, exactly as the field key now is (§11 of the proposal). A key that
  includes a clock rebuilds identical chunks; a key that omits the data shows stale geography.
- **Every asynchronous resource needs a cancellation path**, not just key matching. The cached-world case in §2.2 is
  the general form: a reply must be abandoned when the thing it would install is no longer current.
- **The 20 s refresh floor is a policy for data, not for time.** M6's streamed chunks should follow the same rule:
  a presentation update may lag, a different world may not.

## 7. Two findings from Codex's independent M5 R2 verification

Codex verified M5 R2 independently and reported 24 of 26 page checks passing at both viewports, plus a cache reproducer.
Both were R3's to answer and are answered here; the page numbers above are unchanged, and the two page checks are
resolved by making the pose contract single-sourced rather than by changing either side's rendering.

### 7.1 The surface transform disagreed because the placement rule lived twice

`town`-independent, and mechanical: the renderer poses a body with `vis3d-surface-core.js`'s `agentPose`, which — since
M5 R2 (B2) — stands a body at the **waterline** when the ground beneath it is under the water (a finned body just in the
water, a wading body just clear of it). The frame verifier, `tests/rendered-frame.js`, restated the older rule itself:
`heightAtWorld(...) + 0.02`, the **seabed**. Both cannot be right, and the renderer's is the documented requirement: the
seabed rule is the defect M5 R2 was raised to fix (animals at the shoreline drawn as sticks with their limbs through
the water).

Measured disagreement on a still frame, in Node, with the production descriptors:

| body | ground | renderer's group height | verifier expected | disagreement |
|---|---:|---:|---:|---:|
| wader (2 limbs) in water | 0.000 | 0.0640 | 0.0200 | **4.4 cm** |
| finned body in water | 0.000 | 0.0400 | 0.0200 | **2.0 cm** |
| any body on dry land | 0.400 | 0.4200 | 0.4200 | 0 |

Every animal standing in water therefore failed `transform` while everything else passed — consistent with 24/26 at both
viewports, since the failing checks are the two that read `RF.verify` on the whole frame.

**The correct pose** is the renderer's, and the correction makes it the only copy: `core.bodyY(ground, swimming)` is now
the placement rule, exported, used by `agentPose` and by the verifier's `expectedGroup`. The swimming body's bob (the one
term a still frame cannot predict) is declared in core as `BODY_BOB = 0.006` and allowed by the verifier **only** for a
finned body **only** in water, so the check keeps its teeth: a body drawn on the seabed instead of the waterline is still
caught (verified — the planted 4.4 cm error fails with `transform` on 18 parts).

Why this was not visible in the suite: `t_rendered_frame` built its frames *from* `expectedGroup`, so both sides of the
comparison came from the same stale rule — a circular test. It now also compares `expectedGroup` against the renderer's
own `agentPose` for a dry body, a wader in water and a finned body in water, and rejects the pre-R2 expectation
(8 new checks).

### 7.2 A same-seed replacement kept the previous world's geography

Codex's reproducer: replace a world with another world of the same seed, and the geographic fingerprint changes while the
installed texture key and the build count do not. Root cause was the definition of "a different world" in `vis3d.js`:
`seed + grid + view target + tier`. A replacement shares all four, so it fell to the deferred-refresh path — and if the
20 s floor had not elapsed, to no path at all, leaving the old geography on screen indefinitely.

The decision is now one pure function, `Vis3DCache.fieldJob`, and a world is additionally identified by its **planet
object** and its **save generation** (`P._stId`). Either changing means a *different world* (rebuild at once, never show
it late); the same world's arrays moving is still a *refresh* under the 20 s floor, so the QA-008 rebuild storm cannot
return. Both new identities are runtime-only: they decide *when* to rebuild and are never part of a content key or a
saved identity — the separation the M6 directive requires.

There was a **second layer of the same defect**, found by running the replacement in a browser: the field cache was keyed
correctly, but a `fieldFor` map remembered "the field we last drew for this world" under seed + grid + view target + tier
and served it to the replacement. The texture key therefore did not change while the build count rose — Codex's
observation, one layer under the first cause. The map is gone: the texture cache already answers the same question,
keyed by the data, so a warm return with unchanged geography is still a zero-cost hit and a replacement now rebuilds.

Pinned by 12 new checks, including the reproducer with real data rather than hand-written keys: two worlds of seed 12345
advanced 1 and 14 years produce different fingerprints, and the replacement rebuilds at once while the same planet's own
drifted data would only have refreshed.

### 7.3 What this does not establish

The page checks themselves were **not** re-run here (this environment cannot start Chromium), so 26/26 is Codex's to
confirm. What is established is the arithmetic that made two checks fail, the corrected contract, and the model checks
that fail without it and pass with it.

For the cache finding, the browser replacement was attempted directly (load `settled`, enable 3D, replace the planet with
a same-seed world advanced differently): it exposed the `fieldFor` layer, but the observe-and-replace sequence outran this
environment's 10 s evaluation limit, so the *end-to-end* replacement is Codex's to run with its own harness. What ran
here and passed: 3D active with 34,160 triangles and no fallback after both changes, and the field key advancing with the
live world's fingerprint under the 20 s floor.

*Update (§7.4):* the replacement was subsequently run end to end in this environment, split across two evaluations
instead of one — `replaced` 1, `jobs.world` 1 → 2, and the installed field converging on the live one within 1.5 s.

### 7.4 Codex's R3 verification: four reproducers, four narrow answers

Codex checked the published R3 tree (`5e49002`). Three of its findings were defects in code; the fourth was a keyboard
gap in the observing interface. None of them changes the R3 design; each is a bounded correction, pinned by checks.

**1. An unsuccessful worker reply was handled before its request identity was checked.** In `onGeoResult`, `if (!m.ok)`
ran first: it cleared the pending key, set `geoWorkerOff`, recorded an error and terminated the worker. A build for a
world the player had already left could therefore switch the worker off and report a failure for a request nobody was
waiting for — the current request would then never be built. The decision is now one pure function,
`Vis3DCache.geoReply(reply, seq, pendingKey) → 'stale' | 'failed' | 'accept'`, applied *first*: a reply is this
request's news only if it carries this request's id **and** key, so an obsolete reply is stale whether it succeeded or
failed. Six model checks cover the matrix (obsolete failure, obsolete success, reused id with a foreign key, own failure,
own success, nothing outstanding), and two source checks pin the order in the handler.

**2. A lost context left the field worker running.** `webglcontextlost` set `dead` and called the loader back, but
nothing stopped the build: the worker kept running with a pending key and a reply that could never be drawn, holding the
module alive through its message handler. `geoWorkerStop()` (terminate, clear the pending key, bump the sequence so
anything in flight is stale) is now called from the lost handler, from `dispose()`, and nowhere else duplicated. Measured
in the cloud browser with `WEBGL_lose_context.loseContext()`: the loader reports `lost`, the module is inactive, and
`geo()` reports `worker: false`, `pending: false`, `error: null` — where before the worker stayed up.

**3. The evidence could not tell a refresh lag from stale geography.** R3 already decided correctly (pure
`Vis3DCache.fieldJob`), but `geo()` only exposed the installed key, so a reader could not distinguish "the same world's
field is a few seconds old" (allowed, bounded by the floor) from "a replaced world's field is still on screen" (never
allowed). `geo()` now reports `world` (the world the installed field belongs to) and `live` (the world being drawn),
`texture` (the installed field key) and `liveField` (the field this world's data would draw now), `job` (the last
decision), `jobs` (per-decision counters) and `replaced` (how many times the *incarnation* changed — another planet
object, or a save loaded over the live world). The two cases are then directly comparable: same world, `texture ≠
liveField`, `replaced` unchanged = refresh lag; `replaced` rising = a replacement, after which the two keys must
converge. Measured live: with `settled` loaded and 3D active, a drifting world showed `texture …1om344q` against
`liveField …9fk7y0` with `replaced 0` — ordinary lag; replacing the planet with the same seed advanced 17 years showed
`replaced 1`, `jobs.world` 1 → 2, and `texture === liveField` within 1.5 s — no stale geography survived.

**4. Observation toolbar keyboard focus.** While an organism is being observed the tool column is hidden with
`visibility`, so a keyboard user standing on a tool had focus silently dropped to the body, and no key closed the chip.
The column is now `inert` (and `aria-hidden`) while observing, so assistive technology agrees with the picture; if focus
was on a tool when the pick arrived it moves to the chip's close button; Escape closes the observation through the same
`clearSelection` path as the ×; and closing returns focus to the 3D canvas — which is now focusable (`tabindex="0"`) —
only when focus was inside the panel that went away. Verified in the cloud browser: tool → chip focus, × → focus on
`#map3d`, Escape → `clearSelection` called once and the chip hidden.

**Re-run on the corrected tree.** Twelve suites, **378 checks, 0 failures**: `t_m5r3` **82 / 0** (was 64; +17 model and
source checks, one more added during the focus work), `t_rendered_frame` 51 / 0, `t_vis3d` 36 / 0, `t_vis3d_surface`
54 / 0, `t_vis3d_surface_render` 10 / 0, `t_m6_spike0` 42 / 0, `t_m5r2` 27 / 0, `t_m4_immersion` 14 / 0,
`t_m5_geography` 18 / 0, `t_m5_exploration` 17 / 0, `t_runner_gate` 12 / 0, `t_saves_model` 15 / 0.

One of those suites was red before this round, and not because of anything in this round's four answers. `t_m5r2`'s
check "a different world is still drawn synchronously" pinned, by regex, the branch that `8503589` had rewritten; it had
therefore failed from `8503589` to here, and the R3 register's "27 / 0" was wrong for that stretch. The cause was a stale
assertion, not a regression: the property still holds in code — `job === 'world'` installs this world's own field on
every path in the same frame (cache hit, fast build behind a worker, or a full build) — so the check now states *that*,
over the branch as it is, instead of the source text it used to be written in.

A cold-navigation reproducer ran again in the same session on the corrected tree: entering a world that had no planet
(`Vesren`) accepted the first press and refused the duplicate (`true`, `false`), and the gate read `begins: 1`,
`rejected: 0` after two presses — one build, one switch. Cross-world return re-used the cache (`build.mode: 'cache'`,
no worker build), which is the R3 property, not a new one. The observation and replacement sequences were driven by
calling the page's own entry points (`__observe3d`, `__enterPlanet`, the `WEBGL_lose_context` extension), not by
simulating pointer input at the canvas; pointer-driven picking under a real player's click remains unverified here.

### 7.5 GPT's corrective audit: A1, A2, and what is approved so far

The review approved in principle the shared `bodyY` contract, runtime world identity and the removal of the stale
`fieldFor` lookup. **Final M5 R3 acceptance remains pending**, and nothing below claims page acceptance.

**A1 — the rendered-frame verifier could let NaN through.** The transform comparison decided both tolerance and
non-finiteness with `Math.abs(got - want) > slack`, and that is false when the difference is NaN. So a non-finite
component — one the renderer submitted, or one the verifier computed from a bad core — passed the comparison exactly as
if the transform were right; a submitted NaN was only caught by the separate identity pass, and a computed NaN by
nothing at all (the frame could be reported correct). The comparison now rejects a non-finite component on **either
side** before any tolerance is applied, rejects a non-finite or negative swimming allowance (same reason: `> NaN` is
false), and keeps the allowance bounded, vertical and swimming-only, with strict checking for non-swimmers. Twelve new
negative checks: submitted NaN, +Infinity and −Infinity; expected NaN, +Infinity and −Infinity; a bob beyond the bound;
a bob inside the bound (still accepted); a horizontal offset on a swimmer; a non-vertical component on a swimmer; and a
dry body shifted by the bob. `t_rendered_frame` 51 → **63 checks**.

**A2 — a replacement whose first field is identical.** `fieldJob` compared keys before identity, so two same-seed
worlds whose geography was still identical returned `'none'`. The picture was momentarily right and the fault was
invisible, but the live texture still belonged to the incarnation that had been replaced, `replaced` never rose, and the
bookkeeping (`lastPlanet`, the save generation, the world key) stayed on the old world until unrelated drift made the
keys differ — at which point the old world's divergence could be read as the new world's. Identity is now decided
**first**: a different incarnation is a `'world'` job whatever its first field looks like (a cache hit when the picture
really is the same, not a rebuild), and the runtime abandons the pending reply on a replacement even when the field key
matches, so a reply from the incarnation that went away cannot install. Twelve new checks in `t_m5r3` (82 → **94**): two
real same-seed planets with one fingerprint at year 0; `'none'` on keys alone against `'world'` for a replacement and for
a save load; the new world's own divergence waiting inside the refresh floor and refreshing after it; and old replies
stale both when their key equals the live one and when it has diverged. Measured live in the cloud browser: replacing
the world with a fresh same-seed planet, then again with a second fresh same-seed planet whose field key was *identical*
to the first, gave `replaced` 1 → 2 and `jobs.world` 2 → 3 with the field converged on the live one and no fallback —
before the fix that second replacement would have been `'none'` and the bookkeeping would still have named the first.

**Re-run.** Twelve suites, **402 checks, 0 failures**: `t_m5r3` 94, `t_rendered_frame` 63, `t_vis3d` 36,
`t_vis3d_surface` 54, `t_vis3d_surface_render` 10, `t_m6_spike0` 42, `t_m5r2` 27, `t_m4_immersion` 14,
`t_m5_geography` 18, `t_m5_exploration` 17, `t_runner_gate` 12, `t_saves_model` 15.

**Evidence levels, stated separately.** *Source approval:* GPT's review, in principle, for `bodyY`, runtime identity and
the `fieldFor` removal — and this round's two corrections are answers to its findings, not acceptances. *Model
verification:* the 402 checks above, on this tree. *Pending independent browser verification:* the full 26-check
phone/desktop page suite and the end-to-end replacement reproduction remain Codex's, in an environment where Chromium
and page gates run; the scripted cloud-browser observations quoted here (replacement, context loss, focus, cold entry)
are supporting evidence from this session, not that suite, and are not a substitute for it. No page acceptance and no
PERF-003 resolution is claimed anywhere in this document.

## 8. What this document does not claim

- It does not claim the cold build is cheap: it is ~0.9–1.2 s, now behind a loading state and out of the gesture path.
  Moving it off the main thread would require a second authoritative simulation, which is prohibited.
- It does not claim page gates, mobile, or hardware frame pacing were verified.
- It does not claim M6 or M7 is implemented. The architecture remains a proposal awaiting audit.
