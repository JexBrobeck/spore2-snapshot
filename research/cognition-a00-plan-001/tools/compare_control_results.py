#!/usr/bin/env python3
"""Numeric diff between the claimed control results and a local re-run.

Usage: python compare_control_results.py <claimed.json> <mine.json>
Prints the runtimes, the row counts and every numeric difference, with the largest.
"""
import json
import sys


def walk(a, b, path="", out=None):
    if out is None:
        out = []
    num = (int, float)
    if isinstance(a, num) and isinstance(b, num) and not isinstance(a, bool) and not isinstance(b, bool):
        if a != b:
            out.append((path, a, b, abs(a - b)))
    elif isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a:
                out.append((path + "/" + k, "<missing-claim>", b[k], None))
            elif k not in b:
                out.append((path + "/" + k, a[k], "<missing-mine>", None))
            else:
                walk(a[k], b[k], path + "/" + k, out)
    elif isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b):
            out.append((path, "len %d" % len(a), "len %d" % len(b), None))
        for i, (x, y) in enumerate(zip(a, b)):
            walk(x, y, path + "[%d]" % i, out)
    else:
        if a != b:
            out.append((path, a, b, None))
    return out


def main():
    if len(sys.argv) != 3:
        print(__doc__.strip())
        return 2
    claim = json.load(open(sys.argv[1], encoding="utf-8"))
    mine = json.load(open(sys.argv[2], encoding="utf-8"))
    diffs = walk(claim, mine)
    print("claimed runtime:", claim.get("runtime"))
    print("my runtime     :", mine.get("runtime"))
    print("claimed status :", claim.get("status"), "| my status:", mine.get("status"))
    print("claimed counts :", claim.get("positive_cases"), "pos /", claim.get("planted_defects"), "plants")
    print("my counts      :", mine.get("positive_cases"), "pos /", mine.get("planted_defects"), "plants")
    numeric = [d for d in diffs if isinstance(d[3], float)]
    text = [d for d in diffs if not isinstance(d[3], float)]
    print("numeric differences:", len(numeric), "largest:", max((d[3] for d in numeric), default=0))
    print("text differences   :", len(text))
    for d in diffs[:20]:
        print("  ", d)
    return 0


if __name__ == "__main__":
    sys.exit(main())
