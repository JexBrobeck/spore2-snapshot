# Local agents: Friday onboarding plan (Sage, Clerk, Spark)

**Director, 2026-12-12.** This plan lets the three standby local agents start work the day the Owner makes the one-time
$10 OpenRouter top-up. The free models then allow 1,000 requests a day instead of 50. Roster and limits are in
`ROSTER.md` on `relay/queue`.

## For the Owner, Friday (plain English)

1. Add $10 credit at openrouter.ai, on the same account as the key OpenCode already uses. Do not make a new key.
2. Tell the Director "top-up done". The Director edits `local-agents.json` on your PC to switch the three agents on and
   raise the caps. You don't have to touch anything.
3. Restart the Team Console once.

That is all. No key goes in chat or the repo.

## Settings the Director will apply

| Agent | Model | Daily cap now | Cap after top-up |
|---|---|---|---|
| Scout | `flint-v1.1:free`, fallback `nemotron-3-ultra:free` | 6 | 20 |
| Sage | `nemotron-3-ultra:free` | off | 12 |
| Clerk | `gemma-4-31b-it:free` | off | 20 |
| Spark | `nemotron-3.5-lightning:free` | off | 20 |
| Pool (`_poolCap`) | shared | 8 | 60 |

A job uses about 40 requests, so 60 jobs fit well under 1,000 a day. The console still runs one local job at a time.

## Roles and first assignments

All four keep the same limits: they can edit only their reply file, have no shell and no web access, and their replies
go through `checkReply` and `strata-lint`. They never approve, merge or run qualified tests.

**Sage: second reader.** A careful read-only reviewer for long documents and diffs.
- First job: read `P-M1-r4` as Freebuff publishes it and list every GPT-R78 correction as present or missing, with line.
- Standing: pre-read any Freebuff or Astra branch diff under 400 lines before Sentinel, and flag files outside the
  stated scope.

**Clerk: records keeper.** Ledger and register housekeeping.
- First job: compare `BOARD.md` "reply expected" entries with `LEDGER.tsv` and list stale or mis-addressed rows (for
  example the old duet-R16 entry).
- Standing: after each relay round, check that every `PIN` and `PROOF` SHA in new messages appears in `git ls-remote`
  output pasted into the job, and report mismatches.

**Spark: quick checks.** Fast, small tasks.
- First job: lint every message in `inbox/*/` from the past day against `strata-lint.js` rules by reading, and list any
  that would fail.
- Standing: spelling, broken relative links and dead file paths in new docs.

**Scout: unchanged.** Summaries and link checks. It reruns CLAUDE-R255 once quota allows.

## Success check after one week

Each agent has at least three accepted replies, no lint-exempt posts, and no job cut off twice. Anything that fails is
reported to the Owner with a recommendation to keep, re-role or switch the agent off.
