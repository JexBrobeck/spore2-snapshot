import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader'])
  for w,h in [(430,932),(390,844)]:
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True,locale='en-US')
    pg=ctx.new_page(); pg.goto(sys.argv[1]); pg.wait_for_timeout(3000)
    for n in ['Start','Start watching']:
      bt=pg.get_by_role('button',name=n,exact=True)
      if bt.count() and bt.first.is_visible(): bt.first.tap(); pg.wait_for_timeout(2000)
    pg.wait_for_timeout(20000)
    r=pg.evaluate("""()=>{const q=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.right),Math.round(r.top),Math.round(r.bottom)]};
      const btn=[...document.querySelectorAll('button')].filter(b=>/^(Play|Pause)$/.test(b.textContent.trim())).map(b=>{const r=b.getBoundingClientRect();return [b.textContent.trim(),Math.round(r.left),Math.round(r.right),Math.round(r.top)]});
      const why=[...document.querySelectorAll('.fr-banners *, .fr-banner *')].filter(e=>/Why\\?/.test(e.textContent)&&e.children.length==0).map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.right),Math.round(r.top)]});
      return {vw:innerWidth,docW:document.documentElement.scrollWidth,time:q('.fr-time'),banners:q('.fr-banners'),play:btn,bannerWhy:why}}""")
    pg.screenshot(path=f'/home/claude/pf2-{w}.png'); print(w,r); ctx.close()
  b.close()
