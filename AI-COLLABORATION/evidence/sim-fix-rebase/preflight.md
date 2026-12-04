# SIM-FIX-001A rebase preflight

Base c901ab8, original candidate 47be7c0, tested rebased code 234fe62, branch candidate/sim-fix-001a. Run matched.cjs from this directory structure with the base at sibling sf-rebase-base and 234fe62 at sibling sf-rebase-reverted, with only sim.js restored from c901ab8 in the reverted tree. The script records exact identities and uses the candidate test files and the same Windows x64 Node 24.23.0 executable on all arms.

The rebase conflicted in tests/run.js suite registration only. Both GATE-RUNTIME and t_teach_progress registrations were retained. The production hunk applied directly. The existing SIM-FIX delta consists of the teach() bookkeeping hunk, suite registration, new teach checks, talk regression and original preflight evidence. The new evidence directory adds the matched runner, six transcripts, runtime log and this report. Git records the line counts. The reverted sim.js hash matches base. The fixture files, reference expectations and scenario oracle are unchanged.

| Check | Verdict |
|---|---|
| t_teach_progress | PASS 12/12 on candidate. Base and reverted each failed exactly SF-A01, A02, A03, A04 and A11 with identical transcripts. |
| t_talk | PASS 6/6 on candidate. Base and reverted each failed only SF-A16 with identical transcripts. |
| SF-A15 | INCOMPLETE / ENV-MISMATCH (exit 2). Exact-world qualification remains for the Director on Linux. |

The controls cover the existing matched research trajectory and gameplay talking path. The earlier protected behavioural transcripts are historical. This delta did not rerun them or claim a browser check. Audit the single production hunk and suite-list merge against the original candidate, and confirm the matched control disposition.
