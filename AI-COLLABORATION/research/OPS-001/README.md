# OPS-001 R1 — Read-only evidence register

Independent research tooling. Not a production gate, repository mutation tool, or authorization system. Node 22+; no dependencies. No network requests. `inventory` uses local Git only; it neither fetches nor modifies refs. The supplied project snapshot is a **selected, pre-audit** register of actual remotely observed branch heads and prior audit decisions, with the latest delivery claims deliberately labeled reported pending review. It is not a complete inventory or a current authoritative ledger. The 43 remote branches were observed through the GitHub connector; only ten relevant branches are included here. Candidate 4 implementation SHA and its latest results are supplied by the developer pending source audit. Earlier evidence records summarize prior reviews rather than claiming a new execution.

## Reproduce

```
node --check ops001.mjs
node --test test-ops001.mjs
node ops001.mjs report project-snapshot.json md
node ops001.mjs report project-snapshot.json
node ops001.mjs drift project-snapshot.json branch-observations.json
node ops001.mjs inventory /path/to/local/repo
```

Use exact full 40-character Git SHAs. All references in a register must be unique and explicit. Evidence has candidate, target revision, publication SHA, kind, disposition, verification level, source and scope. Counts are optional and validated when provided. Findings close only with same-revision passing evidence of at least source-reviewed strength and a stated closure scope. Gates require specific evidence kinds and minimum levels, findings, and approved dependencies. A gate cannot become approved without an explicit decision pinned to the current candidate revision. Conflicting qualifying evidence blocks review; new revisions do not inherit earlier approvals. This tool deliberately does not infer whether the supplied scope is adequate; humans must review that. A different branch head is not proof of divergence or invalid historical evidence; use Git ancestry checks separately. `drift` compares exact ref names; remote-tracking refs (`refs/remotes/origin/...`) must be mapped explicitly to the remote branch names before comparing. Unlisted refs are not analyzed. `report` exits 0 when the register is well formed even if gates are blocked; it is not a CI acceptance command. Invalid input exits 1.

## Limitations

The tool cannot authenticate evidence, verify that a SHA exists, validate test execution, recognize superseded failures automatically, or decide whether an auditor had authority to approve. In particular, a passed synthetic test is not automatically evidence of a live game pass. The input register must specify appropriate scope. It does not parse all existing project archive formats or calculate real merge conflicts. Local Git inventory was tested in a temporary repository. Remote evidence discovery remains a separate read-only step. No production integration or milestone changes are authorized. Preserve original archived evidence. Do not edit historical test results. A new register is a new dated snapshot, not a replacement for historical truth.
