"""Compare decoded RGBA bytes. Identical dimensions are required."""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image

root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent
results = []
for pair in (1, 2, 3):
    paths = [root / f"{variant}-{pair}.png" for variant in ("baseline", "candidate")]
    if not all(path.exists() for path in paths):
        results.append({"pair": pair, "incomplete": True})
        continue
    images = [Image.open(path).convert("RGBA") for path in paths]
    if images[0].size != images[1].size:
        raise ValueError(f"Pair {pair} has nonidentical dimensions")
    a, b = (image.tobytes() for image in images)
    deltas = [max(abs(a[i + c] - b[i + c]) for c in range(4)) for i in range(0, len(a), 4)]
    results.append({
        "pair": pair,
        "size": images[0].size,
        "rgbaSha256": [hashlib.sha256(data).hexdigest() for data in (a, b)],
        "differentPixels": sum(d > 0 for d in deltas),
        "pixelsOverOne": sum(d > 1 for d in deltas),
        "maximumChannelDelta": max(deltas),
    })
print(json.dumps(results, indent=2))

