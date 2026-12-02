import hashlib
import json
import pathlib
import statistics
import sys

from PIL import Image

root = pathlib.Path(sys.argv[1])
rows = []
failures = []

for file in sorted([*root.glob("matrix-*-detail0.json"), *root.glob("matrix-detail-*-detail1.json")]):
    sample = json.loads(file.read_text(encoding="utf-8-sig"))
    for window in sample["windows"]:
        if window.get("failure"):
            failures.append({"file": file.name, "failure": window["failure"]})
        for obs in window["observations"]:
            descent = obs["descentStamps"] + obs["standingStamps"][:1]
            last = obs["submission"]
            render = next(span for span in last["rows"] if span["name"] == "render-submit")
            spans = obs["trigger"]["rows"] + [span for frame in obs["frames"] for span in frame["rows"]
                                                  if frame["stamp"] <= last["stamp"]]
            preparation_spans = {name: sum(s["end"]-s["start"] for s in spans if s["name"]==name)
                                 for name in ("terrain-window", "terrain-construction", "vegetation-and-fungi")}
            with Image.open(root / obs["png"]) as image:
                rgba = image.convert("RGBA")
                pixels = {"size": list(rgba.size), "sha256": hashlib.sha256(rgba.tobytes()).hexdigest()}
            rows.append({
                "variant": sample["variant"], "pair": window["pair"], "detailed": window["detailed"],
                "entry": obs["entry"], "firstCallbackMs": obs["first"]["end"] - obs["first"]["start"],
                "submissionCallbackMs": last["end"] - last["start"],
                "renderSubmitMs": render["end"] - render["start"],
                "triggerToSubmitEndMs": render["end"] - obs["trigger"]["start"],
                "longestEntryIntervalMs": max(b-a for a,b in zip(descent, descent[1:])),
                "pending": obs.get("preparation"), "preparationSpansMs": preparation_spans if window["detailed"] else None, "firstResourceCounts": obs["geometry"],
                "afterExit": obs["exited"], "afterDisposal": window.get("finalDisposal"),
                "geometrySha256": obs["geometrySha256"], "pixels": pixels,
                "before": obs["before"], "after": obs["after"],
                "standingDistinctTimestamps": len(set(obs["standingStamps"])),
                "prefixDistinctTimestamps": len(set(obs["descentStamps"])),
            })

def med(values, key):
    return round(statistics.median(row[key] for row in values), 3) if values else None

groups = []
for detail in (False, True):
    for entry in ("cold", "warm"):
        for variant in ("baseline", "warm", "staged"):
            selected = [r for r in rows if (r["detailed"], r["entry"], r["variant"]) == (detail, entry, variant)]
            keys = ("firstCallbackMs", "submissionCallbackMs", "renderSubmitMs", "triggerToSubmitEndMs", "longestEntryIntervalMs")
            groups.append({"variant": variant, "entry": entry, "detailed": detail, "n": len(selected),
                           "pendingMs": statistics.median(r["pending"]["elapsedMs"] for r in selected) if selected and variant=="staged" else None,
                           **{key:med(selected,key) for key in keys}})
matches = []
for detail in (False, True):
    for pair in (1, 2, 3):
        for entry in ("cold", "warm"):
            group = [r for r in rows if (r["detailed"], r["pair"], r["entry"]) == (detail, pair, entry)]
            if len(group) == 3:
                matches.append({"detailed":detail, "pair":pair, "entry":entry,
                                "pixelMatch": len({r["pixels"]["sha256"] for r in group}) == 1,
                                "geometryMatch": len({r["geometrySha256"] for r in group}) == 1,
                                "beforeMatch": all(r["before"]==group[0]["before"] for r in group),
                                "afterMatch": all(r["after"]==group[0]["after"] for r in group)})
print(json.dumps({"groups":groups,"failures":failures,"matches":matches,"records":rows},indent=2))
