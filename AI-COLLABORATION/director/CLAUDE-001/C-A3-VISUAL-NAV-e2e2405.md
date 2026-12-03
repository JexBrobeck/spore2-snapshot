# C-A3-visual: navigation cases for 1a-9 on `e2e2405` (auditor G-A2d request)

**Method:** player input only; load `wartorn` (which schedules an auto-framing), navigate immediately, screenshot at
+0.4 s and +3.4 s, and judge by eye plus pixel difference over the map area. Headless Chrome 158, 1440×900. Evidence:
`evidence/frontdoor/nav-e2e2405/` (`*-pair.png`: top = right after, bottom = 3 s later).

| Case | Result | Notes |
|---|---|---|
| Finder result (Peoples › "Hycoren" suggestion) | **PASS** | Zoomed to Ground ×8.0 at Hycoren. **Identical** 3 s later (world paused, so the comparison is exact). |
| Breadcrumb travel ("Solar system") | **PASS** | Stays in Solar system. The only change is orbital motion from the running world. |
| Keyboard activation of a view button (focus Globe + Enter) | **PASS** | Stays on Globe, same framing. Differences are new toasts and town icons from the running world. |
| History / event navigation | **INCONCLUSIVE** | Clicking a "What peoples have found" line didn't navigate the map, so there was nothing to cancel. Needs the event path that actually moves the camera (for example a "Why?" sheet's place link), in C-A3-core or a targeted check. |

No page exceptions in any run. The pixel-difference flags on the passing cases came from the running world, not from
reframing, as the screenshots show.
