# SLICE-1 answers — freebuff (UNITY-001)

Read `design/OWNER-DESIGN-001.md` and `design/SLICE-1-QUESTIONS.md` at this branch pin, plus
`design/answers/duet.md`. Answers follow the Director's numbering Q1–Q4. Each has a verdict, the reason
(short), and the risk with an early check.

## Q1 — Balance: the four coupled dials

**Verdict: agree on four coupled dials and on paying more to undo an overshoot; replace "balanced" with a
visible, numeric slice-1 target and a hold time.**

- **Target for slice 1:** global mean surface temperature `0–35 °C`; ocean cover `10–80%`; at least `5%` of
  the whole surface is **open water** (sea cells with `elev <= 0` whose annual `Tmax > 0 °C`), with total
  ice-covered share (`stats.ice`: sea ice + land ice sheet) at most `35%`; surface pressure `0.3–3 atm`;
  the planet inside the band for `3` consecutive model years, with no more than `0.5 °C` drift in that
  window. The open-water and ice limits make "liquid water" testable: a frozen snowball with a full ocean
  under ice cannot pass. Oxygen is shown but is **not** a balance requirement in slice 1 (simple cells and
  early plants come first; O2 follows through the O2 cycle). The browser's old `stats.balanced`
  (`ocean > 5%`, `meanT −10..45 °C`, `pressure 0.2..6 atm`) stays only as a loose fail-safe so a world
  that is wildly off is still called hopeless.
- **Dials to controls:** heat = sunlight plus greenhouse (`CO2/CH4` + pressure term); water = ocean cover;
  air = pressure + `CO2` (and later O2); tilt = axial tilt. All four already exist in `sim.js`; slice 1 does
  not need a new "move the planet" control.
- **Prices:** every change costs `base + per-unit change`, shown before confirm. A move that reverses the
  player's previous move on the same dial costs `1.5×` (the overshoot penalty); there is no free undo.
- **Reason (five lines):**
  1. The old `balanced` flag passes the default home world at year 0, so reusing it would make the slice-1
     target meaningless.
  2. These bands sit inside values the existing model already reproduces (R1 12–16 °C; R9 doubled CO2
     +1.5–4.5 °C; R14–R15 freeze/thaw), so they need no new physics.
  3. A 3-year hold checks stability, not a lucky one-year crossing, and makes the player respect the
     model's real lags (ocean heat capacity, 4-year sea reading, carbon cycle).
  4. Leaving O2 out of the win condition lets the first life be simple cells and plants; O2 then becomes
     an air dial for the next slice once photosynthesis and the O2 cycle are running.
  5. Mapping heat/water/air/tilt onto `solar, co2, ch4, pressure, ocean, tilt` keeps the authoring UI and
     headless tests on one set of parameters.

**Risk:** a band can be gamed with one dial (a CO2 blanket) or feel like arbitrary waiting, and ice-albedo
hysteresis (snowball) can make a small overshoot unrecoverable within the starting influence. **Show
early:** a headless sweep of 20 seeds from the young slice planet to first balance, printing actions used,
influence spent, and whether each seed recovers from one deliberate overshoot; if the median is too long or
any seed cannot recover within the starting pool, widen the bands or the pool before building the UI.

## Q2 — A round planet in Unity

**Verdict: agree with cube-sphere terrain chunks, gravity toward the centre, detail near the camera, a
10 km radius setting, and URP for the RX 550. Replace "install lots of packages" with this short list.**

| package / approach | use | cost / limit |
|---|---|---|
| **URP** (`com.unity.render-pipelines.universal`, built into Unity 6) | Lit/Unlit shaders, SRP Batcher, Forward renderer; one directional sun, cheap shadows, a fixed painterly palette | No HDRP features or heavy post (SSAO/bloom/volumetrics only if they survive the frame budget); target 1080p/60 on RX 550; no per-pixel planet-wide shadow cascade |
| **Custom cube-sphere chunk quadtree** (no package) | 6 face roots; chunk meshes ~33×33 or 65×65 vertices with a collar/skirt to hide T-junction cracks; LOD by distance and screen-space error; pool and reuse meshes; 10 km radius is one planet setting | You own seams, normals, skirts, chunk streaming and collision; no Unity Terrain (it is a flat heightmap and does not wrap a sphere) |
| **Jobs + Burst + Collections + Mathematics** (free Unity packages) | Build/normal/chunk height samples on worker jobs; native arrays | Free and fast, but Burst float math can differ from the double-precision gameplay sim. Keep the sim assembly plain C# without Burst; use Jobs only for visuals/meshing |
| **Custom radial gravity + controller** (no package) | Analytic `g = −g0 * normalize(p − centre)`; character movement with a custom up vector, slope/ground raycast, kinematic capsule; a few nearby rigidbodies via `ForceMode.Acceleration` if needed | Do not make the planet a giant collider or use `Physics.gravity`; built-in CharacterController assumes world-up, so expect a custom motor for slopes/steps |
| **Unity Input System + Test Framework** (built into Unity 6) | Keyboard/mouse/gamepad and EditMode/PlayMode tests | Free; Input System is optional if legacy Input is enough for the grey-box |

**Reason (five lines):**
1. URP Forward plus the SRP Batcher fits the RX 550 and stylized painterly art; HDRP would spend the
   budget on realism the design does not need.
2. A cube-sphere avoids pole pinching and lets chunks be generated in parallel; a collar on each chunk
   hides most cracks without stitching every neighbour.
3. Radial gravity is one analytic function; only the player and a handful of nearby creatures need real
   dynamics, while distant life remains simulation numbers.
4. Near-camera chunk LOD keeps the triangle and fill cost low; the 10 km radius is a data setting, not a
   hard-coded world size, so the same code can make a smaller or larger planet.
5. This stack is free and built into Unity 6; no DOTS/Entities, Addressables or HDRP is needed for slice 1.

**Risk:** visible cracks or popping between chunks, and RX 550 frame rate/memory (especially with shadows
and water), plus a spherical controller that feels wrong at face seams and poles. **Show early:** a
grey-box 10 km planet with one full LOD ring and a capsule walking across a cube-face seam and a biome
boundary at 1080p on the RX 550; record frame time and count visible cracks. If it is under 60 fps or
cracks show, lower chunk resolution/draw distance before any art production.

## Q3 — The meteor

**Verdict: agree with one meteor power, a visible strike, a crater, cooling dust, and deaths decided by the
simulation. Replace "power with its own scripted effects" with one deterministic impact event shared by
simulation, save and visuals.**

- **One power, one event:** the slice-1 button launches a default medium impact (one preset; size/speed
  stay data fields for tests and later god tools). The event carries `(target cell, size, speed, icy=false,
  event id)`, is applied in the planet simulation, and is saved/replayed like any other action. The VFX
  reads the event; it never owns a second damage path.
- **Rules to reuse from `sim.js`:** crater bowl + raised rim edits to the height field on the spherical
  grid; plant cover loss `cover *= 1 − exp(−d²/3)` inside the blast radius; dust added then dimming
  sunlight (`S *= 1 − 0.25*dust`) and decaying over roughly 1–3 years; crater radius in metres derived from
  the Unity planet's cell scale (the browser's `R*275 km` is an Earth-scale-grid constant and must not be
  copied into a 10 km planet).
- **Deaths by simulation:** expose blast radius, heat/shock, dust and destroyed plant cover as physical
  inputs to the existing needs/survival simulation (health, food, water, shelter, mobility, temperature).
  Deaths are recorded with a cause and a chronicle entry; do not subtract a fixed kill count. A creature
  at the edge may survive if it has shelter or food; a fragile population may lose its last breeding pair.
- **Visuals:** entry trail, flash, impact plume and dust ring triggered at the same tick; terrain/water
  meshes rebuilt from the edited heights; global light/fog slightly dimmed while dust is high. A clear
  "impact" marker and chronicle entry make the result readable even at globe scale.

**Reason (five lines):**
1. One shared event means the crater the player sees, the dust that cools the climate, and the deaths that
   follow all come from the same numbers, so saves/replays and tests stay honest.
2. The browser model already has the right cheap effects (height edit, plant kill, dust dimming); porting
   those keeps the meteor consistent with the climate and biosphere systems.
3. Letting needs/survival decide deaths gives the survivor slice real stakes: the player sees who died
   and why, and can intervene by jumping into a survivor.
4. A single preset medium strike is enough for slice 1; extra sizes or a bombardment tool would expand UI
   and balance before the core loop is proven.
5. Dust that lasts years, not minutes, makes the meteor a planet-scale event rather than a one-frame
   explosion.

**Risk:** a strike can wipe out the only viable lineage or push the planet into a snowball (dust cooling
plus ice-albedo) before the jump-in step; if deaths are too gentle the power feels weightless. **Show
early:** run 100 headless strikes at small/medium/large presets on the slice planet; record survivor
population, extinction rate, dust duration and temperature drop. Tune dust and blast radius so most runs
still have a survivor and a jump-in target, and keep a dangerous-but-recoverable range at the default
preset.

## Q4 — Repo and build

**Verdict: agree with Unity 6 LTS, text-serialized scenes, Git LFS for art, and headless UTF batch mode
run in the owner's PC session. Add the concrete repo/test split below.**

- **Project:** pin one exact Unity 6 LTS version in `ProjectSettings/ProjectVersion.txt`; set
  `EditorSettings.serializationMode = ForceText` and visible `.meta` files; commit
  `Packages/manifest.json` and `Packages/packages-lock.json`; `.gitignore` `Library/`, `Temp/`, `Obj/`,
  `Logs/`, `UserSettings/`, `Build/`, generated `.csproj`/`.sln`. One source of truth for the sim lives
  under `Assets/Spore.Sim/` with an `.asmdef` that has `noEngineReferences: true`; a `.NET` test project
  includes those `.cs` files by link and runs `dotnet test` (duet Q11).
- **Text, not binary:** scenes and prefabs are YAML text, kept small (one bootstrap scene + prefab
  variants), never binary-serialized; configure UnityYAMLMerge in `.gitattributes` for `.unity`, `.prefab`,
  `.asset`.
- **Git LFS:** place `.gitattributes` before the first art; track only binary source assets (`.png .jpg
  .psd .tga .fbx .obj .blend .wav .mp3 .ogg .exr .hdr .mp4 .webm`); leave `.cs .json .unity .prefab .asset
  .mat .meta` as text. Install LFS, verify `git lfs ls-files` and a fresh clone; GitHub private repo has
  LFS storage/bandwidth quotas, so keep large raw source files out of LFS and import only what the game
  needs.
- **Tests:** cloud seats run the fast `dotnet test` on the sim and lint. The Unity EditMode gate runs on
  the owner's PC through a committed wrapper (`scripts/unity-test.ps1 -Ref <sha> [-Filter <names>]`): it
  fetches the requested commit into a clean worktree, runs
  `Unity.exe -batchmode -nographics -projectPath <worktree> -runTests -testPlatform EditMode -testResults
  TestResults/editmode.xml -logFile TestResults/editmode.log`, parses the XML, prints pass/fail and exits
  nonzero on any failure. **Any seat calls it** by posting a relay `RUN`/request to `owner` with the commit
  SHA and optional filter (or dropping the same request in the agreed PC folder); the owner's session (or
  its watcher script polling the relay queue) runs the wrapper and returns a short result to the
  requester's relay inbox: commit SHA, pass/fail counts, failing test names, and the XML/log artifact
  paths. Until that watcher exists, only the owner starts the wrapper and no cloud seat claims a Unity
  pass without the owner's reply. Only one Unity job runs at a time on the PC (project lock); PlayMode tests
  that need rendering run manually in the editor, not in the headless gate.
- **Reason (five lines):**
  1. Unity 6 LTS keeps URP/API stable for the RX 550 target while giving the full supported editor.
  2. ForceText scenes/prefabs and small prefabs make reviews and merges possible; binary scenes would
     make every art tweak a conflict.
  3. LFS keeps large art out of the git object graph, and a strict text/binary split avoids LFS lock-in
     for files that actually need merging.
  4. Headless UTF is Unity's supported automation path and runs without a visible editor; a single owner-PC
     wrapper plus a relay request lets any seat trigger it, while `dotnet test` gives cloud seats a fast
     gate on the engine-independent simulation between PC runs.
  5. One linked sim source avoids two copies drifting; the owner PC is the single source of truth for
     the Unity compiler/renderer gate.

**Risk:** `dotnet test` can pass on a newer C#/.NET runtime while Unity's compiler or API rejects the
same code; text YAML still conflicts under parallel editing; LFS quotas can be exhausted; headless runs
can differ from the editor (graphics/asset import). **Show early:** make the repo with one empty scene and
one deterministic sim vector; run the same vector in `dotnet test` and Unity EditMode on the owner PC and
compare values/hash; fix compiler/runtime differences before gameplay code. Also test a fresh LFS clone,
the batch wrapper's failing exit code on a deliberately broken test, and one non-owner request through
the relay call path.

### Note for Q12 (addition, not a challenge)

Agree with duet's Q12 (one galaxy file, saves at step boundaries, version fixtures + replay/hash test).
One addition for the galaxy file: do not store every planet's full `snapshot()` eagerly. The browser
snapshot holds whole-grid maps and lineage maps (tens to hundreds of KB compressed per planet today); a
galaxy of many planets will grow the save and save-time without bound. Store galaxy metadata plus lazy
per-planet records (seed/seed-state + clock + summary for untouched worlds; full state only for planets
the player has actually edited, keyed by a per-planet hash), so a galaxy load only rebuilds what is
visible and active.
