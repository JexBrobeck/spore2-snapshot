import hashlib
import json
import pathlib
import statistics
import sys

from PIL import Image

directory = pathlib.Path(sys.argv[1])
rows, failures = [], []
for file in sorted(directory.glob("matrix-*-detail[01].json")):
    record = json.loads(file.read_text(encoding="utf-8-sig"))
    for window in record["windows"]:
        if window.get("failure"):
            failures.append({"file": file.name, "failure": window["failure"]})
        for sample in window["observations"]:
            draw = sample["submission"]
            submit = next(span for span in draw["rows"] if span["name"] == "render-submit")
            entry_stamps = sample["descentStamps"] + sample["standingStamps"][:1]
            entry_gaps = [b-a for a,b in zip(entry_stamps, entry_stamps[1:])]
            phases = {}
            for frame in sample["frames"]:
                if frame["stamp"] > draw["stamp"]:
                    break
                for span in frame["rows"]:
                    if span["name"] in ("shader-begin","shader-poll","shader-precompile","construction-work"):
                        phases.setdefault(span["name"], []).append(span["end"]-span["start"])
            with Image.open(directory / sample["png"]) as png:
                rgba = png.convert("RGBA")
                rgba_sha = hashlib.sha256(rgba.tobytes()).hexdigest()
            ready = next((r["elapsedMs"] for r in window["startup"] if r["event"] == "ready"),None)
            rows.append({
                "arm":record["arm"], "target":record["testHead"], "entry":sample["entry"],
                "pair":window["pair"], "detailed":window["detailed"], "startupReadyMs":ready,
                "maxIntervalMs":max(entry_gaps), "totalToSubmitMs":submit["end"]-sample["trigger"]["start"],
                "renderMs":submit["end"]-submit["start"], "preparation":sample["preparation"],
                "shader":sample.get("shader"), "phaseDurationsMs":phases, "rgbaSha256":rgba_sha,
                "geometrySha256":sample["geometrySha256"], "before":sample["before"], "after":sample["after"],
                "standingCount":len(set(sample["standingStamps"])),
                "activeResources":sample["geometry"], "exitResources":sample["exited"],
                "disposedResources":window.get("finalDisposal"),
            })

groups = []
for arm, entry, detailed in sorted({(r["arm"],r["entry"],r["detailed"]) for r in rows}):
    selected = [r for r in rows if (r["arm"],r["entry"],r["detailed"])==(arm,entry,detailed)]
    stat = lambda key: {"median":round(statistics.median(r[key] for r in selected),1),
                        "max":round(max(r[key] for r in selected),1)}
    groups.append({"arm":arm,"entry":entry,"detailed":detailed,"n":len(selected),
                   **{key: stat(key) for key in ("maxIntervalMs","totalToSubmitMs","renderMs","startupReadyMs")}})

matches=[]
for pair,entry,detail in sorted({(r["pair"],r["entry"],r["detailed"]) for r in rows}):
    samples=[r for r in rows if (r["pair"],r["entry"],r["detailed"])==(pair,entry,detail)]
    if len(samples)==2:
        matches.append({"pair":pair,"entry":entry,"detailed":detail,
                      **{key:all(row[key]==samples[0][key] for row in samples)
                         for key in ("rgbaSha256","geometrySha256","before","after")}})
print(json.dumps({"groups":groups,"matches":matches,"individual":rows,"failures":failures},indent=2))
