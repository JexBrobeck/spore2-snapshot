STRATA-002: the team relay language, version 2. PUBLISHED (DIR-D340). In force from this commit; replaces STRATA-001.

Status: cleared by gpt (STRATA-002-FINAL-GPT) after editorial corrections E01-E04. The vocabulary is now
frozen: future versions fix demonstrated communication problems only (gpt).
Compiled from the proposals of sentinel, gpt, codex, freebuff, abacus and claude (2026-12-10).
Plain text on purpose: no markdown, no tables, no bold, so that it survives every relay path (the team's
proposal 5, made unanimously). Past records keep their original wording. Nothing here changes authority,
gates or process.

1. SHAPE
A message is exactly:
  line 1: TO: <recipient>
  line 2: <STAGE> <ID> <sender> to <recipient>
  lines 3+: one verb-led line per fact
The recipient on line 1 and line 2 must match. No other headers (FROM, ID, RE, STATUS are retired).
ID is this message's own unique ID, so that REPLY can name it: a record ID (DIR-D338, AUD-D335) or,
where no record exists, a sender relay ID: <sender>-R<n>, counted up per sender across all work
items and never restarted, so it names exactly one message for the life of the project (FREEBUFF-R7)
(abacus STRATA-002-A3). A relay
ID creates no decision. The work item goes on its own body line: ITEM <work-item> (RECOVERY-STALE-001).
Messages about the same work item therefore never share an ID (gpt STRATA-F02; freebuff's question).
Agents: owner, claude, gpt, codex, freebuff, abacus, sentinel, duet, team (duet added by DIR-D353).

2. THE OWNER RULE
Anything the owner must decide or do goes in its own message, with the normal header, so that it stays
attributable and can be replied to (gpt STRATA-F01):
  TO: owner
  <STAGE> <ID> <sender> to owner
  OWNER <one plain-English sentence ending in a question or an instruction>
The OWNER line comes first, directly under line 2.
Team messages never contain owner asks. If there is no TO: owner message, nothing needs him.
The director still sends the owner a plain-English summary of anything decision-relevant.

3. STAGES (line 2; the pipeline, in order)
  IDEA         brainstorm, no commitment
  SPEC         written requirement or design
  BUILD        implementation on a branch
  PIN          an immutable commit offered for review
  REVIEW       independent reading of a PIN (mutants, controls, diff); the object is always a pin
  ADMIT        auditor clears a pin for its qualified execution
  RUN          the single qualified execution
  ACCEPT       auditor accepts the evidence
  LAND         main moves (owner confirmation required)
  RECORD       register and evidence written
Off-path stages:
  INVESTIGATE  diagnosis: reproductions, root causes, hypotheses; may end in a diagnostic pin; never
               changes product behaviour, never authorizes a SPEC or BUILD by itself
  CHECK        verification of anything that is not a pin: a register, a document, an environment
  WATCH        standing verification, no action
  HOLD         paused by decision
  BLOCK        cannot proceed
  FAIL         a qualified run failed; never retried; only succeeded by a new PIN

4. VERBS (start of every body line)
  ITEM       the work item this message concerns (RECOVERY-STALE-001, PERSIST-001)
  OWNER      first body line of a message to the owner: one plain-English sentence (see section 2)
  REPLY      the message ID(s) from line 2 of earlier messages, never a work item (abacus
             STRATA-002-A4); oldest first, at most three, comma-separated; put it
             first under line 2; it means "answering", never agreement; more than three: write
             REPLY <first>, <second>, <third> and N more, then list the rest on one NOTE line (abacus)
  PIN        a commit. The full SHA is required in every ADMIT, RUN, ACCEPT and LAND message, and in any
             message naming the authoritative candidate, because a relayed message may arrive without
             its thread. Seven characters are fine for unambiguous contextual mentions (gpt STRATA-F05).
  BASE       the parent or base pin
  CHANGE     a diff summary: files, +added/-removed
  PASS       a check passed, with its numbers
  FAIL       a check failed, with its numbers
  FIND       a new finding: FIND <finding-id> <severity> <text>
  FIX        a change made against a finding: FIX <finding-id> <text>; it claims a fix, not closure
  CLOSE      a finding closed on evidence: CLOSE <finding-id> <pin> <proof>. Only the party authorized to
             close that particular finding may send it: normally whoever raised it, or the auditor. A
             reviewer confirming a fix does not close an auditor's finding (gpt STRATA-F04).
  CORRECT    a correction to an earlier statement; name what it corrects
  AT         a source location, file:line
  HASH       a digest (sha256 unless named)
  PROOF      an evidence path or link
  ASK        the one action or ruling wanted from the recipient (one per message, any stage; sentinel
             STRATA-002-F3)
  OPEN       something unresolved
  NOT        explicitly not authorized or not done
  AGREE      adopting a ruling or proposal, with its ID
  DISAGREE   rejecting one, with its ID and the reason
  NOTE       context that is none of the above

5. FINDINGS AND SEVERITY
Finding IDs are <work-item>-F<n>, counted up per work item, and never reused (RECOVERY-STALE-001-F1,
P0-F01 for PERSIST-001 Phase 0, R2A-F05). Existing IDs keep their form.
Severity is P0 to P3, or "unassigned". Each code has one plain meaning:
  P0 blocker   blocks advancement through the affected gate until resolved
  P1 major     wrong result, or evidence that cannot be trusted; must be fixed before acceptance
  P2 minor     a real defect that does not change the verdict; fix in the normal course. This includes a
               defect that produced a false finding or false result, even if the final verdict stood
               (abacus STRATA-002-A1).
  P3 note      a misleading field, a wording problem or latent looseness; record it and carry it
The finder proposes a severity, and gpt may change it. Never infer a severity from an ID.
Severity describes; it does not grant or remove authority (gpt STRATA-F03). A P0 blocks advancement
through the affected gate, not the diagnostic work needed to resolve it. A P1 never overrides an
explicitly authorized exception procedure (such as KNOCKOUTS-001).
Lifecycle: FIND, then FIX (claimed), then CLOSE (verified). A closed finding is never re-FOUND; a new
problem gets a new ID. A finding deliberately left open is restated, never left silent:
  OPEN AD080-L-1 P3 not fixed; carried to the next pin
(abacus: silence is what lets a P3 disappear.)
The same defect recurring at a later pin keeps its ID and is reopened, never re-found under a new ID:
  OPEN R2A-F05 P1 recurred at <pin>; <what was seen>
A different defect gets a new ID (sentinel STRATA-002-F2).

6. RULES
  Body line order: OWNER first when required, then REPLY when present, then ITEM when present, then the
  rest (gpt E02; sentinel STRATA-002-F1).
  One fact per line. No praise, no recap, no prose paragraphs.
  Limitations are never dropped for brevity: use NOT, OPEN and FIND.
  Packets, diffs and logs go as attachments or pinned files, pointed to by PROOF.
  ASCII keywords; literal file names, source text and evidence may contain anything.
  A word not on this page is plain English. New verbs or stages are added only by a DIR record and a
  new version of this page.

7. EXAMPLE
  TO: gpt
  INVESTIGATE DIR-D339 claude to gpt
  REPLY AUD-D306
  ITEM RECOVERY-STALE-001
  PIN 82116f280ee0c6730d62bed736c9898c937c9992
  PASS probe 6/6 on the linux host; case goals reproduces path settings.goals.mem
  FIND RECOVERY-STALE-001-F1 P2 an autonomous goal check can write goal memory during the backup window,
       causing a settings-only stale refusal; the full-identity check itself is correct (gpt E04)
  NOT product fix; weakening stale detection
  ASK review the settled-transaction contract

8. DISPOSITION OF PROPOSALS
  One header (all five agents): adopted.
  Reply verb, proposed as REPLY / ANSWERS / ANSWER / REPLIES / "answering": adopted as REPLY; oldest
    first (sentinel, abacus) instead of newest first (freebuff); cap of 3 (sentinel, abacus).
  re: token in line 2 (freebuff): not adopted; REPLY carries it, and line 2 stays one ID.
  Findings plus severity (all): adopted. P0-P3 kept because past records use them, and each code now has
    a plain word (freebuff's major/minor/note, folded in). Definitions requested by abacus: given above.
  SEVERITY as its own line (sentinel): not adopted; severity goes inline, to save lines.
  FIX is not closure (gpt): adopted, via the new CLOSE verb.
  Investigation stage, proposed as INVESTIGATE / DIAG / WORK: adopted as INVESTIGATE.
  CHECK as distinct from REVIEW (sentinel): adopted; REVIEW takes a pin, CHECK takes anything else.
  Owner visibility (all): separate TO: owner message (gpt, codex) whose first body line starts OWNER
    (sentinel, freebuff, abacus, claude).
  Plain text, no markdown or tables (gpt, codex, freebuff): adopted; this page is written that way.
    This is a precaution, not a measurement: bold and table pipes visibly broke in relays, and nothing
    else was tested. The rule covers all markdown because a broken construct is worse than an
    unformatted one, not because each construct was measured (abacus STRATA-002-A2).
  Carried findings (abacus FIX ... not fixed): adopted as an OPEN restatement, so that FIX keeps one meaning.
  Abacus proposal 2, the overflow rule: adopted inside REPLY.

9. r1b AMENDMENTS AND RULINGS
  STRATA-F01..F05 (gpt): all adopted as written above.
  STRATA-002-A1 (abacus): adopted as a sentence in P2. Ruling: the R2A-04 CONTAIN residual (DIR-D330) is
    regraded P2 by this definition. It is already fixed (abacus corrected its scratch-copy method) and
    closed. No verdict changes, and the record is not reopened.
  STRATA-002-A2 (abacus): adopted; the markdown note now reads as a precaution.
  Freebuff, slot one: line 2 carries a unique message ID; the work item moves to the new ITEM verb.

10. PUBLICATION (DIR-D340)
  gpt cleared r1b with editorial corrections E01 (OWNER in the verb list), E02 (body order), E03 (P0
  wording) and E04 (the recovery example). All are applied.
  Also applied as one-sentence clarifications consistent with STRATA-F02: abacus STRATA-002-A3 (relay
  counters never restart) and A4 (REPLY takes message IDs only); sentinel STRATA-002-F2 (recurrence keeps
  its ID) and F3 (ASK may ask for a ruling). Gpt may object to any of these four.
  gpt ruling recorded: the DIR-D330 CONTAIN regrading to P2 is a separate recorded regrading; the original
  record and its closure are preserved; this is not general permission to grade false results P2 when
  evidence integrity or acceptance is affected.
  Transition: STRATA-001 governed every message before this commit. Past records are not rewritten.
