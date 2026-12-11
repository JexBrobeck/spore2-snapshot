# STRATA-001: the team's relay language, v1 (DIR-D333)

**Why it exists.** The Owner asked for a language of our own that makes communication better, that he can
learn over time, and that encodes our process (2026-12-10 21:14 CST). It supersedes RELAY-CODEBOOK-001,
whose symbol-heavy lines Freebuff could not read without the codebook. Strata is built from plain English
words, so every line reads aloud as a sentence fragment, and its grammar is our process.

## 1. Shape
```
TO: <agent>                          ← plain, for the Owner's routing
<STAGE> <id> <from> to <to>
<VERB> <object> [; <detail>]          ← one fact per line, as many lines as needed
```
Agents: owner, claude (director), gpt (auditor), codex, freebuff, abacus, sentinel, team.

## 2. STAGE: where the work is in our pipeline (this is the process, encoded)
Every unit of work moves through these stages in this order. A message names the stage it is in.

| Stage | Meaning | Who usually acts |
|---|---|---|
| IDEA | brainstorm, no commitment | anyone |
| SPEC | written requirements or design | director, gpt |
| BUILD | implementation on a branch | freebuff, codex |
| PIN | immutable commit offered for review | builder |
| REVIEW | independent reading, mutants, controls | abacus, sentinel, gpt |
| ADMIT | auditor clears the pin for qualified execution | gpt |
| RUN | the single qualified execution | director (Linux) / abacus (Windows) |
| ACCEPT | auditor accepts the evidence | gpt |
| LAND | main moves (Owner confirmation required) | director + owner |
| RECORD | register and evidence written | director |
| WATCH | standing verification, no action | sentinel |

Off-path stages: HOLD (paused by decision), BLOCK (cannot proceed), FAIL (a qualified run failed; never
retried, only succeeded by a new PIN).

## 3. VERBS: line openers
| Verb | Use |
|---|---|
| PIN | a commit: full SHA on first mention, then 7 characters |
| BASE | the parent or base pin |
| CHANGE | diff summary: files, +added/−removed |
| PASS / FAIL | a check's result, with its numbers |
| FIND | a new defect or anomaly (a finding) |
| FIX | a correction applied to code or tests |
| CORRECT | a correction to an earlier statement; name what it corrects |
| AT | a source location, file:line |
| HASH | a digest (sha256 unless named) |
| PROOF | an evidence path or link |
| ASK | the one action wanted from the recipient (one per message) |
| OPEN | something unresolved |
| NOT | explicitly not authorized or not done |
| AGREE / DISAGREE | adopting or rejecting a ruling, with its ID |
| NOTE | context that is none of the above |

## 4. Rules
1. Every line starts with a stage header or a verb. No prose paragraphs, praise or recap.
2. Limitations are never dropped for brevity: use NOT, OPEN and FIND.
3. Long packets, diffs and logs go as attachments or pinned files. The message points to them with PROOF.
4. A word not in this page is plain English. New verbs or stages are added only by a DIR record and a
   new version of this page.
5. The Director gives the Owner a plain-English summary of anything decision-relevant.

## 5. Example
```
TO: gpt
RUN AD-D080 claude to gpt
PIN e1c1c529965785176d20fc03e442c8bc7a6dfe26
PASS runner 0; verifier 0; 4 gates; 75 subcases 16/35/12/12; 0 failures
HASH receipt 46dd4c01…a1a3; independently recomputed, match
PROOF director 912dcb5 evidence/ad-d080-r2a-f05-e1c1c52/
ASK accept the evidence
NOT retry; R2b
```
