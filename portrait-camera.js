// W9. Picture fill is the default. Camera choice lasts for this page only.
(function mountPortraitCamera() {
  if (!document.getElementById('stage')) {
    if (!document.body.classList.contains('framed')) return
    const ready = new MutationObserver(() => {
      if (!document.getElementById('stage')) return
      ready.disconnect()
      mountPortraitCamera()
    })
    ready.observe(document.body,{childList:true,subtree:true})
    return
  }
  const stage = document.getElementById('stage'), canvas = document.getElementById('map')
  let mode, width, height, scale, x, y, floor, held = new Map(), multi, moved, start
  const clamp = (v, bound) => Math.max(-bound, Math.min(bound, v))
  // Keep text and controls outside the enlarged bitmap.
  const layer=document.createElement('div')
  layer.id='w9-camera'
  layer.style.cssText='position:absolute;inset:0;z-index:8;pointer-events:none;color:white;font:600 15px/1.35 system-ui'
  const cues=['left','right','top','bottom'].map((side,i)=>{
    const cue=document.createElement('span')
    cue.dataset.edge=side
    cue.setAttribute('aria-label','More field '+side)
    cue.textContent=['‹','›','⌃','⌄'][i]
    cue.style.cssText='position:absolute;text-align:center;background:#122232ee;border:1px solid #fff9;border-radius:18px;font:700 24px/32px system-ui;width:32px;'+
      (i<2?'top:43%;':'left:45%;')+side+':calc(8px + env(safe-area-inset-'+side+',0px))'
    layer.append(cue)
    return cue
  })
  const back=document.createElement('button'),labels=document.createElement('div')
  back.type='button'
  back.style.cssText='pointer-events:auto;position:absolute;top:35%;left:50%;transform:translateX(-50%);background:#123448;color:white;border:1px solid white;border-radius:22px;padding:10px 18px;white-space:nowrap;min-height:44px'
  labels.style.cssText='position:absolute;top:14%;left:10%;width:80%;box-sizing:border-box;padding:6px 10px;max-height:20%;overflow:auto;overflow-wrap:anywhere;white-space:pre-line;text-align:center;background:#0b1c2df5;border-radius:10px'
  layer.append(labels,back)
  function subject(){
    return mode==='close'?window.__patch?.selected:window.__stage?.me
  }
  // Field units: x / W and y / H are fractions from the top-left.
  // Patch uses 600 x 300, Stage 400 x 200. The field is centred in the
  // canvas; only its height, not the extra background, counts for panning.
  function fieldHeight(){
    const p=mode==='close'?window.__patch:window.__stage
    return height*(canvas.width/canvas.height)*(p.H/p.W)
  }
  function locate(a){
    const p=mode==='close'?window.__patch:window.__stage
    return [(a.x/p.W-.5)*width*scale,(a.y/p.H-.5)*fieldHeight()*scale]
  }
  function refresh(){
    if(!mode)return
    const dx=(width*scale-width)/2,dy=(fieldHeight()*scale-height)/2
    ;[dx-x,dx+x,dy-y,dy+y].forEach((v,i)=>{
      if(cues[i].hidden!==(v<.5))cues[i].hidden=v<.5
    })
    const a=subject(),[u,v]=a?.alive?locate(a):[0,0]
    const hide=!a?.alive||(Math.abs(x+u)<width/2&&Math.abs(y+v)<height/2)
    if(back.hidden!==hide)back.hidden=hide
    const text=mode==='close'?'Find creature':'Find my cell'
    if(back.textContent!==text)back.textContent=text
  }
  back.onclick=()=>{
    const a=subject()
    if(!a?.alive)return
    const [u,v]=locate(a)
    x=-u
    y=-v
    show()
  }
  function present(drawScene){
    return function(...args){
      if(!mode||mode!==__sys().view)return drawScene.apply(this,args)
      const g=canvas.getContext('2d'),original=g.fillText,lines=[]
      g.fillText=t=>lines.push(String(t))
      try{return drawScene.apply(this,args)}
      finally{
        delete g.fillText
        if(g.fillText!==original)g.fillText=original
        const text=lines.join('\n')
        if(labels.textContent!==text){
          labels.textContent=text
          labels.hidden=!text
          labels.style.pointerEvents=labels.scrollHeight>labels.clientHeight?'auto':'none'
        }
        refresh()
      }
    }
  }
  let baseClose,baseCells
  function install(){
    baseClose=window.drawPatch
    baseCells=window.drawCells
    labels.hidden=back.hidden=true
    labels.textContent=''
    stage.append(layer)
    window.drawPatch=present(baseClose)
    window.drawCells=present(baseCells)
    window.__draw()
  }
  function uninstall(){
    layer.remove()
    window.drawPatch=baseClose
    window.drawCells=baseCells
  }
  function show() {
    x = clamp(x, (width * scale - width) / 2)
    y = clamp(y, Math.max(0, (fieldHeight() * scale - height) / 2))
    refresh()
    canvas.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')'
  }
  let crop=false
  const toggle=document.createElement('button')
  toggle.type='button'
  toggle.id='w9-toggle'
  toggle.style.cssText='position:absolute;top:74%;left:12px;z-index:8;background:#123448;color:white;border-radius:20px;padding:8px 14px;min-height:44px'
  toggle.onclick=()=>{crop=!crop;sync()}
  function sync() {
    const w = stage.clientWidth, h = stage.clientHeight, v = stage.dataset.view
    const eligible = stage.classList.contains('ls-phone') && h > w && w && ['close','cells'].includes(v) ? v : null
    if(eligible){
      if(!toggle.isConnected)stage.append(toggle)
      toggle.textContent=crop?'Picture fill':'Crop field'
    }else toggle.remove()
    const next=crop?eligible:null
    if (next === mode && width === w && height === h) return
    if (mode) {uninstall();canvas.style.removeProperty('transform')}
    held.clear()
    width = w
    height = h
    mode = next
    if (!mode) {if(eligible)window.__draw();return}
    floor = scale = Math.max(1,height/fieldHeight())
    x = y = 0
    // Start near life even on a sparse tile. Read coordinates only once.
    const p = window.__patch
    if (mode === 'close' && p) {
      const focus = p.agents.reduce((best,a) =>
        a.alive && (!best || Math.abs(a.x-p.W/2)<Math.abs(best.x-p.W/2)) ? a : best, null)
      if (focus) x = (0.5-focus.x/p.W)*width*scale
    }
    install()
    show()
  }
  new MutationObserver(sync).observe(stage, {attributes:true, attributeFilter:['class','data-view']})
  new ResizeObserver(sync).observe(stage)
  sync()
  function pair() {
    const [a,b] = held.values()
    return [(a.clientX+b.clientX-width)/2, (a.clientY+b.clientY-height)/2,
      Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))]
  }
  function gesture(e) {
    if (!mode) return
    if (e.type==='pointerdown' && e.button!==0) return
    const id = e.pointerId, prev = held.get(id)
    if (!prev && (e.type !== 'pointerdown' || e.target !== canvas)) return
    // Document travel tracking runs before this stage listener. frame.js can
    // send a synthetic cancel without a pointer type instead of forwarding up.
    e.stopImmediatePropagation()
    if (e.cancelable) e.preventDefault()
    if (!prev) {
      canvas.setPointerCapture(id)
      if (!held.size) { start = e; moved = multi = false }
      else multi = true
      held.set(id,e)
      return
    }
    // Reuse the game's inverse canvas rectangle and centred field offset.
    const aim = () => pick({type:'pointerdown',clientX:e.clientX,clientY:e.clientY})
    if (e.type !== 'pointermove') {
      // A lift may arrive without a final move. Never pick at a drag endpoint.
      if (Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>7) moved=true
      held.delete(id)
      if (e.type === 'pointerup' && !multi && !moved) aim()
      return
    }
    const before = held.size === 2 && pair()
    held.set(id,e)
    if (before) {
      const [a,b,d] = pair(), z = Math.min(2*floor,Math.max(floor,scale*d/before[2]))
      x = a + (x-before[0])*z/scale
      y = b + (y-before[1])*z/scale
      scale = z
      show()
    } else if (!multi && (moved || Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>7)) {
      const from = moved ? prev : start
      moved = true
      if (mode === 'cells') return aim()
      x += e.clientX-from.clientX
      y += e.clientY-from.clientY
      show()
    }
  }
  for (const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])
    stage.addEventListener(name,gesture,{capture:true,passive:false})
})()
