# Independent perspective reconciliation and induction erratum

**Launch M5 at /index.html.** At M5 pin 13f407ca6f6ebe1e5cec0d5fe1871afd8dea84d2, the committed root index.html exists and spike2/index.html does not. The M5 row in ONBOARDING-SUCCESSOR-002-F.md at 09cfa391c7b7828895c31493d6300d835fb968ef points to the wrong path. From an isolated worktree at the M5 pin, after the host is released, serve the worktree on loopback (for example, python -m http.server 8080 --bind 127.0.0.1 if that port is free) and open http://127.0.0.1:8080/index.html in a disposable browser profile. Exact-pin startup and save qualification remain pending. This erratum leaves the original onboarding and research commits intact.

## Independently checked conclusions

| Question | Git observation and consequence |
|---|---|
| Does M6-REP feed R5? | c3dabc9172a9cb0662c2fded9e6e669fe8f93c98 is not an ancestor of R5 18b5653d98a795f42f05fce1af07d10721cec16f. They share the R3.1 terrain foundation. Stable anchor behavior requires a separately verified contract before reuse. |
| Can Candidate 6 replace M5's renderer files? | Their merge base is 2b21e91bb0c05656c61cf00b2b518e388a6a0550. The directional diff M5 to C6 in vis3d.js, vis3d-loader.js, vis3d-surface.js and vis3d-surface-core.js is 456 insertions and 1591 deletions across four files. With M5's worker, cache and transition contracts, whole-file replacement is unsuitable. The counts measure textual divergence only. |
| Which host does Atlas inherit? | Canonical 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5 is an ancestor of Atlas 810af9c3d999968911fcbd886d040f8771bbeb72. M5 is not. Preserve separate previews and review the shared UI contracts before planning consolidation. |
| Should BOOT-001 be reapplied? | BOOT R1 860d341fd8652eb2624597f12927386c6b363777 is an ancestor of canonical main via the successor. Re-verify fresh startup on candidate pins rather than planning a duplicate integration. |

No material disagreement on the five identified findings. The perspectives differ in emphasis. The GPT report presents architectural sequencing and branch-drift risks. The Codex report includes a local Git source inventory and proposes a matched artistic comparison of articulated proxies, coherent continuous meshes and distance-specific LOD. Preserve that comparison for Claude without treating an engineering pass as visual acceptance. The original Codex archive used the remote inventory then available and did not reproduce the later onboarding path finding until this supplement.

## Archive provenance

[GPT-6.2's original research](perspectives/GPT-6.2/README.md) is preserved separately. Seven Markdown documents matched the loose attachments byte-for-byte. All nine embedded files matched their declared digests, and the inner manifest was checked independently. The original PowerShell and its text-named copy were byte-identical. One transport copy is retained, SHA-256 de66cd4e6e7bccbd6287d31db381b698b1f3f0ca8c1801c0c2c145fbd9ec37f7. The supplied combined text was also archived. The transport was decoded as data; no publisher was run. Freebuff's execution window and the existing integration and milestone holds remain in force.
