# M6-REP-01 Revision 3 evidence

Node transcripts are the `t_*.txt` files. Browser evidence was captured from the page at 1400x850 with `?anchors=2&nostart=1` against the `m6-rep-01-stable-anchors` branch.

| Reading | Value |
| --- | --- |
| Resident tiles | 60 |
| Planned candidates (sum over tiles) | 143,468 |
| Eligible anchors | 10,463 |
| Written matrices / rendered ids | 10,034 |
| Duplicate identities | 0 |
| Occupancy collisions (same bucket, different lineage) | 1,518 |
| Qualified planner at the same fixture (Revision 2 evidence) | 8,195 instances |
| After advance(60) twice | 10,806 ids on screen, 10,806 retained, 0 vanished |
| After walkBack(60) twice | 10,034 ids, 10,034 retained, 60 tiles, pose 0.719948316 / -0.632681854 |

The render differs from the qualified planner's density by about +22%, which the absolute-cover change explains: total cover now acts, where Revision 2 normalised it away.

Not exercised in the browser: a near-to-mid band swap under camera movement, eviction/reconstruction by object identity, high-latitude and antimeridian exploration, and budget saturation. Those are mathematical results only, and are labelled as such in the report.
