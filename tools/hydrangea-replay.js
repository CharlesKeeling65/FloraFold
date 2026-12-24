// Animate only the held stem between measured transforms. Petal movement,
// lighting, camera, and selection are all computed by the studio itself.
import { studio } from '../studio/src/view.js'
import { layout } from '../studio/src/arrangements.js'
import { dampPose } from '../studio/src/gesture.js'
const $ = (s) => document.querySelector(s)
const canvas = $('canvas'),
  note = $('#phase'),
  scene = $('#scene'),
  play = $('#play'),
  slider = $('#progress'),
  meter = $('#mm')
const modes = [...document.querySelectorAll('[data-mode]')]
const rows = window.hydrangeas
let row =
  rows.find((r) => String(r.scene) === location.hash.slice(1)) || rows[0]
let mode =
  new URLSearchParams(location.search).get('mode') === 'guard' ? 'guard' : 'new'
let view,
  project,
  index,
  animation = 0,
  running = false,
  close = true,
  edge = true,
  elapsed = 0
for (const r of rows)
  scene.add(
    new Option(r.scene === 4 ? '绣球与铁线莲' : '从空瓶插入四枝', r.scene),
  )
scene.value = row.scene

function interpolate(a, b, t) {
  if (t <= 0) return a
  if (t >= 1) return b
  return { ...a, ...dampPose(a, b, -28 * Math.log1p(-t)) }
}
function configure() {
  if (mode === 'guard' && !row.poses.guard) mode = 'new'
  for (const x of modes) {
    x.hidden = x.dataset.mode === 'guard' && !row.poses.guard
    x.setAttribute('aria-pressed', x.dataset.mode === mode)
  }
  const s = row.scene
  $('#back').href = 'index.html#' + s
  $('#try').href =
    'FloraFold.html?spacing=auto&elastic=' +
    Number(mode !== 'rigid') +
    '&guard=' +
    Number(mode === 'guard') +
    '&sample=' +
    s +
    '-start#' +
    s
  $('#tip').textContent =
    '第 ' +
    row.id +
    ' 枝 · ' +
    row.name +
    '　' +
    (mode === 'guard'
      ? '先在限位落点停住，再向外拉开。'
      : '看外侧小花离开相邻花朵后怎样恢复。')
  project = structuredClone(row.project)
  index = project.stems.findIndex((b) => b.id === row.id)
  project.camera.zoom *= close ? (s === 4 ? 4.55 : 3.45) : 1
  if (close && s === 'blank') project.camera.lift += 9
}
function draw(fast = false) {
  if (!view) return
  const i = Number(slider.value),
    p = row.poses,
    held = mode === 'guard' ? p.guard : p.new
  project.stems[index] =
    i <= 100
      ? interpolate(p.start, held, i / 100)
      : interpolate(held, p.away, (i - 100) / 100)
  view.setElastic(mode !== 'rigid')
  view.draw(
    project,
    edge ? row.id : null,
    0,
    true,
    fast && edge ? 'branch' : false,
  )
  const mm = Number(canvas.dataset.elasticMm || 0)
  note.textContent =
    i === 0
      ? '起始花形'
      : i < 100
        ? '靠近'
        : i === 100
          ? mode === 'guard'
            ? '限位落点'
            : '受挤处'
          : i < 200
            ? '拉开'
            : view.springActive
              ? '回弹中'
              : '拉开后'
  meter.hidden = false
  meter.textContent = '最大形变　' + mm.toFixed(1) + ' 毫米'
}
function stop() {
  cancelAnimationFrame(animation)
  running = false
  play.textContent = '播放回弹'
}
function settle() {
  draw()
  if (view.springActive) animation = requestAnimationFrame(settle)
}
function seek(v) {
  stop()
  slider.value = v
  settle()
}
function launch(release = false) {
  stop()
  running = true
  elapsed = release ? 1470 : 0
  let last = performance.now()
  play.textContent = '暂停'
  function step(now) {
    if (!running) return
    elapsed += Math.max(0, Math.min(80, now - last))
    last = now
    if (elapsed >= 2410) {
      seek(200)
      return
    }
    const percent =
      elapsed < 1400
        ? 100 * Math.max(0, (elapsed - 180) / 1220)
        : elapsed < 2190
          ? 100
          : 100 + (elapsed - 2190) / 2.2
    const previous = slider.value
    slider.value = percent
    if (previous !== slider.value || view.springActive)
      draw(slider.value !== '100' && slider.value !== '0')
    animation = requestAnimationFrame(step)
  }
  step(last)
}
async function init() {
  configure()
  const autoplay = !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (autoplay) slider.value = 0
  view = await studio(canvas, () => {}, layout(row.project.scene))
  draw()
  play.disabled = false
  scene.onchange = () => {
    row = rows.find((r) => String(r.scene) === scene.value)
    history.replaceState(null, '', '#' + row.scene)
    configure()
    seek(100)
  }
  for (const b of modes)
    b.onclick = () => {
      mode = b.dataset.mode
      configure()
      seek(slider.value)
    }
  for (const id of ['zoom', 'edge']) {
    const b = $('#' + id)
    b.onclick = () => {
      if (id === 'zoom') close = !close
      else edge = !edge
      b.setAttribute('aria-pressed', id === 'zoom' ? close : edge)
      configure()
      seek(slider.value)
    }
  }
  play.onclick = () => (running ? seek(slider.value) : launch())
  $('#press').onclick = () => seek(100)
  $('#release').onclick = () => launch(true)
  slider.oninput = () => seek(slider.value)
  const point = (e) => {
    const rect = canvas.getBoundingClientRect()
    seek((200 * (e.clientX - rect.left)) / rect.width)
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    point(e)
  }
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) point(e)
  }
  if (autoplay) launch()
  else settle()
}
init().catch((e) => {
  note.textContent = '回放需要支持 WebGL 2 的浏览器，请开启硬件加速。'
  console.error(e)
})
