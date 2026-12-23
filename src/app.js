import {
  flowers,
  branch,
  initial,
  check,
  history,
  clamp,
  materials,
  ribbons,
} from './state.js'
import { studio } from './view.js'
import { icon } from './icons.js'
const $ = (s) => document.querySelector(s),
  all = (s) => document.querySelectorAll(s),
  canvas = $('canvas'),
  mobile = () => matchMedia('(max-width:900px)').matches
let p = initial(),
  id = 13,
  H = history(p),
  mode = 'adjust',
  list = false,
  pane = '',
  timer,
  view,
  overlap = false,
  dirty = false
const modes = [
  ['adjust', 'tune', '调整'],
  ['trim', 'cut', '修剪'],
  ['wrap', 'wrap', '包装'],
  ['photo', 'camera', '摄影'],
]
const current = () => p.stems.find((b) => b.id === id)
const btn = (a, label = '', ic = '', cls = '') =>
  `<button class="${cls}" data-act="${a}">${ic ? icon(ic) : ''}${label}</button>`
const row = (a, b) => `<div class="row">${a}${b}</div>`
const options = (names, v, action) =>
  `<div class="actions">${names.map((n, i) => btn(action + ':' + i, n, '', v === i ? 'choice active' : 'choice')).join('')}</div>`
const thumbnail = (t) =>
  `<img draggable="false" alt="" src="${view.thumbs[t]}">`
function toast(s) {
  clearTimeout(timer)
  $('#notice').textContent = s
  $('#notice').classList.add('show')
  timer = setTimeout(() => $('#notice').classList.remove('show'), 2500)
}
function render() {
  overlap = view.draw(p, id)
  $('#zoom').textContent = Math.round(p.camera.zoom * 100) + '%'
  if ($('#warn')) $('#warn').hidden = !overlap
}
function commit() {
  H.record(p)
  dirty = true
  refresh()
}
function add(t, copy = false, x = 0, z = 0) {
  if (p.stems.length >= 15) return toast('已放入 15 枝，请先移除一枝')
  const next = Math.max(0, ...p.stems.map((b) => b.id)) + 1
  const b = copy
    ? structuredClone(current())
    : branch(
        next,
        t,
        11 + ((next * 7) % 23),
        ((next * 137) % 360) - 180,
        0,
        10,
        x,
        z,
      )
  if (copy) {
    b.az = b.az > 154 ? b.az - 26 : b.az + 26
    b.id = next
  }
  id = next
  p.stems.push(b)
  mode = 'adjust'
  commit()
  toast('已添加 · ' + flowers[b.type][0])
}
function cards(q = '') {
  const box = $('#cards')
  box.innerHTML =
    flowers
      .map(([name, en], i) =>
        [name, en].some((v) => v.toLowerCase().includes(q.trim().toLowerCase()))
          ? `<button class="card" draggable="true" data-act="add:${i}" title="添加${name}">${thumbnail(i)}<span>${name}</span><i>${icon('plus')}</i></button>`
          : '',
      )
      .join('') || '<small>没有匹配的花材</small>'
}
function library() {
  $('#tabs').innerHTML =
    btn('lib', '花材库', '', !list ? 'active' : '') +
    btn(
      'list',
      '已插花枝 <b>' + p.stems.length + '</b>',
      '',
      list ? 'active' : '',
    )
  const el = $('#library')
  if (!list) {
    el.innerHTML =
      '<label class="search">' +
      icon('search') +
      '<input id="query" type="search" placeholder="搜索花材" aria-label="搜索花材"></label><div id="cards"></div><p class="libraryHint">点击或拖入画布，添加花材</p>'
    cards()
    $('#query').oninput = (e) => cards(e.target.value)
  } else
    el.innerHTML =
      p.stems
        .map((b, i) =>
          btn(
            'pick:' + b.id,
            thumbnail(b.type) +
              flowers[b.type][0] +
              '<small>#' +
              (i + 1) +
              '</small>',
            '',
            b.id === id ? 'stem active' : 'stem',
          ),
        )
        .join('') || '<p class="empty">还没有花枝</p>'
}
function range(k, title, min, max, unit, step = 1) {
  const v = (mode === 'photo' ? p.camera : current())[k]
  return `<label class="range">${row(title, `<output>${v}${unit}</output>`)}<input aria-label="${title}" type="range" data-range="${k}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${v}" style="--pc:${(100 * (v - min)) / (max - min)}%"></label>`
}
function select(k, names, v) {
  return `<select aria-label="选择款式" data-key="${k}">${names.map((n, i) => `<option ${i === v ? 'selected' : ''} value="${i}">${n}</option>`).join('')}</select>`
}
const color = (key, val) =>
  `<input aria-label="调整颜色" type="color" data-key="${key}" value="${val}">`
function inspector() {
  const b = current()
  const el = $('#inspector')
  $('#modes').innerHTML = modes
    .map(([key, ic, name]) => btn(key, name, ic, mode === key ? 'active' : ''))
    .join('')
  $('#mobile').innerHTML = [
    ['lib', 'flower', '花材'],
    ['list', 'list', '已插'],
    ...modes,
  ]
    .map(([key, ic, name]) =>
      btn(
        'mobile:' + key,
        name,
        ic,
        (pane === 'left' ? (list ? 'list' : 'lib') : pane ? mode : '') === key
          ? 'active'
          : '',
      ),
    )
    .join('')
  if (mode === 'photo') {
    const c = p.camera
    el.innerHTML =
      '<h2>摄影布景</h2><h3>背景颜色</h3><div class="swatches">' +
      ['#f3efe9', '#e4eae2', '#eedede', '#dfe6ee', '#404841']
        .map(
          (v) =>
            `<button title="${v}" data-act="bg:${v}" style="background:${v}" class="chip ${v === c.bg ? 'active' : ''}"></button>`,
        )
        .join('') +
      color('bg', c.bg) +
      '</div><h3>灯光色温</h3>' +
      options(
        ['暖光', '日光', '冷光'],
        [3200, 5500, 6500].indexOf(c.light),
        'light',
      ) +
      '<h3>镜头焦距 · mm</h3>' +
      options([35, 50, 85], [35, 50, 85].indexOf(c.lens), 'lens') +
      '<h3>光圈 · 点击花朵对焦</h3>' +
      options(
        ['ƒ/2.8', 'ƒ/5.6', 'ƒ/11'],
        [2.8, 5.6, 11].indexOf(c.aperture),
        'aperture',
      ) +
      btn(
        'focus',
        c.focus
          ? '焦平面 ' + Math.round(c.focus) + ' cm · 关闭景深'
          : '开启景深',
        'camera',
        'wide outline',
      ) +
      range('ev', '曝光补偿', -1, 1, ' EV', 0.1) +
      range('pitch', '相机俯角', -15, 89, '°') +
      btn('export', '预览与出图', 'camera', 'primary wide') +
      btn('reset', '复位镜头', 'reset', 'thin wide')
    return
  }
  if (mode === 'wrap') {
    el.innerHTML =
      '<h2>手捧包装</h2>' +
      (!p.hand
        ? '<p class="empty">包装仅在手捧花中显示</p>' +
          btn('bouquet', '切到手捧花', 'wrap', 'primary wide')
        : '<h3>包装纸 · 从内到外</h3>' +
          p.layers
            .map(
              (l, i) =>
                '<div class="paper">' +
                row(
                  '第 ' + (i + 1) + ' 层',
                  '<div>' +
                    (i ? btn('up:' + i, '', 'up') : '') +
                    (i < p.layers.length - 1
                      ? btn('down:' + i, '', 'down')
                      : '') +
                    btn('copylayer:' + i, '', 'copy') +
                    btn('remove:' + i, '', 'trash') +
                    '</div>',
                ) +
                row(
                  color('paper:' + i, l.color),
                  select('mat:' + i, materials, l.mat),
                ) +
                '</div>',
            )
            .join('') +
          btn('layer', '添加纸层', 'plus', 'wide outline') +
          '<h3>丝带</h3>' +
          row(color('silk', p.silk), select('ribbon', ribbons, p.ribbon)))
    return
  }
  if (!b) {
    el.innerHTML =
      '<div class="empty">' +
      icon('flower') +
      '<p>从花材库添加第一枝花</p>' +
      btn('lib', '打开花材库', '', 'outline') +
      '</div>'
    return
  }
  const title = mode === 'trim' ? '修剪花枝' : '花枝调整'
  const summary =
    row('<h2>' + title + '</h2>', btn('default', '重置', 'reset', 'thin')) +
    '<div class="summary">' +
    thumbnail(b.type) +
    '<div><h3>' +
    flowers[b.type][0] +
    '</h3><small>' +
    flowers[b.type][1] +
    '</small></div><small class="count">#' +
    (p.stems.indexOf(b) + 1) +
    '</small></div>'
  if (mode === 'trim') {
    el.innerHTML =
      summary +
      range('cut', '底端剪短', 0, 8, ' cm', 0.5) +
      '<small>剩余主茎约 ' +
      (flowers[b.type][2] - b.cut) +
      ' cm · 保留插深</small><h3>叶片管理</h3><small>点击移除，再次点击恢复</small><div class="swatches divider">' +
      Array.from({ length: b.type === 5 ? 12 : 3 }, (_, i) =>
        btn(
          'leaf:' + i,
          '叶 ' + (i + 1),
          b.removed.includes(i) ? 'plus' : 'leaf',
          'choice ' + (b.removed.includes(i) ? '' : 'active'),
        ),
      ).join('') +
      '</div>' +
      btn('restore', '恢复全部叶片', 'reset', 'wide outline')
    return
  }
  el.innerHTML =
    summary +
    range('depth', '插入深度', 4, 16, ' cm', 0.5) +
    range('tilt', '倾斜角度', 0, 65, '°') +
    range('az', '朝向', -180, 180, '°') +
    range('spin', '整枝旋转', -180, 180, '°') +
    '<div class="divider">' +
    row('<h3>枝叶修剪</h3>', btn('trim', '修剪', 'cut', 'outline')) +
    '<small>剪短花茎或移除叶片</small></div><div class="actions">' +
    btn('copy', '复制', 'copy') +
    btn('delete', '移除', 'trash', 'danger') +
    '</div><div class="warning" id="warn" hidden>部分花冠有重叠，可保留当前构图。</div>'
}
function refresh() {
  $('#title').innerHTML = '<span></span>' + icon('pen')
  $('#title span').textContent = p.title
  for (const [key, v] of [
    ['undo', H.undo.length],
    ['redo', H.redo.length],
    ['export', p.stems.length],
  ])
    document.querySelector('[data-act="' + key + '"]').disabled = !v
  for (const k of ['vase', 'bouquet'])
    $('[data-act="' + k + '"]').classList.toggle(
      'active',
      p.hand === (k === 'bouquet'),
    )
  document.body.dataset.pane = pane
  library()
  inspector()
  render()
}
const modal = $('dialog')
function show(title, body) {
  $('#modal').innerHTML =
    row('<h2>' + title + '</h2>', btn('close', '', 'cross')) + body
  modal.showModal()
}
function download(url, ext) {
  const a = document.createElement('a')
  a.download = p.title.replace(/[^a-z0-9\u3400-\u9fff._-]/gi, '_') + ext
  a.href = url
  a.click()
}

function save() {
  const saved = JSON.stringify(p)
  const url = URL.createObjectURL(
    new Blob([saved], { type: 'application/json' }),
  )
  download(url, '.flower.json')
  setTimeout(() => URL.revokeObjectURL(url), 10000)
  dirty = false
  toast('已生成可编辑的作品文件')
}
function replace(next) {
  if (dirty && !confirm('当前作品有改动，确定放弃并继续？')) return
  p = next
  H = history(p)
  id = p.stems.at(-1)?.id
  mode = 'adjust'
  list = false
  dirty = false
  pane = ''
  refresh()
}
$('#file').onchange = async (e) => {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return
  try {
    if (f.size > 1e6) throw Error()
    replace(check(JSON.parse(await f.text())))
  } catch {
    toast('文件无法读取，请选择 FloraFold 作品')
  }
}
function action(code) {
  const [a, k] = code.split(':'),
    n = Number(k),
    b = current(),
    c = p.camera
  if (a === 'mobile') {
    const dest = ['lib', 'list'].includes(k) ? 'left' : 'right'
    if (
      dest === pane &&
      (dest === 'left' ? (list ? 'list' : 'lib') : mode) === k
    ) {
      pane = ''
      refresh()
      return
    }
    pane = dest
    return action(k)
  }
  if (modes.some(([key]) => key === a)) {
    mode = a
    inspector()
    render()
    $('#right').scrollTop = 0
    return
  }
  switch (a) {
    case 'lib':
    case 'list':
      list = a === 'list'
      if (mobile()) pane = 'left'
      refresh()
      return
    case 'add':
      return add(n)
    case 'pick':
      id = n
      mode = 'adjust'
      if (mobile()) pane = 'right'
      refresh()
      return
    case 'copy':
      return add(b.type, true)
    case 'delete':
      p.stems.splice(p.stems.indexOf(b), 1)
      id = p.stems.at(-1)?.id
      break
    case 'vase':
    case 'bouquet':
      p.hand = a === 'bouquet'
      if (!p.hand && mode === 'wrap') mode = 'adjust'
      break
    case 'default':
      if (mode === 'trim') {
        b.cut = 0
        b.removed = []
      } else
        Object.assign(b, { x: 0, z: 0, depth: 10, tilt: 0, az: 0, spin: 0 })
      break
    case 'leaf':
      b.removed = b.removed.includes(n)
        ? b.removed.filter((i) => i !== n)
        : [...b.removed, n]
      break
    case 'restore':
      b.removed = []
      break
    case 'layer':
    case 'copylayer':
      if (p.layers.length >= 6) return toast('原型最多预览 6 层纸')
      p.layers.push(
        a === 'layer' ? { color: '#fff3d9', mat: 0 } : { ...p.layers[n] },
      )
      break
    case 'remove':
      p.layers.splice(n, 1)
      break
    case 'up':
    case 'down':
      p.layers.splice(n + (a === 'up' ? -1 : 1), 0, ...p.layers.splice(n, 1))
      break
    case 'light':
      c.light = [3200, 5500, 6500][n]
      break
    case 'focus':
      c.focus = c.focus ? 0 : 157 / c.zoom
      break
    case 'aperture':
      c.aperture = [2.8, 5.6, 11][n]
      if (!c.focus) c.focus = 157 / c.zoom
      break
    case 'lens':
      c.lens = [35, 50, 85][n]
      break
    case 'bg':
      c.bg = k
      break
    case 'full':
      if (mobile()) {
        pane = pane ? '' : 'left'
        refresh()
      } else document.body.classList.toggle('focus')
      return
    case 'undo':
    case 'redo': {
      const v = H.step(a === 'redo')
      if (!v) return
      Object.assign(v.camera, { yaw: c.yaw, pitch: c.pitch, zoom: c.zoom })
      p = v
      if (!current()) id = p.stems.at(-1)?.id
      dirty = true
      refresh()
      return
    }
    case 'zoom':
      c.zoom = 1
      render()
      return
    case 'minus':
    case 'plus':
      c.zoom = clamp(c.zoom + (a === 'minus' ? -0.1 : 0.1), 0.55, 2)
      render()
      return
    case 'top':
      c.pitch = 89
      c.yaw = 0
      inspector()
      render()
      return
    case 'reset':
      Object.assign(c, { yaw: 0, pitch: 9, zoom: 1, lens: 50, focus: 0 })
      inspector()
      render()
      return
    case 'save':
      save()
      return
    case 'new':
      show(
        '新建作品',
        '<p>从一只空花瓶开始，或重新打开示例花束。</p><div class="actions">' +
          btn('blank', '空白作品', 'plus') +
          btn('demo', '春日来信', 'flower', 'primary') +
          '</div>',
      )
      return
    case 'demo':
    case 'blank':
      modal.close()
      replace(initial(a === 'blank'))
      return
    case 'open':
      $('#file').click()
      return
    case 'title':
      show(
        '作品名称',
        '<input maxlength="48" id="rename">' +
          btn('rename', '确定', '', 'primary wide'),
      )
      $('#rename').value = p.title
      $('#rename').select()
      return
    case 'rename':
      p.title = $('#rename').value.trim() || '未命名花束'
      modal.close()
      break
    case 'export':
      if (!p.stems.length) return toast('先添加一枝花')
      show(
        '作品预览',
        '<img alt="作品预览"><small>PNG · 1600 × 1600 px</small>' +
          btn('png', '下载图片', 'down', 'primary wide'),
      )
      $('#modal img').src = view.snapshot()
      return
    case 'png':
      download($('#modal img').src, '.png')
      modal.close()
      return
    case 'close':
      modal.close()
      return
    default:
      return
  }
  commit()
}
all('[data-icon]').forEach((x) => {
  x.insertAdjacentHTML('afterbegin', icon(x.dataset.icon))
  if (x.title) x.setAttribute('aria-label', x.title)
})
document.onclick = (e) => {
  const t = e.target.closest('[data-act]')
  if (t) action(t.dataset.act)
}
document.onkeydown = (e) => {
  if (e.key === 'Escape') document.body.classList.remove('focus')
  if (e.target.id === 'rename' && e.key === 'Enter') action('rename')
  if (modal.open || e.target.tagName === 'INPUT') return
  if (e.ctrlKey || e.metaKey) {
    const key = e.key.toLowerCase()
    if (['s', 'z', 'y'].includes(key)) {
      e.preventDefault()
      action(key === 's' ? 'save' : key === 'y' || e.shiftKey ? 'redo' : 'undo')
    }
  } else if (e.key === 'Delete' && current()) action('delete')
}
$('#right').oninput = (e) => {
  const t = e.target,
    k = t.dataset.range,
    v = t.value
  if (k) {
    ;(mode === 'photo' ? p.camera : current())[k] = Number(v)
    t.parentNode.querySelector('output').textContent = v + t.dataset.unit
    t.style.setProperty('--pc', (100 * (v - t.min)) / (t.max - t.min) + '%')
  } else if (t.dataset.key) {
    const [key, i] = t.dataset.key.split(':')
    if (key === 'bg') p.camera.bg = v
    if (key === 'paper') p.layers[i].color = v
    if (key === 'silk') p.silk = v
    if (key === 'mat') p.layers[i].mat = +v
    if (key === 'ribbon') p.ribbon = +v
  }
  render()
}
$('#right').onchange = (e) => {
  if (e.target.type === 'range') {
    H.record(p)
    dirty = true
    all('[data-act=undo]').forEach((t) => (t.disabled = !H.undo.length))
    $('[data-act=redo]').disabled = true
    if (mode === 'trim') inspector()
  } else commit()
}
$('#left').ondragstart = (e) => {
  const card = e.target.closest('.card')
  if (card)
    e.dataTransfer.setData(
      'application/x-florafold',
      card.dataset.act.split(':')[1],
    )
}
canvas.ondragover = (e) => {
  e.preventDefault()
  $('#stage').classList.add('over')
}
canvas.ondragleave = () => $('#stage').classList.remove('over')
canvas.ondrop = (e) => {
  e.preventDefault()
  canvas.ondragleave()
  const v = e.dataTransfer.getData('application/x-florafold')
  if (/^[0-5]$/.test(v))
    add(
      +v,
      false,
      clamp((e.offsetX / canvas.clientWidth - 0.5) * 10, -4, 4),
      clamp((e.offsetY / canvas.clientHeight - 0.5) * 10, -4, 4),
    )
}
const pointers = new Map()
let drag
const span = () => {
  let [a, b] = pointers.values()
  return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size > 1) {
    if (drag?.orig) Object.assign(current(), drag.orig)
    drag = { span: span(), zoom: p.camera.zoom }
    return
  }
  const hit = view.pick(e)
  if (hit && mode !== 'photo') {
    id = hit
    if (mode !== 'trim') mode = 'adjust'
    if (mobile()) pane = 'right'
    refresh()
  }
  drag = {
    x: e.clientX,
    y: e.clientY,
    yaw: p.camera.yaw,
    pitch: p.camera.pitch,
    focus: mode === 'photo' ? view.pick(e, true) : 0,
    orig: hit && mode !== 'photo' ? structuredClone(current()) : null,
  }
}
function wrapAngle(v) {
  return (v + 180) % 360 < 0 ? ((v + 180) % 360) + 180 : ((v + 180) % 360) - 180
}
canvas.onpointermove = (e) => {
  if (!drag || !pointers.has(e.pointerId)) return
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size > 1) {
    p.camera.zoom = clamp((drag.zoom * span()) / drag.span, 0.55, 2)
    render()
    return
  }
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (Math.abs(dx) + Math.abs(dy) < 3) return
  drag.focus = 0
  if (drag.orig) {
    const o = drag.orig
    current().az = wrapAngle(Math.round(o.az + dx * 0.6))
    current().tilt = clamp(Math.round(o.tilt + dy * 0.32), 0, 65)
  } else {
    p.camera.yaw = wrapAngle(drag.yaw - dx * 0.42)
    p.camera.pitch = clamp(drag.pitch + dy * 0.32, -15, 89)
  }
  render()
}
function finish(e) {
  pointers.delete(e.pointerId)
  if (!drag) return
  const orig = drag.orig
  if (drag.focus && e.type === 'pointerup') {
    p.camera.focus = drag.focus
    drag = null
    commit()
    toast('对焦距离 ' + Math.round(p.camera.focus) + ' cm')
    return
  }
  drag = null
  if (orig && e.type === 'pointercancel') Object.assign(current(), orig)
  if (orig && JSON.stringify(orig) !== JSON.stringify(current())) commit()
  else {
    inspector()
    render()
  }
}
canvas.onpointerup = canvas.onpointercancel = finish
canvas.onwheel = (e) => {
  e.preventDefault()
  p.camera.zoom = clamp(p.camera.zoom * Math.exp(-e.deltaY * 0.001), 0.55, 2)
  render()
}
try {
  view = studio(canvas)
  refresh()
} catch (e) {
  console.error(e)
  $('#hint').textContent = '请启用 WebGL 2，或使用开启硬件加速的浏览器。'
}
