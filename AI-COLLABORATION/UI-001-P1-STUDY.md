# UI-001-P1 — Selected-Lineage Visual Study

- **Date:** 2026-11-29
- **Build:** 108
- **Commit:** this one
- **Answers:** UI-001, director's review — the one scoped prototype authorised
- **Status:** **prototype and study only.** No simulation change, no RNG change, no save change, no game file touched.
  Nothing in this document is `Verified`: the developer has since seen the prototype render, but no auditor has judged it
  (see §10).

## 1. What was authorised, and what this is

The director approved the audit's direction and authorised exactly one piece of work: a selected-lineage visual study
that compares the current rendering against a proposed treatment of the same data. Everything else in the 18-item
roadmap stays a proposal.

So this commit adds a folder that the game never loads:

| File | What it is |
| --- | --- |
| `prototype/extract.js` | read-only: opens one fixture through the tests' own save pipeline, writes one data file |
| `prototype/lens-data.js` | 613 KB of that world: terrain, climate, every lineage's range, the recorded history |
| `prototype/lens.html` | the study page: four views of that one world, side by side |
| `prototype/lens.js` | its drawing code — no game code, no simulation call, no save |
| `prototype/smoke.js` | a stub harness that runs the page's script and checks the views issue real draws |

The page's own audit table is generated from the data, and it lists the record's limits beside its contents: the lineage
count, the deepest chain, the ghost parents, the history window, counted deaths against named ones, and the absence of
range history.

It changes no simulation rule, draws no random number, writes no save. `git status` adds one directory; the game is
byte-identical. The world it shows is a saved world, not a world being run.

## 2. The world used, and how to see it

`ancient.s2w.txt` — **Ixlo, year 443**, 35 lineages, 11 towns, 144 × 72 cells. Chosen because it is the fixture with the
most lineages and towns, so the study is tested against a busy world rather than a young one.

```
node prototype/extract.js ancient.s2w.txt     # rebuild lens-data.js from any fixture
node prototype/smoke.js                       # run the page's script without a browser
```

Open `prototype/lens.html` directly — the data is a script, not a fetch, so `file://` works with no server. This
matters because the game cannot be rendered in this environment (§10); a page that needs nothing but a file is the only
way to put the study in front of a reviewer here.

## 3. What the record actually holds — measured, not estimated

Every number below was read out of the save by `extract.js`, and the same numbers are printed on the study page itself.

| Record | In this 443-year world | What it supports | What it cannot |
| --- | --- | --- | --- |
| Lineages | **35** (14 plants, 10 fungi, 11 animals) | a full 144 × 72 `cover` array each | nothing about the past |
| Longest recorded ancestry chain | **3 generations** | a real tree, three links deep | a deep tree |
| Lineages whose parent is gone | **2** | a name-only ghost, from the child's `parentName` | that parent's range, traits or own parents |
| First lines with no parent | **15** | correct roots | — |
| Yearly records | **40** | population (animals) or share (plants, fungi) per year | anything older than the ring |
| Animal extinctions | **12 counted, 7 still named** in the ledger | a line that ended, with year and final share — where the entry survives | which one, when, for the five the ledger trimmed away |
| Plant extinctions | **10 counted, none named** | a number | which plant, when, or what it was |
| Fungus extinctions | **11 counted, none named** | a number | which fungus, when, or what it was |
| Deaths with a name | **7 of 33** | seven stories | the other twenty-six endings, which exist only as counters |
| Range history | **none** | the current range only | expansion, contraction, fragmentation over time |

Four consequences, and they are the study's most important result:

1. **Ancestry is lossy at the point of death.** A lineage that dies out is removed from `P.animals` / `P.species` /
   `P.fungi`; its child keeps `parent` (an id that no longer resolves) and `parentName` (a string). So a tree built from
   the world as it stands is a twig: three generations in 443 years, and two links that stop at a name. The copied
   "branching tree" picture in the brief is **not** available from the live data, and any view that draws one would be
   inventing it.
2. **Extinction is remembered for animals, partly, and forgotten for everything else.** `evolveAnimals` writes a ledger
   entry (`text`, `p`, `pn`, final share) before dropping the lineage. Plants and fungi only increment a counter. The
   ledger is also trimmed by age and size, so in this world **12 animal deaths are counted but only 7 entries survive**,
   and **33 deaths in total carry 7 names — 21%**. An Evolution lens that says "these lines ended" would be showing a
   fifth of the endings, and would be silently wrong about the rest unless it said so. This study found that defect in
   its own first draft: comparing `aExtinct` with the ledger showed the page reporting 7 deaths where the world counted
  12, and the audit table now prints both numbers side by side.
3. **The history window is 40 records, not 40 years.** At the fast paces the calendar moves one year per stage, so 40
   records is 40 calendar years; at pace 10 the calendar advances ten years per stage, so the same 40 records cover 400
   calendar years. The window silently changes length with the pace. The lens must label the span it is showing, not
   "40 years".
4. **Origin is not recorded.** The ancestor's range at the moment of the split is not kept, so "where it originated"
   cannot be answered. The study marks the **stronghold** — the cell where the lineage's cover is greatest today — and
   says so. That is a different claim, and it is labelled as one.

## 4. The four views, and what each one is testing

All four draw the same 10,368 cells of the same save. Nothing is interpolated upward except the canvas scaling, and no
view invents a field the save does not contain.

**A — the planet as the game shows it today.** Biome colour, sea depth, ice and relief, with towns on top. Every lineage
is present in this data and none of it is visible: 35 lines drawn as one colour. This is the comparison baseline, and it
is an approximation of the Biomes layer (rivers and coast strokes are not reproduced).

**B — every lineage at once, by its own range.** One colour per lineage, weighted by how much of the cell it holds; the
selected line is outlined in cream. No new data: this is `cover[]`, the array the simulation already keeps. Tests one
question: *does per-lineage range read at 144 × 72, or is it noise?*

**C — the selected lineage.** Its range strong, its descendants' ranges faint, the rest greyed. Beside it: population,
share, energy, the years its record covers; the ancestry chain with ghost chips for parents the world has dropped; a
descendant list that selects another line when clicked; and a sparkline of the 40 recorded years. Where the record ends,
the panel says so — including a line that says range over time is **not recorded**.

**D — the same selection on a sphere.** A software sphere at 300 × 300: rotation about the pole only, no axial tilt,
light from the upper left. Drag to turn. This is the director's "optional 2.5D, if it can be isolated without committing
to WebGL" — isolated: it is a second canvas in a page with no rendering dependency, and it commits to nothing.

The subject persists from B into C into D and into the card. That persistence is the architectural claim being tested:
one selected subject, several views of it, no re-finding the species in six systems.

## 5. The director's four cautions

**1. Old performance numbers are not approval criteria.** No build-57 number is used to argue for anything here. The
only timing in this study is its own: **10.0–10.4 ms** mean for a redraw of all four views across three runs, pixel
loops only, on this VM (11.9 ms on the first, cold run) (§7). What the study *does* add to the performance argument is a cost structure: 35 ranges × 10,368 cells = 363,000
cover reads for view B; 300 × 300 = 70,000 sphere pixels, rebuilt only when rotation crosses one of 144 longitude steps
(about two and a half times a second at the study's turn rate), not every frame.

**2. The existing renderer is an asset; do not regress it.** Nothing here touches `render.js`, `closeview.js`,
`ground.js` or `frame.js`. The prototype is a separate page reading a separate file. The next step it argues for is a
renderer *layer*, not a renderer replacement.

**3. The lineage view must be honest.** This is where the study spends its care: ghost chips are name-only and marked
`gone`; the marker is a stronghold, not an origin; the history is labelled with the years it actually covers; the
extinction list says out loud that plants and fungi write no entry; the page carries a table of what the record can and
cannot carry, generated from the data rather than typed by hand.

**4. Six lenses must reduce complexity.** This study builds **one** lens. It can show that a single subject can drive
several views without a wall of controls; it **cannot** show that six lenses reduce complexity, and the page says so in
its own lens bar. Judging that from this prototype would be judging something not built.

## 6. What would be needed to make the lens answer its own brief

The brief asks the lens to show range expanding, fragmenting and shrinking, and to keep a line's history after it dies.
The current record cannot. The minimum honest changes, **none of which are made here**:

| Change | Shape | Cost | Save impact |
| --- | --- | --- | --- |
| Per-lineage **shape summary** each recorded year: cells held, centroid, bounding box, patch count | 9 numbers × 35 lines × 40 records ≈ 12,600 numbers | small; fits the existing ring | new versioned field; old saves start empty and the lens says "recorded from year N" |
| Ledger entries for **plant and fungus** extinctions, same schema as animals | a few bytes per death | trivial | none (existing ledger) |
| Circular archive of the last **64 dead lineages**: name, colour, parents, last shape summary | ≈ 5 KB | small | new versioned field |

That is enough for the four claims the brief makes — expansion, contraction, fragmentation, "the history remains" —
without a single change to evolution, selection or reproduction.

**Measured since, in `UI-001-P2-DATA-PROPOSAL.md`** (still no code changed): the summary ring is **50,400 B** typed and
**+5,891 B** gzipped in this world's real save, for **about 1 ms** a simulated year. Two corrections came out of measuring
it: the **bounding box does not work on a wrapping map** — 26 of this world's 35 lineages have range on both edges, so a
box is the planet's full width — and the first row's nine numbers are therefore replaced by a wrap-safe centroid, spread
and wrapped patch count. A full per-lineage mask history is not a guess either: **4.0 MB** packed at this world's
occupancy, 14.5 MB unpacked, 43.5 MB if ranges ever went dense — 3 to 30 times the whole save, which is why it is not
recommended yet.

What can never be recovered is **depth**: a world already 443 years old has three recorded generations, and no later
change brings back the ones the old code dropped. Every Evolution view therefore has to state the year its record
begins, for ever, rather than implying the tree is complete.

## 7. Performance

**Measured here:** 10.0–10.4 ms mean per full redraw of all four views (20 selections over all 35 lineages), pixel
loops only, stub canvas, no compositing, this VM's Node; 11.9 ms on a cold first run. That is a floor for a browser, not a frame time, and it does not
measure the game. The page reports its own redraw time in the header on whatever machine opens it.

**Not measured here, and not measurable here:** the current build's frame times. The game page's renderer segfaulted in
this environment's *test browser* (`Received signal 11 SEGV_MAPERR`, both headless shell and full Chrome-for-Testing), so
no baseline could be taken; it has since been seen running in a cloud browser
(`renders/ui-001-game-start.png`), which shows the fault was the test browser's, not the game's — but the harness still
has no local Chrome to launch. The director's instruction stands unmet until these are run on a machine with one:

```
NODE_PATH=<repo>/deps/node_modules node tests/serve.js tests/v_bench.js    # surface, globe, system, close, ground, step
NODE_PATH=<repo>/deps/node_modules node tests/serve.js tests/v_rate.js     # speed ladder
NODE_PATH=<repo>/deps/node_modules node tests/serve.js tests/v_soak.js     # sustained run
NODE_PATH=<repo>/deps/node_modules node tests/serve.js tests/v_clock.js    # clock and pace
```

Record with each run: commit, machine, `CHROME_PATH`, throttle profile, and the p50/p95 per surface. Build 57's numbers
(surface p95 49.9 ms, ground median 99.9 / p95 216.7 ms) are **historical context only** — they are a warning about
where the cost already is, not a criterion for this or any new renderer.

## 8. What a reviewer should look for

The study exists to answer the director's question: *can the presentation of existing data make the world substantially
more immersive, before any rendering engine is rebuilt?* Concrete things to judge:

1. In **B**, can you name the largest range without reading the list? If not, per-lineage colour at 144 × 72 is not
   enough and the render-only enhancement (smoothing, relief, boundaries) becomes a prerequisite rather than a polish.
   *First render (§10): no — it reads as two bands. The list is the only way to name anything.*
2. In **C**, does the stronghold mark read as a place in a range, or as a dropped pin?
3. Does the ghost chip read as "gone" without its tooltip? If it needs the tooltip, the treatment fails caution 3.
4. Is the sparkline enough history to feel like history? My own answer is **no** — 40 records of one number is a shape,
   not a story — which is the argument for §6's first row.
5. On a phone: does the card push the map off the first screen? Does the sphere rotate under a thumb without the page
   scrolling? *First render (§10): yes, C begins below the fold at 390 × 844; rotation under a thumb is still untested.*
6. Would you rather play in A, B or C? That answer decides whether the lens becomes the Evolution lens or a mode.
7. Does the sphere add orientation (where the continents are, how the range sits on the globe) or is it decoration at
   this size?

**This study fails if:** B reads as noise at 144 × 72; the ancestry row is unreadable beyond two links; the sphere costs
more than a few milliseconds a frame on the target phone; or the honesty labels (ghost, stronghold, "not recorded") make
the view feel like an apology rather than a record. The last one is a real risk of this approach and the reviewer should
say if it is what they see.

## 9. Recommendation

1. **Keep the 2D renderer.** Nothing in this study argues for replacing it.
2. **Make the lens the Evolution lens,** carrying its own honesty labels, and keep the Atlas as the advanced surface.
   It needs no simulation change to ship the range, ancestry, descendants, population and extinction views.
3. **Do §6's first two rows before the lens is called finished.** Without a shape summary and named plant/fungus
   deaths, the lens can show a range and a population line, but not the expansion, fragmentation and ending that the
   brief promises. Both are small, versioned, and independent of evolution itself.
4. **Keep the sphere as an optional view** on the software path already written. Do not open the WebGL question until
   the baseline in §7 exists and the 2D lens has been played.
5. **Do not judge the six-lens architecture from this study.** It is one lens in a page, deliberately.

## 10. Verification — what was run, and what was not

Ran, on this commit:

- `node --check` on all three scripts — clean.
- `node prototype/extract.js ancient.s2w.txt` — read Ixlo (year 443) through the tests' own save pipeline; wrote 613 KB;
  35 lineages; the counts in §3 are its output.
- `node prototype/smoke.js` — **13 passed, 0 failed**: the page's script runs to completion against a stub document, the
  title, lineage list, ancestry card and the 10-row audit table are filled, all four views issue a draw, the selected-range
  panel holds 730 distinct colours (not a flat fill), every cover array is exactly one value per cell, no record exceeds
  40, no lineage has a parent that is neither present nor named, and named deaths never exceed counted deaths (7 of 33).
  It also caught a real defect during development — a bare `matchMedia` call that would have thrown outside a browser —
  which was fixed and re-run.

### Seen since this study was committed

The developer's own look, in a cloud Chrome, 2026-11-29. Evidence, not verification — the auditor has not judged it:

![the four views at 1440 px](renders/ui-001-p1-lens-desktop.png)

- **It renders**, and the page's own counter reports **11.9–32.7 ms** for a four-view redraw across four loads, against
  the stub harness's 10 ms floor. Four panels drawn in one pass is not a game frame, and this is not a frame time.
- **B is a wash** — §8's first question, answered no. That canvas holds 30,839 distinct colours, but its five commonest
  cover 20.6% and at this size it reads as two broad bands, not 35 ranges. Per-lineage colour at 144 × 72 does not carry
  thirty-five lines; the selected line's cream outline is visible, the others are not.
- **C carries the idea.** The stronghold cross, the greyed remainder, the card and "range over time: not recorded" are
  all legible on one screen, and the honesty labels read as record-keeping rather than as apology.
- **On a phone (390 × 844) C starts below the first screen** — its map top is at 911 px of a 4,347 px page — and the audit
  table's three columns squeeze into four-line cells. §8's fifth question, answered as a problem.
- **On a desktop the page's lower half is one narrow column**, leaving about 60% of the width empty below the fold.

![the same page on a phone](renders/ui-001-p1-lens-phone.png)

What this does not do: no interaction was exercised (clicking a lineage, following a descendant, dragging the sphere,
keyboard order), and no frame time of the game was measured.

**NOT EXECUTED**, and not claimed:

- Any interaction: selecting a lineage by click, following a descendant, dragging the sphere, keyboard focus order.
- Any performance figure for the game. The game page *does* load and run in a cloud browser
  (`renders/ui-001-game-start.png`), but the test harness still has no local Chrome to launch, so §7's baseline commands
  remain unrun. The earlier statement that the game page segfaults "here" was a property of this VM's local
  Chrome-for-Testing, not of the game.
- Any fixture other than `ancient`, so the study's numbers describe that world and not the model in general.
- Any judgement by the auditor. Everything in this section is the developer looking at its own work.

The next honest step is a reviewer opening the page on a machine with a browser. Everything above that is measurement
of data, and data is all this commit claims.
