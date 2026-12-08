# DIR-D283 — the two breaks, the build behind the recording, and the failure list at 547edbc

Findings only: no product code, and nothing from the recording is committed — no video, no frames.
The clips are identified here by size and content; they live outside every worktree.

## 0. Short version

| item | answer |
|---|---|
| **build identity** | The recording is **main `4dc39a8`**. GitHub Pages has served that commit unchanged since **2026-12-07 23:45 UTC**, and all eight production files fetched today are byte-identical to it. The candidate `547edbc` differs in `frame.css` and `view.js` and was never deployed. |
| **A(3)** — after the zoom, 10:45 clip | The whole **top chrome empties in one frame** at ≈ 10:48:45: the status card, the clock bar, the six-icon grid and the advice line all go, leaving an empty status box and a stray ✕ over the map. The map keeps drawing. Started by the frame rebuild losing its nodes; not recovered because nothing rebuilds that band and a paused loop draws only the canvas. |
| **B** — first break while stress-clicking | The clip's **first 60 s contain no gameplay** — the iOS Control Center is open from 0:08 to about 1:04 — so no break can be there. The first break the clip contains under stress-clicking is at **10:40:37**: the Tools panel highlights **Sow seeds** while the armed banner still reads **“Send an omen is armed: the next tap changes the world.”** |
| **DIR-D279 Q1** | The current failure list at `547edbc`, run from a clean clone this round: `FAILURE-LIST-547edbc.md`. |

PAUSE-VIS-01 stays accepted as delivered; no fix is proposed here.

---

## 1. Build identity

### Method

1. `gh api repos/JexBrobeck/spore2-snapshot/pages/builds` → the newest build is
   `4dc39a828d4179ed114985a6391d5a3d6cd37180`, `status: built`, created **2026-12-07T23:45:07Z**.
   `…/deployments` agrees: `github-pages`, same sha, 2026-12-07T23:45:39Z. The next oldest build is
   `6e59313` from 2026-12-06. The recording was made on 2026-12-08 between 10:35 and 10:49 local, so it
   ran against that build and no other.
2. Fetched `https://jexbrobeck.github.io/spore2-snapshot/<file>` and compared sha256 with
   `git cat-file blob <rev>:<file>` for both revisions.

| file | served now | `4dc39a8` (main) | `547edbc` (candidate) |
|---|---|---|---|
| `index.html` | `75472ba27a880ee1` | `75472ba27a880ee1` | `75472ba27a880ee1` |
| `game.js` | `9bb5d23f1e5297e7` | `9bb5d23f1e5297e7` | `9bb5d23f1e5297e7` |
| `closeview.js` | `220d38c8ff916445` | `220d38c8ff916445` | `220d38c8ff916445` |
| `loop.js` | `f9f5beae05293c4f` | `f9f5beae05293c4f` | `f9f5beae05293c4f` |
| `input.js` | `796c02a3e4c4a319` | `796c02a3e4c4a319` | `796c02a3e4c4a319` |
| `saves.js` | `88ca27fcbee246a7` | `88ca27fcbee246a7` | `88ca27fcbee246a7` |
| `frame.css` | `503d8c5a509da98c` | `503d8c5a509da98c` | `4775b1281084736c` |
| `view.js` | `e05db7d55ae25920` | `e05db7d55ae25920` | `bb25333c0eefcfcb` |

**Eight of eight match main; two of eight differ on the candidate.** The recording is therefore a
main-line build (`4dc39a8`), and PAUSE-VIS-01 as delivered describes that build. The candidate has
never been exercised by the Owner, so nothing in the recording supports or refutes it.

---

## 2. A(3) — the break after zooming into the map

Clip: 488,949,099 B, 262.09 s, 1290×2796 HEVC — the **10:45 → 10:49** file. The last paused window is
t ≈ 210–245 s at Year 1142, `LAYER Peoples`, `Region ×2.3`; the Owner is panning and zooming in it.

### What the frames show

The change happens between two adjacent frames — no intermediate state, no easing:

| | t = 244.4 s (10:48:44) | t = 245.2 s (10:48:45) |
|---|---|---|
| status card (`.fr-status`) | “Energy ∞ creative mode / Planet Lab **Temperate** / Year 1142, northern winter · 17.02 Myr / ★ 11/24 / ● World paused — by you” | **present but empty** — the same white rounded box, no text |
| clock bar (`.fr-time`) | “Play │ ×64 │ DEEP TIME Off │ ⌄” | **gone** |
| icon grid (`.fr-icons`) | six buttons (diamond, sprout, globe, people, bolt, sun) | **gone** |
| advice line (`.fr-advice`) | dark pill “Torquerholm was fou… [Why?]” | **reduced to its ✕**, floating over the map |
| map | Cells at Region zoom, route dots | same town, slightly closer, route dots |
| view tray, LAYER chip, Key, 3D, +/− | present | present, moved up |

Nothing returns for the rest of the recording: the Owner leaves the app at ≈ 10:48:58 and the band is
still empty in the last frame that shows the game.

`ffmpeg -ss 244.4 -i <clip> -frames:v 1 -vf scale=645:-1` and `-ss 245.2` reproduce the pair; the
same two frames at native crop (`crop=1290:700:0:100`) are what the table above is read from.

### What it is, and what it is not

- **Not a freeze.** The map keeps being drawn: the route dots move between 246 s and 257 s exactly as
  PAUSE-VIS-01 describes, and the view tray, LAYER chip and zoom buttons stay on screen.
- **Not a page zoom.** The tray's button text and the LAYER chip are the same size before and after
  (a native crop of the same region shows the same type size), so the page was not magnified.
- **Not a scroll or a CSS hide.** A hidden band takes its box with it; here the status box is still
  drawn with its glass background and its padding, and is simply empty. The ✕ that belongs to the
  advice pill is still painted, without the pill.
- It is the **band emptied**: the containers lost their children (and the clock and icon containers
  lost their boxes), while the canvas and the floating map controls kept working.

### Defect that started it, and the failure to recover

**Started by the frame rebuild, not by the simulation.** The band is built once, by *moving* the
page's own nodes into new containers (`frame.js:59–116`): `$('hud')` and `main > header` into
`.fr-status`; `$('play')`, `$('fast')`, the speed menu, the deep-time button and the fold control into
`.fr-time`; the advice element into `.fr-advice`. A pass that empties a container and then does not
finish moving the nodes back leaves exactly this signature: the old `.fr-status` box with nothing in
it, no `.fr-time`/`.fr-icons` boxes at all, and the advice element minus its text and Why? button.

**Failure to recover is a separate defect.** Every later update of that band only *writes into nodes
that already exist*: the 0.7 s badge/rate interval (`frame.js:96–104`), the 0.8 s atlas paint
(`frame.js:150` ff.), the time bar from `story.js:303`, the goals line from `goals.js:84`. None of
them rebuilds or re-mounts `.fr-status`, `.fr-time` or `.fr-icons`, and `loop.js:55`
(`else if (playing) { … draw(); }`) means a paused world repaints nothing but the canvas on demand.
So an emptied band is terminal for that page: only a reload brings the controls back, and the
recording ends with the Owner leaving instead.

**Not reproduced.** I have the state, its terminality and the code shape that produces it; I did not
reproduce the emptying call in a browser this round, so I do not name the call that threw or skipped.

---

## 3. B — the first break while stress-clicking

Clip: 499,168,584 B, 299.74 s — the **10:35:40 → 10:40:50** file.

### The first 60 s are not gameplay

- 0:00–0:07: the game, paused, Year 1, `Close-up`/`Cells` tray, a terrain card open.
- **0:08 → ≈ 1:04: the iOS Control Center is open** (Connectivity tile first, then the full sheet) and
  the game cannot be tapped through it. Two **iOS Snapchat notifications** drop over the page at
  ≈ 10:36:5x and ≈ 10:37:2x; they are system overlays, not the app.
- Gameplay resumes at ≈ 10:36:40 and the panel storm — views, layers, panels, Key, 3D, Tools, speeds
  — runs from there to the end of the file.

So there is no stress-clicking, and no break, in the clip's first 60 s. If the Owner's first break is
in this file it is later, and the first one the frames contain is the one below.

### The first break in that window

Both frames read at native resolution (crop of the top band and of the Tools sheet):

| time | banner over the time bar | Tools panel |
|---|---|---|
| 10:40:16 | “● **Send an omen is armed: the next tap changes the world.** [Cancel]” | open, eight action rows |
| 10:40:37 | **the same banner, unchanged** | **“Sow seeds” is the selected row** (solid orange), all others grey |

The two surfaces disagree about what the next tap on the planet will do. The banner is specific and
honest about the armed action; the panel says a different action is chosen.

### Defect that started it, and the failure to recover

**Started by arming a destructive tool and then choosing another.** The armed commitment and the
panel's highlighted row are separate state: picking “Sow seeds” repaints the panel's selection but
neither re-arms nor disarms the omen. Either the tap is refused (and the highlight lies), or it fires
the omen the Owner did not choose — the recording cannot tell which, because the Owner never taps the
planet before the file ends.

**Failure to recover is a separate defect.** Nothing reconciles the two surfaces: the banner is only
cleared by its own Cancel or by the tap it is waiting for, and a change of the panel's selection does
not re-derive it. It is still up at the last frame sampled (10:40:37) and the file ends at 10:40:50.

**Not reproduced.** Read from frames only; no browser run of the Tools flow this round.

---

## 4. DIR-D279 Q1

`FAILURE-LIST-547edbc.md` in this directory: the full matrix re-run from a clean clone of `547edbc`
this round, the eleven current failure rows with their reasons, the `S-11` detail at 1400×850
(including `S-11.required.viewCells`, now `false`, base `false`, verdict **FAIL**), and why S-01, S-05
and S-09 read the way they do at that viewport.

---

## 5. Limits

- Frame reads are from ffmpeg stills at 215–760 px wide; every timestamp is ±1 frame and the clip's
  own start (10:35:40) is taken from the phone's status bar.
- A(3) and B are **not** reproduced in a browser this round; the state, the split into starting
  defect and recovery failure, and the code shape are evidenced, the triggering call is not.
- Only `4dc39a8` was examined. The candidate was not run against the recording, and nothing here says
  whether it fixes or inherits either break.
