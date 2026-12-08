# DIR-D262 C — S-12: both hosted nodes, and an authoritative snapshot at every boundary

Branch `candidate/layout-shell-002`. Harness only.

## F01 — both hosted nodes through the same resize (`S-12.p8`)

S-12 tracked `#tools` alone. The retiring controls' box (`.fr-danger`) is the second node the shell re-hosts, and it
was never checked through the resize. It is now probed by the same function, holding the element before the phone →
desktop → phone round trip and comparing after each step:

- identity: the element found at each boundary is the one captured before the resize;
- phone: inside `[data-tabpanel="planet"]`, parent class and sibling index recorded;
- desktop: outside the planet panel, not in a tray, parent `tabpanel`;
- back: same parent, same sibling index and same sibling count as before the resize.

`S-12.p3`–`p7` are unchanged and still cover `#tools`, arming, and another tool working afterwards.

## F02 — a full authoritative snapshot before any navigation (`S-12.p9`)

The old world reading was a hand-made digest. S-12 now takes `window.__ls.authority()` **before any tray is opened**
(`snap0`), after the phone placement, after the desktop resize and after the return to phone, and compares all three.
Only two keys are excluded, both named presentation settings:

- `hash` — the save digest carries the viewport and the camera, which a resize must change;
- `view` — the view name.

Everything else the authority reports is compared, together with the world digest, the list of armed tools and the
list of armed danger controls. `armed` and `dangerArmed` must be empty **at every boundary**, so the placement can no
longer be performed with a tool armed and still pass.

## Run (bun, developer evidence)

`ONLY=S-12 W=430 H=932 bun tests/serve.js …/check-layout-shell.js` → **9/9 PASS** (`p1`–`p9`).

Log: `d262-s12.log`. The first attempt failed `p8` because the phone probe ran before the node was stashed and read an
empty handle; the fix stashes `.fr-danger` at the same boundary as `#tools`, and the parent/index comparison was
narrowed to the two phone boundaries (the desktop parent is a different container by design).
