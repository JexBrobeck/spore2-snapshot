# VISUAL-005 r2: what still binds (DIR-D238, AUD-D237 §2)

r2's result is identical on main `6e59313` and this branch (`14/17` at 430, `13/17` at
1400), so its reds are pre-existing. Retirement is only safe for a claim that an actual
assertion elsewhere still makes. Each of r2's 17 checks is listed with the assertion that
would bind it, or **STAY** when nothing does.

| r2 check | binds to | verdict |
| --- | --- | --- |
| The atlas rail states the world is running | nothing reads the rail's running label; `v_clock` checks behaviour and the close-up pause note | STAY |
| Manual pause is attributed to the player | nothing asserts the attribution text | STAY |
| A save hold is reported alongside the manual pause | `t_visual005_r2` "A brief save hold is watched between rail beats" is a model-level watch, not the rail copy | STAY |
| Deep time is named in the rail | `v_frame3` "Deep time button steps to 10" binds the control, not the rail naming | STAY |
| An armed tool is announced with its target | **fails on main too**; the shell names the tool ("Raise land is armed: the next tap changes the world") but no assertion binds "with its target" | STAY (red on both) |
| Escape disarms without applying an effect | `t_visual005_r2` "Escape disarms before it closes a panel"; `v_editor` "Set it down closes the editor and arms the map" | bound |
| Cancelling spends nothing | nothing ties a cancel to the bank; `S-04.gating` is capability refusal | STAY |
| A tool outside #tools (Set it down) is detected | **fails on main too**; `v_editor`'s "Set it down" is the editor's own control, not the armed notice's | STAY (red on both) |
| A two-stage tool describes both taps | `v_visual005_r3` covers the cancel half ("cancelling cannot undo an effect already made"), not both taps | STAY |
| The panel is named by its own title | `v_frame3` "Panel …" names a panel's card; no assertion binds "by its own title" for every panel | STAY |
| Opening moves focus into the panel | `v_l09` L-09-01…04 (7/7) and `S-03.focus` | bound |
| Escape closes the panel and returns focus to its opener | `v_l09` L-09-01…04 and `S-03.focus` | bound |
| A travel crumb is a button with an accessible name | `v_visual005_r3` "A travel crumb is a button with an accessible name" (DIR-D252) | **bound** |
| A crumb can hold keyboard focus | `v_visual005_r3` "A crumb can hold keyboard focus" — reached by real Tab presses (DIR-D252) | **bound** |
| Enter on a crumb travels to that scale | `v_visual005_r3` "Enter on a crumb travels to that scale" — Enter, then the view the crumb names (DIR-D252) | **bound** |
| Focus stays on the trail after travelling | `v_visual005_r3` "Focus stays on the trail after travelling" (DIR-D252) | **bound** |
| The rail is not truncated and does not overlap the clock | superseded by r3's three rectangle checks (rail/time, rail/crumbs, crumbs/time), which fail where r2's vertical-only test passed | superseded |

**Verdict:** six claims are superseded or bound (Escape/panel focus, and the four
breadcrumb-keyboard claims now asserted in r3 under DIR-D252); nine still bind to nothing.
The breadcrumb is no longer the blocker; the rail's own copy (running label, pause
attribution, save hold, deep time), the armed notice's target, cancel spending nothing,
the tool outside #tools, the two-tap description and the panel's title are. r3's breadcrumb block now also **fails setup** when a real place tap leaves no
trail, instead of logging a note (`34/34` at 430 after the change).
