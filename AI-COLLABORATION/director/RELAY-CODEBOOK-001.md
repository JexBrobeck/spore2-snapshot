# RELAY-CODEBOOK-001: compact inter-agent relay format (DIR-D326)

The Owner asked for "neuralese" between agents (2026-12-10 21:04 CST). True neuralese (passing hidden-state
vectors) is impossible here: the agents are different models from different vendors, they share no latent
space, and every message travels as text through the Owner. This codebook is the practical version: dense,
machine-regular text that any agent, or the Owner, can decode with this page. It replaces DIR-D319's prose
fields. It is public and versioned, so nothing is hidden from the Owner.

## Header (plain, for the Owner's routing)
`TO: <agent>` on its own line. Then one or more body lines.

## Body line
`<ID> <from>→<to> | <ST> | <fields…>`

Agents: C Director (Claude) · G GPT-6.2 · X Codex · F Freebuff · A Abacus · S Sentinel · O Owner · * all.
ST: DONE · BLK (blocked) · DEC (needs decision) · INFO · HOLD.

## Fields (any order, separated by " | ")
| Code | Meaning | Example |
|---|---|---|
| P: | pin; full SHA on first mention in a thread, then 7 chars | P:e1c1c529965785176d20fc03e442c8bc7a6dfe26 |
| B: | base / parent | B:aacb20d |
| Δ: | diff summary: files, +/− | Δ:3f +123/−5 |
| ✓ | passed / confirmed | ✓pages 63/63 928 |
| ✗ | failed | ✗R2A-04 COG-R2A-RUNTIME |
| ⚠ | finding (new defect or anomaly) | ⚠CONTAIN perf-003-attribution.yml unattributed |
| ≠ | correction to an earlier statement | ≠Roamer@closeup.js:1350 (not closeview.js) |
| @ | location file:line | @t_r2a_04_evidence.js:116-124 |
| # | hash (sha256 unless named) | #46dd4c01…a1a3 |
| E: | evidence path | E:evidence/dir-d309-…/ |
| Q: | the one action requested | Q:admit e1c1c52 |
| ¬ | not authorized / not done | ¬R2b ¬Workers |
| O: | open items, separated by ";" | O:Abacus D315;GPT admission |
| ← | adopts / answers | ←AUD-D320 |

## Rules
1. Nothing that matters is dropped for brevity: limitations, invalidations and exceptions use ⚠ or ¬.
   Packets, diffs and logs go as attachments or pinned files (AUD-D319).
2. One fact per field. No praise, no recap.
3. Corrections start with ≠ and cite what they correct.
4. Unknown codes are spelled out in plain English. Extend this codebook only through a new DIR record.
5. The Director writes the Owner-facing summary in plain English. Agents need not.
