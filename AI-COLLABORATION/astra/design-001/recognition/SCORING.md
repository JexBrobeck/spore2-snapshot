# Field study scoring · freeze before T1

Use the original compact browser export locally, outside the repository. From this folder in PowerShell run `Get-Content -Raw -LiteralPath $privateFile | node score.cjs`. A rejected file produces no report. Preserve it privately and investigate without editing answers. Do not publish raw responses. Review any derived report for privacy before sharing. Schema checks alone cannot guarantee anonymity.

Recompute direction from camera and reflection, movement and feature from specimen identity. Reject disagreements with the export key or marks, duplicate or missing conditions, unknown fields and non-choice text. Output omits filenames, input order, reflections and raw answers.

For each question compare 18 baseline and candidate responses paired by specimen, view and size. Read arrays in direction, movement, feature order. Keep wrong and unsure distinct. Report all transitions including regressions, plus the two totals for each question. Inspect the 24 px cases separately. Horizontal reflection can differ within a pair. One person's results are descriptive. Do not pool the three questions as independent participants or infer general superiority.

Synthetic checks only. Run node score.test.cjs for scoring and rejection controls and node score-export.cjs Field-study.html for the isolated Playwright export check. See score-controls.log. No change to the study or the game.
