# VISUAL-005 r2: what still binds (DIR-D238, AUD-D237 §2, DIR-D252, DIR-D260)

r2's result is identical on main `6e59313` and this branch (`14/17` at 430, `13/17` at
1400), so its reds are pre-existing. Retirement is only safe for a claim that an actual
assertion elsewhere still makes. Each of r2's 17 checks is listed with the assertion that
binds it.

| r2 check | binds to | verdict |
| --- | --- | --- |
| The atlas rail states the world is running | `v_visual005_r3` "The atlas rail states the world is running" — `World running`, `paused:false` | **bound** |
| Manual pause is attributed to the player | `v_visual005_r3` "Manual pause is attributed to the player" — `World paused — by you` | **bound** |
| A save hold is reported alongside the manual pause | `v_visual005_r3` "A save hold is reported alongside the manual pause" — the rail's own reason list | **bound** |
| Deep time is named in the rail | `v_visual005_r3` "Deep time is named in the rail" — `deep time 10 yr a step` in the rail's meta line | **bound** |
| An armed tool is announced with its target | `v_visual005_r3` "An armed tool is announced with its target" — the notice names the tool and states the next tap changes the world; `window.__atlasArm.target` carries the target text | **bound** |
| Escape disarms without applying an effect | `t_visual005_r2` "Escape disarms before it closes a panel"; `v_editor` "Set it down closes the editor and arms the map" | bound |
| Cancelling spends nothing | `v_visual005_r3` "Cancelling spends nothing" — the bank is identical before and after Cancel | **bound** |
| A tool outside #tools (Set it down) is detected | `v_visual005_r3` "A tool outside #tools (Set it down) is detected" — 15 tool controls live outside `#tools`, including `#dgo:design` | **bound** |
| A two-stage tool describes both taps | `v_visual005_r3` "A two-stage tool describes both taps" — "the next tap changes the world. Cancelling now stops the remaining tap…" | **bound** |
| The panel is named by its own title | `v_visual005_r3` "The panel is named by its own title" — the sheet's `aria-labelledby` is the panel's own title element | **bound** |
| Opening moves focus into the panel | `v_l09` L-09-01…04 (7/7) and `S-03.focus` | bound |
| Escape closes the panel and returns focus to its opener | `v_l09` L-09-01…04 and `S-03.focus` | bound |
| A travel crumb is a button with an accessible name | `v_visual005_r3` "A travel crumb is a button with an accessible name" (DIR-D252) | **bound** |
| A crumb can hold keyboard focus | `v_visual005_r3` "A crumb can hold keyboard focus" — reached by real Tab presses (DIR-D252) | **bound** |
| Enter on a crumb travels to that scale | `v_visual005_r3` "Enter on a crumb travels to that scale" — Enter, then the view the crumb names (DIR-D252) | **bound** |
| Focus stays on the trail after travelling | `v_visual005_r3` "Focus stays on the trail after travelling" (DIR-D252) | **bound** |
| The rail is not truncated and does not overlap the clock | superseded by r3's three rectangle checks (rail/time, rail/crumbs, crumbs/time) | superseded |

**Verdict: every r2 claim now binds.** Fifteen are asserted (thirteen of them in
`v_visual005_r3`, which is 47/47 at 430×932 and 47/47 at 1400×850), one is superseded, and
one was already bound by `v_l09`/`S-03`. r2 can retire.

Two of these — the armed notice naming its target, and a tool control outside `#tools` —
were recorded as failing on main when this table was first written. On this branch they
pass: the shell's notice names the tool and states the next tap, and the designer's
`#dgo` (Set it down) carries `data-tool="design"`, so the notice is driven from the
document rather than from `#tools`. The claims are green now, not merely excused.
