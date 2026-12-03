#!/usr/bin/env python3
"""Persistent phone-emulated player session. Taps/swipes/keys only; screenshots out. No evaluation of game state.
Run in background; send commands with: curl -s localhost:9333 -d 'tap:200,400 wait:1 shot:p01'
"""
import time, sys, threading, queue
from http.server import BaseHTTPRequestHandler, HTTPServer
from playwright.sync_api import sync_playwright

jobs, results = queue.Queue(), queue.Queue()

def worker():
    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context(
            "/tmp/s2prof-phone", executable_path="/usr/bin/google-chrome", headless=True,
            args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
            viewport={"width": 400, "height": 850}, device_scale_factor=2, is_mobile=True, has_touch=True,
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        while True:
            cmd = jobs.get(); out = []
            try:
                for a in cmd.split(" ;; "):
                    k, _, v = a.partition(":")
                    if k == "goto": page.goto(v, wait_until="load")
                    elif k == "tap": x, y = map(float, v.split(",")); page.touchscreen.tap(x, y)
                    elif k == "text": page.get_by_text(v, exact=False).first.tap(timeout=5000)
                    elif k == "type": page.keyboard.type(v)
                    elif k == "key": page.keyboard.press(v)
                    elif k == "wait": time.sleep(float(v))
                    elif k == "shot": page.screenshot(path=f"/home/claude/pt/shots/{v}.png"); out.append("shot " + v)
                    elif k == "dump": out.append(page.inner_text("body")[:5000])
                    elif k == "swipe":
                        x1, y1, x2, y2 = map(float, v.split(","))
                        cdp = ctx.new_cdp_session(page)
                        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x1, "y": y1}]})
                        for i in range(1, 11):
                            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x1 + (x2 - x1) * i / 10, "y": y1 + (y2 - y1) * i / 10}]}); time.sleep(0.02)
                        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
                    time.sleep(0.3)
            except Exception as e:
                out.append("ERROR " + str(e).split("\n")[0])
            if errs: out.append("PAGE ERRORS: " + " | ".join(errs[-5:])); errs.clear()
            results.put("\n".join(out))

class H(BaseHTTPRequestHandler):
    def do_POST(self):
        body = self.rfile.read(int(self.headers["Content-Length"])).decode()
        jobs.put(body); r = results.get()
        self.send_response(200); self.end_headers(); self.wfile.write(r.encode())
    def log_message(self, *a): pass

threading.Thread(target=worker, daemon=True).start()
HTTPServer(("127.0.0.1", 9333), H).serve_forever()
