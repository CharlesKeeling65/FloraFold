import { studio } from '../studio/src/view.js'
import { initial } from '../studio/src/state.js'
import { layout } from '../studio/src/arrangements.js'

const $ = (s) => document.querySelector(s)
const canvas = $('canvas'),
  select = $('#stem'),
  play = $('#play'),
  frame = $('#frame'),
  note = $('#note')
const tracks = window.tracks
const modes = [...document.querySelectorAll('[data-mode]')]
for (const scene of [4, 1, 5]) {
  const group = document.createElement('optgroup')
  group.label = initial(false, scene).title
  tracks.forEach((r, i) => {
    if (r.scene === scene)
      group.append(new Option('花 ' + scene + '　#' + r.id + ' ' + r.name, i))
  })
  select.append(group)
}
select.value = tracks.findIndex((r) => r.scene === 4 && r.id === 1)
let mode = 'after',
  edge = true,
  close = true,
  baseZoom,
  timer,
  settle,
  active = false,
  view,
  project,
  track,
  origin
function update(fast = false) {
  if (!view) return
  const i = Number(frame.value)
  project.camera.zoom = close ? baseZoom * 2.1 : baseZoom
  const phase =
    i === 0
      ? '起点'
      : i === 24
        ? '落点'
        : i === 48
          ? '回到起点'
          : i > 24
            ? '回程'
            : '去程'
  project.stems[track.id - 1] = i === 0 ? origin : track[mode][i - 1]
  const limited = mode === 'guard' && track.limited[i - 1]
  note.textContent = track.name + '  ·  ' + (limited ? '挤压限位' : phase)
  $('#position').textContent = i + ' / 48'
  view.draw(
    project,
    edge ? track.id : null,
    0,
    true,
    fast && edge ? 'branch' : false,
  )
}
function stop() {
  clearTimeout(timer)
  clearTimeout(settle)
  play.textContent = '播放'
  active = false
}
function choose() {
  stop()
  track = tracks[select.value]
  project = initial(false, track.scene)
  const [lift, zoom, bg] = {
    1: [-6, 0.98, '#a39e95'],
    4: [-1, 0.92, '#a5a2aa'],
    5: [1, 0.95, '#91968d'],
  }[track.scene]
  baseZoom = zoom
  Object.assign(project.camera, {
    lift,
    zoom,
    bg,
    focusMode: 'group',
    nativeDOF: false,
  })
  origin = project.stems[track.id - 1]
  frame.value = 24
  $('#try').href =
    'FloraFold.html?spacing=auto' +
    (mode === 'guard' ? '&guard=1' : '') +
    '#' +
    track.scene
  update()
}
async function init() {
  choose()
  view = await studio(canvas, () => {}, layout(track.scene))
  play.disabled = false
  choose()
  select.onchange = choose
  for (const b of modes)
    b.onclick = () => {
      stop()
      mode = b.dataset.mode
      for (const x of modes) x.setAttribute('aria-pressed', x === b)
      $('#try').href =
        'FloraFold.html?spacing=auto' +
        (mode === 'guard' ? '&guard=1' : '') +
        '#' +
        track.scene
      update()
    }
  $('#zoom').onclick = () => {
    stop()
    close = !close
    $('#zoom').setAttribute('aria-pressed', close)
    update()
  }
  $('#edge').onclick = () => {
    stop()
    edge = !edge
    $('#edge').setAttribute('aria-pressed', edge)
    update()
  }
  $('#turn').onclick = () => {
    stop()
    frame.value = 24
    update()
  }
  const scrub = () => {
    stop()
    update(true)
    settle = setTimeout(() => update(), 140)
  }
  frame.oninput = scrub
  function point(e) {
    const rect = canvas.getBoundingClientRect()
    frame.value = Math.round(((e.clientX - rect.left) * 48) / rect.width)
    scrub()
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    point(e)
  }
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) point(e)
  }
  play.onclick = () => {
    if (active) {
      stop()
      update()
      return
    }
    stop()
    active = true
    play.textContent = '暂停'
    frame.value = 0
    update()
    function next() {
      if (!active) return
      frame.value = Number(frame.value) + 1
      if (frame.value === '48') {
        stop()
        update()
        return
      }
      update(true)
      timer = setTimeout(next, frame.value === '24' ? 550 : 65)
    }
    timer = setTimeout(next, 200)
  }
  window.onresize = () => {
    stop()
    update()
  }
}
init().catch((e) => {
  note.textContent = '预览需要 WebGL 2 和浏览器硬件加速'
  console.error(e)
})
