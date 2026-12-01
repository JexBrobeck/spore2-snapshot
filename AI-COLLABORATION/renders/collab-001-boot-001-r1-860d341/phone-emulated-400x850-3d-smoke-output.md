# BOOT-001-R1 raw phone-emulated-400x850 3D smoke output

Candidate: `860d341fd8652eb2624597f12927386c6b363777`
Outer process exit: 0

```text
HEAD=860d341fd8652eb2624597f12927386c6b363777
PASS The committed world loads through the import path with animal lineages in it — > 0 land animals
PASS Measured coverage finds a land tile with a living community — ≥ 2 land lineages on one tile
PASS The page is on the flat surface map, which the 3D layer hands back to 2D by design — 'surface'
PASS The globe view is current before 3D is asked for — 'globe'
PASS 3D is on before the descent — active on the globe
PASS The 3D globe actually draws before the descent — > 0 triangles
PASS The close-up view opens on the measured land tile — close on land
PASS The surface takes over the close-up canvas — surface active
PASS The surface reads a live close-up patch — a patch with agents
PASS The patch holds the lineages measured on the tile — 6
PASS The surface draws triangles and reports its categories — > 0
PASS The submitted matrices and part coverage match the agents (read back from the buffers) — 0 fidelity failures
PASS The frame carries no unsupported or mis-aliased descriptor geometry — 0 unsupported or alias faults
PASS The tile reports a visible relief window — relief
PASS A diagnostic read is repeatable within a frame — same token and data
PASS Frames advance and the record belongs to the current patch — newer token, same focus
PASS An earlier record still verifies against its own inputs — 0 fidelity failures
PASS A stale frame token is rejected — stale
PASS The rendered sample is not empty — > 0 instances
PASS Two and a half seconds of surface animation leaves the planet unchanged — same hash and step count
PASS Climbing out restores the 2D map — 2D drawn
PASS Two entry/exit cycles do not accumulate geometries — <= 21
PASS The empty world really is empty (authentic world state, not assumed) — no life of any kind
PASS The empty world has land to look at — > 0 land tiles
PASS The empty world opens a close-up and draws terrain — terrain, 3D
PASS The empty world invents no life: no agents and no submitted instances — 0 agents, 0 instances
26 passed, 0 failed
page errors: none
runner: 26 passed, 0 failed (returned counts) — ok: every check passed
SMOKE_EXIT=0
```

