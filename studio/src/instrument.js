// Opt in with ?diagnose=1. The panel samples only active gestures, keeps
// bounded timing arrays, and never reads project names, photos or messages.
export function instrument(view, canvas) {
  const first = Math.round(performance.now())
  const panel = document.createElement('details')
  panel.id = 'diagnostics'
  panel.innerHTML =
    '<summary>性能</summary><pre></pre><button type="button">清零</button>'
  document.body.append(panel)
  const output = panel.querySelector('pre')
  const lamp = document.querySelector('#lighting')
  const intervals = [],
    inputs = []
  let next = 0,
    last = 0,
    waiting = 0,
    move = 0,
    release = 0,
    settle = 0,
    losses = 0
  function add(xs, v) {
    xs.push(v)
    if (xs.length > 240) xs.shift()
  }
  function p95(xs) {
    return xs.length
      ? [...xs]
          .sort((a, b) => a - b)
          [Math.ceil(xs.length * 0.95) - 1].toFixed(1) + ' ms'
      : '—'
  }
  function update() {
    if (!panel.open) return
    const d = view.diagnostics()
    output.textContent = [
      '编辑器首次绘制  ' + first + ' ms',
      '渲染路径  ' + d.path + ' · ' + canvas.width + ' × ' + canvas.height,
      '操作帧间隔 P95  ' + p95(intervals),
      '输入至帧回调 P95  ' + p95(inputs),
      '松手至稳定  ' + (settle ? Math.round(settle) + ' ms' : '—'),
      '场景几何  ' + (d.geometryBytes / 1048576).toFixed(1) + ' MiB',
      '纹理 ' + d.textures + ' · 几何 ' + d.geometries + ' · 线程 ' + d.workers,
      '画布中断  ' + losses + ' 次',
      '仅本机 · 最近 240 次采样',
    ].join('\n')
  }
  function reset() {
    cancelAnimationFrame(next)
    intervals.length = inputs.length = 0
    next = last = waiting = move = release = settle = losses = 0
    update()
  }
  function sample() {
    next = 0
    const now = performance.now()
    if (waiting) {
      add(inputs, now - waiting)
      waiting = 0
    }
    if (move && last) add(intervals, now - last)
    last = now
    if (
      release &&
      now - release >= 100 &&
      lamp.dataset.state === 'ready' &&
      canvas.dataset.elasticActive !== '1'
    ) {
      settle = now - release
      release = 0
    }
    if (now - move < 65 || (release && now - release < 10000))
      next = requestAnimationFrame(sample)
    else {
      last = move = release = 0
      update()
    }
  }
  function onInput(e) {
    if (document.hidden || !(e.target === canvas || e.target.type === 'range'))
      return
    if (e.type === 'pointermove' && !e.buttons) return
    if (e.type === 'change' || e.type === 'pointerup') {
      release = performance.now()
      move = 0
    } else {
      if (!waiting) waiting = performance.now()
      move = performance.now()
      release = 0
    }
    if (!next) next = requestAnimationFrame(sample)
  }
  for (const k of [
    'pointerdown',
    'pointermove',
    'pointerup',
    'input',
    'change',
  ])
    document.addEventListener(k, onInput, { passive: true, capture: true })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(next)
      next = last = waiting = move = release = 0
    }
  })
  canvas.addEventListener('webglcontextlost', () => {
    losses++
    update()
  })
  panel.ontoggle = update
  panel.querySelector('button').onclick = reset
}
