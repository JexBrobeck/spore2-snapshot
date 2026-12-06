# KNOCKOUTS-001 — KO-A01 full failure inventory (integration pin 4dd06d9)

Recovered from the raw per-seed results the full model tier wrote at 12:51 on 2026-12-06 (`ko_raw_full-4dd06d9.json`, all 5 seeds present, no child errors), re-judged with the suite's own `KO_FROM` / `KO_REPORT` at `TIER=full` on unchanged `tests/knockouts.js` (blob 205f44d). The re-judge reproduces the tier's count exactly: **16 failed**. The tier log showed only 8 because `tests/run.js` truncates displayed failures to 8.

| # | Probe | Expected effect that was not seen in ≥4/5 seeds |
|---|---|---|
| 1 | K2 Predators off (living, 40 y) | intermediate: plant cover falls |
| 2 | K3 Fungi off (living, 40 y) | intermediate: dead matter builds up (measured as standing plant mass) |
| 3 | K4 Disease off (wartorn, 80 y) | direct: larger towns |
| 4 | K4 Disease off | long-term: healing skills later or never |
| 5 | K5 War off (wartorn, 60 y) | direct: fewer towns conquered or sacked |
| 6 | K5 War off | intermediate: realms larger |
| 7 | K5 War off | long-term: fewer walls |
| 8 | K6 Trade routes off (wartorn, 80 y) | intermediate: slower spread of skills |
| 9 | K6 Trade routes off | long-term: fewer wonders |
| 10 | K8 Language and talk off (settled, 80 y) | intermediate: skills spread more slowly |
| 11 | K9 Tools off (settled, 80 y) | direct: slower work, smaller works |
| 12 | K9 Tools off | long-term: fewer wonders |
| 13 | K10 Boats off (seafaring, 80 y) | direct: no sea trade or fleets |
| 14 | K10 Boats off | long-term: coastal peoples spread less |
| 15 | Chain | routes → a sickness travels further |
| 16 | Chain | sea rises → coastal towns lose land |

Files: `ko_raw_full-4dd06d9.json` (raw), `ko_report-4dd06d9.json` (full report incl. per-seed values and chains), `ko_rejudge-4dd06d9.txt` (every PASS/FAIL line). This is the failure signature the named exception covers; any change to it needs separate adjudication (AUD-D219). Triage order per AUD-D219 §2.3: exposure → switch boundary → measurement validity → coupling. No tuning, no threshold changes.
