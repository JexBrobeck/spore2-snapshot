#!/usr/bin/env python3
"""Player-input driver: mouse/keyboard only, screenshots out. No page.evaluate into game state.
usage: pw.py ACTION [ACTION ...]
  goto:URL  click:X,Y  text:Visible Text  type:STRING  key:KEY  wait:SECONDS  shot:NAME  wheel:X,Y,DY  drag:X1,Y1,X2,Y2
  dump  (prints visible text of the page body, as a reader would see it)
"""
import sys, time, json
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.connect_over_cdp("http://localhost:9222")
    ctx = b.contexts[0]
    page = ctx.pages[0] if ctx.pages else ctx.new_page()
    page.set_viewport_size({"width": 1440, "height": 900})
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console." + m.type + ": " + m.text) if m.type in ("error", "warning") else None)
    for a in sys.argv[1:]:
        k, _, v = a.partition(":")
        if k == "goto": page.goto(v, wait_until="load")
        elif k == "click":
            x, y = map(float, v.split(",")); page.mouse.click(x, y)
        elif k == "text":
            page.get_by_text(v, exact=False).first.click(timeout=5000)
        elif k == "btn":
            import re
            page.locator("button:visible, [role=button]:visible, a:visible").filter(has_text=re.compile("^\\s*" + re.escape(v) + "\\s*$")).first.click(timeout=5000)
        elif k == "choose":  # choose:BUTTON TEXT|/path/to/file  (player picks a file in the OS dialog)
            label, path = v.split("|")
            with page.expect_file_chooser() as fc:
                page.get_by_text(label, exact=False).first.click(timeout=5000)
            fc.value.set_files(path)
        elif k == "download":  # download:BUTTON TEXT|/save/path
            label, path = v.split("|")
            with page.expect_download(timeout=30000) as dl:
                page.get_by_text(label, exact=True).first.click(timeout=5000)
            dl.value.save_as(path); print("downloaded", dl.value.suggested_filename)
        elif k == "paste":  # paste:PLACEHOLDER SUBSTRING|/path  (player pastes a file's unmodified text)
            ph, path = v.split("|")
            page.locator(f"textarea[placeholder*='{ph}']:visible").first.fill(open(path).read())
        elif k == "type": page.keyboard.type(v)
        elif k == "key": page.keyboard.press(v)
        elif k == "wait": time.sleep(float(v))
        elif k == "shot":
            page.screenshot(path=f"/home/claude/pt/shots/{v}.png"); print("shot", v)
        elif k == "wheel":
            x, y, dy = map(float, v.split(",")); page.mouse.move(x, y); page.mouse.wheel(0, dy)
        elif k == "drag":
            x1, y1, x2, y2 = map(float, v.split(","))
            page.mouse.move(x1, y1); page.mouse.down(); page.mouse.move(x2, y2, steps=12); page.mouse.up()
        elif k == "dump":
            print(page.inner_text("body")[:6000])
        time.sleep(0.3)
    time.sleep(0.5)
    if errs:
        print("ERRORS/WARNINGS:", *errs[:15], sep="\n  ")
