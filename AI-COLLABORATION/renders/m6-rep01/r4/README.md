# M6-REP-01 Revision 4 evidence

Node transcripts: `t_m6_rep01_anchors_r4.txt` and the three earlier representative suites; edge and grounding suites
were re-run unchanged. Browser readings: `browser-r4.json`; screenshots `browser-forest.png`,
`browser-regioncap-400.png`, `browser-antimeridian.png`, all at 1400x850 from the cloud browser.

What the browser actually showed: 8,019 anchored instances with 8,019 matrices written and 8,019 resident records, no
duplicate identity and no write/resident disagreement; a region cap of 400 reduced both to 400 with 7,619 region
suppressions; walking 300 m and back returned exactly the original 8,019 ids across two rebases; evicting every tile and
rebuilding returned the same 8,019 ids; the antimeridian had 10,740 ids with no duplicate; 60 degrees north had none
because the region records no vegetation there.

Not shown in the browser: per-category transition counts for an isolated band change (a rebase forces a second refresh,
so the classifier's last reading mixes both), lineage removal and cover reduction from live ecology, and any performance
claim.
