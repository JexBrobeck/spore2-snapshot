#!/usr/bin/env python3
"""C-A3-visual navigation cases for 1a-9 (auditor G-A2d): after a world load schedules an auto-framing, a player
navigation (finder, breadcrumb, keyboard view button, history/event) must not be undone by the pending framing.
Method: player input only; compare screenshots taken right after the navigation and again 3 s later.
Usage: python3 nav_cases.py BASE_URL OUT_DIR FIXTURE_FILE"""
import sys, time, json
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops

BASE, OUT, FIX = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3]); OUT.mkdir(parents=True, exist_ok=True)
res = []

def diff(a, b):
    A, B = Image.open(a).convert("L"), Image.open(b).convert("L")
    box = (60, 140, 1180, 820)  # map area, excluding HUD/toasts
    d = ImageChops.difference(A.crop(box), B.crop(box)); h = d.histogram()
    return sum(i * n for i, n in enumerate(h)) / (sum(h) * 255)

def fresh(p):
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_context(viewport={"width": 1440, "height": 900}, locale="en-US").new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE + "/index.html"); time.sleep(5)
    pg.get_by_text("Load a world", exact=False).first.click(); time.sleep(1.5)
    pg.locator("textarea[placeholder*='paste S2W']:visible").first.fill(FIX.read_text())
    pg.get_by_text("Check pasted text", exact=True).first.click(); time.sleep(4)
    pg.get_by_text("Load this world", exact=True).first.click(); time.sleep(0.3)   # framing is now pending
    return b, pg, errs

def case(name, act):
    with sync_playwright() as p:
        b, pg, errs = fresh(p)
        try: pg.get_by_text("Start watching", exact=True).first.click(timeout=2000)
        except Exception: pass
        try:
            act(pg); time.sleep(0.4); a = OUT / f"{name}-a.png"; pg.screenshot(path=str(a))
            time.sleep(3.0); c = OUT / f"{name}-b.png"; pg.screenshot(path=str(c))
            d = diff(a, c); res.append({"case": name, "map_change_after_3s": round(d, 4), "result": "PASS" if d < 0.02 else "CHECK", "errors": errs[:3]})
        except Exception as e:
            res.append({"case": name, "result": "NOT RUN", "why": str(e)[:160], "errors": errs[:3]})
        b.close()

def finder(pg):
    f = pg.locator("#find"); f.click(); pg.keyboard.type("Hycoren"); time.sleep(1); pg.keyboard.press("Enter")
def crumb(pg):
    pg.locator("#crumbs a, #crumbs button").first.click()
def keyboard(pg):
    pg.locator("#views button").filter(has_text="Globe").first.focus(); pg.keyboard.press("Enter")
def history(pg):
    pg.mouse.click(1319, 35); time.sleep(1); pg.get_by_text("WHAT PEOPLES HAVE FOUND", exact=False).first.click(); time.sleep(0.5)
    pg.locator("text=/year \\d+ · /").first.click()

for n, a in [("finder", finder), ("breadcrumb", crumb), ("keyboard-view", keyboard), ("history-event", history)]: case(n, a)
(OUT / "nav.json").write_text(json.dumps(res, indent=1)); print(json.dumps(res, indent=1))
