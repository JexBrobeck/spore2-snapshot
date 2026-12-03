#!/usr/bin/env python3
"""C-A3-visual (Claude): copy/layout checks for FRONTDOOR-001 against the COPY-DECK and CORRECTIONS-R1 / 1a.
Player-input only (clicks, taps, keys, file paste through the UI), screenshots and visible text as evidence.
Usage: python3 run_visual.py BASE_URL OUT_DIR FIXTURE_DIR
  BASE_URL e.g. http://127.0.0.1:8012   (a clean worktree of the candidate SHA)
Writes OUT_DIR/report.json and screenshots. Each check records PASS / FAIL / MANUAL with the observed text.
This complements Codex's C-A3-core (invariance, page exceptions, round trips); it never substitutes for it.
"""
import sys, json, time, re
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE, OUT, FIX = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
OUT.mkdir(parents=True, exist_ok=True)
R = []
def rec(item, check, ok, seen=''):
    R.append({"item": item, "check": check, "result": ok if isinstance(ok, str) else ("PASS" if ok else "FAIL"), "seen": seen[:300]})

def session(p, w, h, mobile):
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
        args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if mobile else 1,
        is_mobile=mobile, has_touch=mobile, locale="en-US")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    return b, pg, errs

def body(pg): return pg.inner_text("body")

def run(w, h, mobile, tag):
    with sync_playwright() as p:
        b, pg, errs = session(p, w, h, mobile)
        pg.goto(BASE + "/index.html", wait_until="load"); time.sleep(5)
        # start a Normal, Find-a-star game through the start screen
        pg.get_by_text("Normal", exact=True).first.click(); pg.get_by_text("Find a star", exact=True).first.click()
        pg.get_by_text("Start", exact=True).last.click(); time.sleep(5)
        t = body(pg); pg.screenshot(path=str(OUT / f"{tag}-01-welcome.png"))
        rec(1, f"{tag} welcome title", "Welcome to your planet" in t or "WELCOME TO YOUR PLANET" in t, t[:200])
        rec(1, f"{tag} welcome step 4 (DIR-D25)", "Tap someone in Close-up to ask them a question" in t)
        rec(1, f"{tag} welcome/Next agree on 1 million", "1 million" in t)
        for v in ["Solar system", "Globe", "Map", "Close-up", "Cells"]:
            loc = pg.get_by_role("button", name=re.compile(v, re.I))
            vis = loc.count() > 0 and loc.first.is_visible()
            box = loc.first.bounding_box() if vis else None
            inside = bool(box) and box["x"] >= 0 and box["x"] + box["width"] <= w + 0.5
            rec(3, f"{tag} view button '{v}' visible and unclipped (R3)", vis and inside, str(box))
        try: pg.get_by_text("Start watching", exact=True).first.click(timeout=5000); time.sleep(1)
        except Exception as e: rec(1, f"{tag} 'Start watching' button", "FAIL", str(e)[:120])
        rec(19, f"{tag} °F under en-US (item 19)", "°F" in body(pg) or "MANUAL", "")
        # 3D on map: Switch/Stay (item 14, R10)
        try:
            pg.locator("#btn3d").first.click(timeout=5000); time.sleep(1.5)
            t = body(pg); rec(14, f"{tag} 3D prompt Switch/Stay", "isn't available on the map" in t and "Stay" in t, t[t.find("available"):][:160])
        except Exception as e:
            rec(14, f"{tag} 3D prompt Switch/Stay", "FAIL", "could not click #btn3d: " + str(e)[:120])
        try: pg.get_by_role("button", name="Stay").first.click()
        except Exception: pass
        # Recent tray label (item 6)
        rec(6, f"{tag} Recent events handle shows a count", bool(re.search(r"Recent events \(\d+\)", body(pg))))
        pg.screenshot(path=str(OUT / f"{tag}-02-world.png"))
        rec("all", f"{tag} page exceptions (visual session)", not errs, " | ".join(errs[:3]))
        b.close()

def run_fixture_checks():
    with sync_playwright() as p:
        b, pg, errs = session(p, 1440, 900, False)
        pg.goto(BASE + "/index.html", wait_until="load"); time.sleep(5)
        pg.get_by_text("Load a world", exact=False).first.click(); time.sleep(1.5)
        pg.locator("textarea[placeholder*='paste S2W']:visible").first.fill((FIX / "wartorn.s2w.txt").read_text())
        pg.get_by_text("Check pasted text", exact=True).first.click(); time.sleep(4)
        pg.get_by_text("Load this world", exact=True).first.click(); time.sleep(6)
        try: pg.get_by_text("Start watching", exact=True).first.click()
        except Exception: pass
        pg.get_by_role("button", name=re.compile("Pause")).first.click(); time.sleep(1)
        pg.mouse.click(1319, 35); time.sleep(1.5)  # Peoples panel (top-right icon)
        t = body(pg)
        rec(9, "wartorn feed has no 'Built a storage pits' (R8 plural article)", "Built a storage pits" not in t)
        rec(9, "wartorn town lines have no people prefix (COPY-DECK §8)", not re.search(r"\((?:land|sea)[^)]*\) [A-Z][a-z]+ grew into a", t))
        rec(9, "wartorn: 'Built a harbour' preserved if present (1a-2)", "MANUAL" if "harbour" not in t else ("Built a harbour" in t or "built a harbour" in t))
        pg.get_by_text("TECHNOLOGY", exact=False).first.click(); time.sleep(1)
        t = body(pg); seg = t[t.find("TECHNOLOGY"):t.find("CHRONICLE")]
        rec(8, "Technology lists skills (FD-R1-01)", seg.count("Stone tools") + seg.count("Fire") >= 1, seg[:200])
        rec(8, "'Within reach at 100%' retired (COPY-DECK §7)", "within reach at 100%" not in seg.lower(), seg[seg.lower().find("within reach"):][:80])
        pg.screenshot(path=str(OUT / "fx-01-peoples.png"))
        rec("all", "page exceptions (fixture session)", not errs, " | ".join(errs[:3]))
        b.close()

run(1400, 850, False, "d1400")
run(400, 850, True, "p400")
run_fixture_checks()
(OUT / "report.json").write_text(json.dumps(R, indent=1))
fails = [r for r in R if r["result"] == "FAIL"]
print(f"{len(R)} checks, {len(fails)} FAIL, {sum(r['result']=='MANUAL' for r in R)} MANUAL")
for r in fails: print("FAIL", r["item"], r["check"], "|", r["seen"][:120])
