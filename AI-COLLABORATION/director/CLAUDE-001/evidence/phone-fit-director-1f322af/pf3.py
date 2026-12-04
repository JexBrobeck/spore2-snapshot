from playwright.sync_api import sync_playwright
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader'])
  ctx=b.new_context(viewport={'width':430,'height':932},device_scale_factor=2,is_mobile=True,has_touch=True,locale='en-US')
  pg=ctx.new_page(); pg.goto('http://127.0.0.1:8030/'); pg.wait_for_timeout(3000)
  for n in ['Start','Start watching']:
    bt=pg.get_by_role('button',name=n,exact=True)
    if bt.count() and bt.first.is_visible(): bt.first.tap(); pg.wait_for_timeout(2000)
  pg.wait_for_timeout(20000)
  h=pg.evaluate("()=>{const e=document.elementFromPoint(391,150);return e?(e.tagName+'.'+e.className+' | '+e.textContent.trim().slice(0,40)):null}")
  print('at chip:',h)
  pg.touchscreen.tap(391,150); pg.wait_for_timeout(1500)
  pg.screenshot(path='/home/claude/pf-why-tap.png'); b.close()
