// Opt-in diagnostic. Load once after the shell is ready.
(() => {
  const stage = document.getElementById('stage'), canvas = document.getElementById('map')
  let mode, width, height, scale, x, y, floor, held = new Map(), multi, moved, start
  const clamp = (v, bound) => Math.max(-bound, Math.min(bound, v))
  function show() {
    x = clamp(x, (width * scale - width) / 2)
    y = clamp(y, Math.max(0, (width * scale / 2 - height) / 2))
    canvas.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')'
  }
  function sync() {
    const w = stage.clientWidth, h = stage.clientHeight, v = stage.dataset.view
    const next = stage.classList.contains('ls-phone') && h > w && w && ['close','cells'].includes(v) ? v : null
    if (next === mode && width === w && height === h) return
    if (mode) canvas.style.removeProperty('transform')
    held.clear()
    width = w
    height = h
    mode = next
    if (!mode) return
    floor = scale = 2 * height / width
    x = y = 0
    // Start near life even on a sparse tile. Read coordinates only once.
    const p = window.__patch
    if (mode === 'close' && p) {
      const focus = p.agents.reduce((best,a) =>
        a.alive && (!best || Math.abs(a.x-p.W/2)<Math.abs(best.x-p.W/2)) ? a : best, null)
      if (focus) x = (0.5-focus.x/p.W)*width*scale
    }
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
    if (!mode || e.pointerType !== 'touch') return
    const id = e.pointerId, prev = held.get(id)
    if (!prev && (e.type !== 'pointerdown' || e.target !== canvas)) return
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
  for (const name of ['pointerdown','pointermove','pointerup','pointercancel'])
    window.addEventListener(name,gesture,{capture:true,passive:false})
})()
