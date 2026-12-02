import glob
import hashlib
import json
import pathlib
import statistics
import sys
from collections import defaultdict

from PIL import Image

root = pathlib.Path(sys.argv[1])
previous = root.parent / "collab-001-perf003-c2-01"
categories = {
    "program": "createProgram compileShader linkProgram getProgramInfoLog getProgramParameter getShaderInfoLog getShaderParameter useProgram getActiveUniform getActiveAttrib getUniformLocation getAttribLocation getShaderPrecisionFormat",
    "upload": "bufferData bufferSubData texImage2D texSubImage2D texStorage2D generateMipmap",
    "draw": "drawElements drawArrays drawElementsInstanced drawArraysInstanced",
}
gl = {"GL." + name: category for category, names in categories.items() for name in names.split()}


def spans(frame, name):
    rows = frame["rows"]
    totals, calls, methods = defaultdict(float), defaultdict(int), defaultdict(float)
    parents = [i for i, row in enumerate(rows) if row["name"] == name]
    if len(parents) != 1:
        raise ValueError(f"expected one {name}, got {len(parents)}")
    parent = parents[0]
    for i, row in enumerate(rows):
        up = row["parent"]
        while up is not None and up != parent:
            up = rows[up]["parent"]
        if up != parent:
            continue
        category = gl.get(row["name"], "traversal" if row["name"] == "scene-matrix-traversal" else None)
        if category:
            duration = row["end"] - row["start"] - sum(
                child["end"] - child["start"] for child in rows if child["parent"] == i
            )
            totals[category] += max(0, duration)
            calls[category] += 1
            methods[row["name"]] += max(0,duration)
    duration = rows[parent]["end"] - rows[parent]["start"]
    return {"elapsed": duration, "start": rows[parent]["start"], "end": rows[parent]["end"],
            "classified": dict(totals), "calls": dict(calls), "methods":dict(methods), "unclassified": duration - sum(totals.values())}


def samples(paths, historical=False):
    result = []
    failures = []
    for path in paths:
        source = json.loads(path.read_text(encoding="utf-8-sig"))
        for window in source["windows"]:
            if window.get("failure"):
                failures.append({"file": path.name, "error": window["failure"]})
            for obs in window["observations"]:
                stamps = obs["descentStamps"] + obs["standingStamps"][:1]
                submit = spans(obs["submission"], "render-submit")
                compile_frames = [f for f in obs["frames"] if f["stamp"] < obs["submission"]["stamp"]
                                  and any(r["name"] == "shader-precompile" for r in f["rows"])]
                prepare = spans(compile_frames[0], "shader-precompile") if compile_frames else None
                hold = None
                if not historical:
                    hold = [f for f in obs["frames"] if f["stamp"] < obs["submission"]["stamp"]][-1]
                    if compile_frames and compile_frames[0] is not hold:
                        raise ValueError("precompile must be in the single held callback")
                with Image.open(path.parent / obs["png"]) as image:
                    rgba = image.convert("RGBA")
                    pixels = hashlib.sha256(rgba.tobytes()).hexdigest()
                ready = next((r["elapsedMs"] for r in window["startup"] if r["event"] == "ready"),None)
                result.append({"readyMs":ready,"arm": source["variant"] if historical else source["arm"], "pair": window["pair"],
                    "detail": window["detailed"], "entry": obs["entry"], "submit": submit, "prepare": prepare,
                    "programs": obs.get("intervention",{}).get("programs"), "heldCallback": (hold["end"]-hold["start"]) if hold else None,
                    "longestEntryInterval": max(b-a for a,b in zip(stamps, stamps[1:])),
                    "totalToSubmit": submit["end"] - obs["trigger"]["start"], "resourceCounts": obs["geometry"],
                    "pixelHash": pixels, "geometryHash": obs["geometrySha256"], "before": obs["before"], "after": obs["after"],
                    "standingCount": len(set(obs["standingStamps"]))})
    return result, failures


historical, _ = samples(sorted(previous.glob("matrix-detail-*-detail1.json")), True)
tests, failures = samples(sorted(root.glob("fixed-*-detail[01].json")))
matches = []
for a in tests:
    if a["arm"] != "hold":
        continue
    other = next((b for b in tests if b["arm"] == "compile" and all(a[k] == b[k] for k in ("pair","detail","entry"))), None)
    if other:
        matches.append({k:a[k] for k in ("pair","detail","entry")} | {
            "equivalent": all(a[k] == other[k] for k in ("pixelHash","geometryHash","before","after")),
            "agreesWithPublishedComparators": all(
                all(a[k] == reference[k] for k in ("pixelHash","geometryHash","before","after"))
                for reference in historical if reference["entry"]==a["entry"]
            )})
groups = []
for data in (historical,tests):
    for arm, detail, entry in sorted({(r["arm"],r["detail"],r["entry"]) for r in data}):
        rows = [r for r in data if (r["arm"],r["detail"],r["entry"]) == (arm,detail,entry)]
        med = lambda values: round(statistics.median(values),2)
        group = {"arm":arm,"detail":detail,"entry":entry,"n":len(rows),
                 "submit":med(r["submit"]["elapsed"] for r in rows),
                 "totalToSubmit":med(r["totalToSubmit"] for r in rows),
                 "longest":med(r["longestEntryInterval"] for r in rows),
                 "unclassifiedSubmit":med(r["submit"]["unclassified"] for r in rows)}
        if any(r["heldCallback"] is not None for r in rows):
            group["heldCallback"] = med(r["heldCallback"] for r in rows)
        if any(r["prepare"] is not None for r in rows):
            group["precompile"] = med(r["prepare"]["elapsed"] for r in rows)
            if detail:
                group["precompileClassified"] = {k:med(r["prepare"]["classified"].get(k,0) for r in rows)
                                                 for k in ("program","upload","draw","traversal")}
        if detail:
            group["submitClassified"] = {k:med(r["submit"]["classified"].get(k,0) for r in rows)
                                        for k in ("program","upload","draw","traversal")}
            group["submitCalls"] = {k:med(r["submit"]["calls"].get(k,0) for r in rows)
                                    for k in ("program","upload","draw","traversal")}
        groups.append(group)
print(json.dumps({"summary":groups,"matches":matches,"historical":historical,"samples":tests,"failures":failures},indent=2))
