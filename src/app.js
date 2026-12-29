import './theme.js'
import { dampPose, dragThreshold } from './gesture.js'
import covers from './covers.js'
import { meter } from './optics.js'
import {
  examples,
  lenses,
  leafIds,
  maxBranches,
  stops,
  shutters,
  sensitivities,
  tenths,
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
const start = examples.findIndex((d) => location.hash === '#' + d.hash)
let p = initial(location.hash === '#blank', start),
  grip = 'move',
  query = '',
  enhanced = true,
  id,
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
const buttons = {
  up: '向内移动纸层',
  down: '向外移动纸层',
  copylayer: '复制纸层',
  remove: '移除纸层',
}
const btn = (a, label = '', ic = '', cls = '') =>
  `<button class="${cls}" data-act="${a}"${label ? '' : ` aria-label="${buttons[a.split(':')[0]]}"`}>${ic ? icon(ic) : ''}${label}</button>`
const row = (a, b) => `<div class="row">${a}${b}</div>`
const options = (names, v, action) =>
  `<div class="actions">${names.map((n, i) => btn(action + ':' + i, n, '', v === i ? 'choice active' : 'choice')).join('')}</div>`
const thumbnail = (t) =>
  `<img draggable="false" alt="" src="${view.thumbs[t]}">`
const gallery = () =>
  '<div class="gallery">' +
  examples
    .map(
      (d, i) =>
        `<button data-act="sample:${i}" class="sample"><img alt="" src="${covers[d.hash]}"><span>${d.title}<small>${d.hand ? '手捧花' : '瓶插'} · ${d.poses.length} 枝</small></span></button>`,
    )
    .join('') +
  '</div>'
const qualitySwitch = () =>
  options(['基础渲染', '动态光照'], Number(enhanced), 'quality')
const displayLens = (v) => Number(v.toFixed(2)) + ' mm'
function toast(s) {
  clearTimeout(timer)
  $('#notice').textContent = s
  $('#notice').classList.add('show')
  timer = setTimeout(() => $('#notice').classList.remove('show'), 2500)
}
let queued, zoomEnd, latest
function preview(kind) {
  latest = kind
  if (queued) return
  queued = requestAnimationFrame(() => {
    queued = 0
    render(latest)
  })
}
function render(fast = false) {
  if (!fast) {
    cancelAnimationFrame(queued)
    queued = 0
    clearTimeout(zoomEnd)
    zoomEnd = 0
  }

  const shown =
    fast === 'branch' && glide
      ? {
          ...p,
          stems: p.stems.map((b) =>
            b === glide.branch ? { ...b, ...glide.pose } : b,
          ),
        }
      : p
  overlap = view.draw(shown, mode === 'photo' ? null : id, 0, enhanced, fast)
  if ((fast === 'branch' || (!fast && mode === 'adjust')) && current()) {
    for (const key of ['az', 'tilt', 'spin', 'depth']) {
      const input = $('[data-range=' + key + ']')
      if (!input) continue
      const n = tenths(current()[key])
      input.value = n
      input.parentNode.querySelector('output').textContent =
        n + input.dataset.unit
      input.style.setProperty(
        '--pc',
        (100 * (n - input.min)) / (input.max - input.min) + '%',
      )
    }
  }
  const pitch = $('[data-range=pitch]')
  if (pitch) {
    pitch.value = p.camera.pitch
    pitch.parentNode.querySelector('output').textContent =
      p.camera.pitch.toFixed(1) + '°'
    pitch.style.setProperty('--pc', (100 * (p.camera.pitch + 15)) / 104 + '%')
  }
  $('#zoom').textContent = Math.round(p.camera.zoom * 100) + '%'
  if ($('#meter'))
    $('#meter').textContent = '1/' + meter(p.camera).shutter + ' s'
  if ($('#warn')) $('#warn').hidden = !overlap
}
function commit() {
  H.record(p)
  dirty = true
  refresh()
}
function add(t, copy = false, drop) {
  if (!flowers[t]) return
  if (p.stems.length >= maxBranches)
    return toast('已放入 ' + maxBranches + ' 枝，请先移除一枝')
  let next = Math.max(0, ...p.stems.map((b) => b.id)) + 1
  if (next > 1e9) {
    next = 1
    while (p.stems.some((b) => b.id === next)) next++
  }
  const count = p.stems.length
  const angle = tenths(wrapAngle(count * 137.51 + p.camera.yaw))
  const b = copy
    ? structuredClone(current())
    : branch(
        next,
        t,
        count ? 15 + ((count * 7) % 12) : 0,
        count ? angle : 0,
        0,
        count ? tenths(10 + 2.2 * Math.cos((angle * Math.PI) / 180)) : 10,
      )
  if (drop) Object.assign(b, view.placement(b, p, drop))
  if (copy) {
    if (!b.tilt) b.tilt = 14
    b.az = tenths(b.az > 154 ? b.az - 26 : b.az + 26)
    b.id = next
  }
  id = next
  grip = 'move'
  if (mobile()) pane = ''
  p.stems.push(b)
  mode = 'adjust'
  commit()
  toast('已添加 · ' + flowers[b.type][0])
}

function cards() {
  const term = query.trim().toLowerCase()
  $('#cards').innerHTML =
    flowers
      .map(([name, en], i) =>
        [name, en].some((v) => v.toLowerCase().includes(term))
          ? `<button class="card" draggable="true" data-act="add:${i}" title="添加${name}">${thumbnail(i)}<span>${name}</span><i>${icon('plus')}</i></button>`
          : '',
      )
      .join('') || '<small>没有匹配的花材</small>'
}
let shelf
function library() {
  // Selecting or nudging a stem doesn't change any of the base64 thumbnail
  // images. Keep the gallery nodes (and the user's search and scroll position).
  const key = list
    ? JSON.stringify([id, p.stems.map((b) => [b.id, b.type])])
    : 'library'
  if (shelf === key) {
    $('#tabs b').textContent = p.stems.length
    return
  }
  shelf = key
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
      '<a style="display:block;color:var(--accent);padding:9px 0;font-size:13px" href="./index.html#blank">轻量版 · 6 款　打开完整花材库 ↗</a><small>已有作品请先保存，再在完整版打开。</small>' +
      '<label class="search">' +
      icon('search') +
      '<input id="query" type="search" placeholder="搜索花材" aria-label="搜索花材"></label><div id="cards"></div><p class="libraryHint">点击或拖入画布，添加花材</p>'
    $('#query').value = query
    cards()
    $('#query').oninput = (e) => {
      query = e.target.value
      cards()
    }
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
  return `<label class="range">${row(title, `<output>${k === 'pitch' ? v.toFixed(1) : v}${unit}</output>`)}<input aria-label="${title}" type="range" data-range="${k}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${v}" style="--pc:${(100 * (v - min)) / (max - min)}%"></label>`
}
function select(k, names, v) {
  const labels = {
    lens: '镜头',
    aperture: '光圈',
    shutter: '快门',
    iso: 'ISO',
    ribbon: '丝带款式',
    mat: '包装纸材质',
  }
  return `<select aria-label="${labels[k.split(':')[0]] || '选择款式'}" data-key="${k}">${names.map((n, i) => `<option ${i === v ? 'selected' : ''} value="${i}">${n}</option>`).join('')}</select>`
}
const color = (key, val) =>
  `<input aria-label="${key === 'bg' ? '背景颜色' : key === 'silk' ? '丝带颜色' : '第' + (1 + Number(key.split(':')[1])) + '层纸颜色'}" type="color" data-key="${key}" value="${val}">`
const grips = {
  move: ['移动', '左右摆动，上下提插。俯视时沿瓶口向外摆。'],
  anchor: ['落点', '在瓶口或握点内平移整枝，保持倾角和插深。'],
  tilt: ['倾斜', '绕握点摆动，保持插深。俯视更方便调前后。'],
  depth: ['提插', '上下拖动，只改变插入深度。快捷键 Shift。'],
  spin: ['转枝', '左右拖动，让整枝花沿茎轴旋转。快捷键 Alt。'],
}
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
  canvas.classList.toggle('shooting', mode === 'photo')
  if (mode === 'photo') {
    const c = p.camera
    el.innerHTML =
      row('<h2>相机</h2>', btn('reset', '复位', 'reset', 'thin')) +
      qualitySwitch() +
      options(['A　光圈优先', 'M　手动'], Number(c.manual), 'manual') +
      '<div class="exif">' +
      row(
        '镜头',
        select('lens', lenses.map(displayLens), lenses.indexOf(c.lens)),
      ) +
      row(
        '光圈',
        select(
          'aperture',
          stops.map((v) => 'ƒ/' + v),
          stops.indexOf(c.aperture),
        ),
      ) +
      row(
        '快门',
        c.manual
          ? select(
              'shutter',
              shutters.map((v) => '1/' + v + ' s'),
              shutters.indexOf(c.shutter),
            )
          : '<output id="meter"></output>',
      ) +
      row('ISO', select('iso', sensitivities, sensitivities.indexOf(c.iso))) +
      '</div>' +
      (c.manual ? '' : range('ev', '曝光补偿', -1, 1, ' EV', 0.1)) +
      range('pitch', '相机俯角', -15, 89, '°', 0.1) +
      range('lift', '机位升降', -12, 22, ' cm', 0.5) +
      btn(
        'focus',
        c.focus ? '对焦 ' + Math.round(c.focus) + ' cm　关闭景深' : '开启景深',
        'camera',
        'wide outline',
      ) +
      '<small>点击画面中的花瓣或叶片对焦</small>' +
      '<div class="divider"><h3>灯光色温</h3>' +
      options(
        ['3200 K', '5500 K', '6500 K'],
        [3200, 5500, 6500].indexOf(c.light),
        'light',
      ) +
      '<h3>背景</h3><div class="swatches palette">' +
      ['#bdc7c2', '#f3efe9', '#e7d5d1', '#ccd6e1', '#343738']
        .map(
          (v) =>
            `<button title="${v}" data-act="bg:${v}" style="background:${v}" class="chip ${v === c.bg ? 'active' : ''}"></button>`,
        )
        .join('') +
      color('bg', c.bg) +
      '</div></div>' +
      btn('export', '预览与出图', 'camera', 'primary wide')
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
  if (!b && p.stems.length && mode === 'adjust') {
    const counts = new Map()
    for (const b of p.stems) {
      const name = flowers[b.type][0]
      counts.set(name, (counts.get(name) || 0) + 1)
    }
    el.innerHTML =
      '<h2 id="composition"></h2><small class="sub">' +
      (p.hand ? '手捧花' : '瓶插') +
      ' · ' +
      counts.size +
      ' 种花材</small>' +
      qualitySwitch() +
      '<p class="intro">拖动花头摆放整枝，上下提插。轻点选中后，可单独调节落点、倾角和旋转。</p>' +
      '<div class="recipe">' +
      row('<h3>花材搭配</h3>', '<small>' + p.stems.length + ' 枝</small>') +
      [...counts]
        .map(([n, total]) => row(n, '<small>' + total + '</small>'))
        .join('') +
      '</div>' +
      btn('photo', '摄影', 'camera', 'primary wide') +
      btn('blank', '从空白开始', 'plus', 'outline wide')
    $('#composition').textContent = p.title
    return
  }
  if (!b) {
    el.innerHTML =
      '<h2>' +
      (p.stems.length ? '自由插花' : '从第一枝开始') +
      '</h2>' +
      '<p class="intro">' +
      (p.stems.length
        ? '点选花枝，或从「已插花枝」找回被遮挡的花。'
        : '在花材库中点选一枝，或拖到画布上。花茎会自动落入瓶口或握点。') +
      '</p>' +
      '<div class="guide"><h3>摆放花枝</h3><p>左右拖动花头，调整伸展方向。上下拖动，提起或插深。</p><h3>转动视角</h3><p>拖动空白处环视。按住空格拖动，随时绕花束观察。</p><h3>细调</h3><p>选中后可单独倾斜、提插或转枝。按 Esc 取消这次拖动。</p></div>' +
      btn('lib', '打开花材库', '', 'outline wide') +
      btn('new', '选择示例花束', '', 'wide')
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
    const leaves = leafIds(b.type)
    el.innerHTML =
      summary +
      range('cut', '底端剪短', 0, 8, ' cm', 0.5) +
      '<small>剩余枝长约 ' +
      Number((flowers[b.type][2] - b.cut).toFixed(2)) +
      ' cm · 保留插深</small>' +
      (leaves.length
        ? '<h3>叶片管理</h3><small>点击移除叶组，再次点击恢复</small><div class="swatches divider">' +
          leaves
            .map((i, j) =>
              btn(
                'leaf:' + i,
                '叶 ' + (j + 1),
                b.removed.includes(i) ? 'plus' : 'leaf',
                'choice ' + (b.removed.includes(i) ? '' : 'active'),
              ),
            )
            .join('') +
          '</div>' +
          btn('restore', '恢复全部叶片', 'reset', 'wide outline')
        : '<p class="empty">此枝没有可移除的叶片</p>')
    return
  }
  el.innerHTML =
    summary +
    '<div id="grip">' +
    Object.entries(grips)
      .map(([k, [name]]) =>
        btn('grip:' + k, name, '', grip === k ? 'active' : ''),
      )
      .join('') +
    '</div><small id="gripNote">' +
    grips[grip][1] +
    '</small>' +
    range('depth', '插入深度', 4, 16, ' cm', 0.1) +
    range('tilt', '倾斜角度', 0, 65, '°', 0.1) +
    range('az', '朝向', -180, 180, '°', 0.1) +
    range('spin', '整枝旋转', -180, 180, '°', 0.1) +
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
    row(
      '<h2>' + title + '</h2>',
      btn('close', '<span class="visuallyHidden">关闭</span>', 'cross'),
    ) + body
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
  clearTimeout(timer)
  $('#notice').classList.remove('show')
  p = next
  grip = 'move'
  query = ''
  shelf = null
  H = history(p)
  id = undefined
  enhanced = true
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
  if (drag) return
  stopGlide()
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
    document.body.dataset.pane = pane
    inspector()
    render()
    $('#right').scrollTop = 0
    return
  }
  switch (a) {
    case 'grip':
      grip = k
      inspector()
      if ($('#warn')) $('#warn').hidden = !overlap
      return
    case 'sample':
      if (modal.open) modal.close()
      replace(initial(false, n))
      return
    case 'quality':
      enhanced = !!n
      inspector()
      render()
      return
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
      id = undefined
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
    case 'manual':
      c.manual = !!n
      break
    case 'light':
      c.light = [3200, 5500, 6500][n]
      break
    case 'focus':
      c.focus = c.focus ? 0 : 138 / c.zoom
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
      const v = H.step(a === 'redo', c)
      if (!v) return
      p = v
      if (!current()) id = undefined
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
      if (mode === 'photo') Object.assign(c, initial(true).camera)
      else Object.assign(c, { yaw: 0, pitch: 9, lift: 0, zoom: 1 })
      return commit()
    case 'save':
      save()
      return
    case 'new':
      show(
        '新建作品',
        gallery() + btn('blank', '空白作品', 'plus', 'wide outline'),
      )
      return
    case 'blank':
      if (modal.open) modal.close()
      replace(initial(true))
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
      render()
      if (view.lighting === 'failed')
        return toast('光照更新失败，请重新打开作品后再导出')
      if (view.lighting === 'pending') {
        show('作品预览', '<p id="exposing">正在更新花枝和包装的光照…</p>')
        view
          .settle()
          .then(() => {
            if (modal.open && $('#exposing')) {
              modal.close()
              action('export')
            }
          })
          .catch(() => {
            if ($('#exposing'))
              $('#exposing').textContent = '光照未完成，请重试。'
          })
        return
      }
      show(
        '作品预览',
        '<img alt="作品预览"><small>PNG · ' +
          '1600 × 1600' +
          ' px　' +
          (enhanced ? '动态光照' : '基础渲染') +
          '<br>个人非商业免费 · 商用与宣传须先获授权</small>' +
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
let orbit = false
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') orbit = false
})
window.addEventListener('blur', () => {
  orbit = false
  cancelDrag()
})
document.onkeydown = (e) => {
  if (drag) {
    if (e.key === 'Escape') cancelDrag()
    return
  }
  const typing = e.target.matches(
    'input[type=text],input:not([type]),input[type=search],textarea',
  )
  if (
    e.code === 'Space' &&
    !modal.open &&
    !typing &&
    !e.target.matches('select,button:focus-visible')
  ) {
    orbit = true
    e.preventDefault()
    return
  }
  if (e.key === 'Escape' && !modal.open) {
    if (sliding) return cancelSlider()
    stopGlide()
    if (document.body.classList.contains('focus'))
      document.body.classList.remove('focus')
    else {
      id = null
      pane = ''
      refresh()
    }
    return
  }
  if (e.target.id === 'rename' && e.key === 'Enter') action('rename')
  if (modal.open || typing || e.target.tagName === 'SELECT') return
  if (e.ctrlKey || e.metaKey) {
    const key = e.key.toLowerCase()
    if (['s', 'z', 'y'].includes(key)) {
      e.preventDefault()
      action(key === 's' ? 'save' : key === 'y' || e.shiftKey ? 'redo' : 'undo')
    }
  } else if (e.key === 'Delete' && current()) action('delete')
}
let sliding
$('#right').onpointerdown = (e) => {
  if (e.target.type !== 'range') return
  stopGlide()
  sliding = structuredClone(p)
}
function cancelSlider() {
  if (!sliding) return
  p = sliding
  sliding = null
  stopGlide()
  refresh()
}
document.addEventListener('pointerup', () => {
  sliding = null
})
$('#right').onpointercancel = cancelSlider
$('#right').oninput = (e) => {
  const t = e.target,
    k = t.dataset.range,
    v = t.value
  if (k) {
    if (['tilt', 'spin', 'az', 'depth'].includes(k)) aimAt({ [k]: Number(v) })
    else (mode === 'photo' ? p.camera : current())[k] = Number(v)
    t.parentNode.querySelector('output').textContent =
      (k === 'pitch' ? Number(v).toFixed(1) : v) + t.dataset.unit
    t.style.setProperty('--pc', (100 * (v - t.min)) / (t.max - t.min) + '%')
  } else if (t.dataset.key) {
    const [key, i] = t.dataset.key.split(':')
    const values = {
      aperture: stops,
      shutter: shutters,
      iso: sensitivities,
      lens: lenses,
    }
    if (values[key]) p.camera[key] = values[key][+v]
    if (key === 'aperture' && !p.camera.focus)
      p.camera.focus = 138 / p.camera.zoom
    if (key === 'bg') p.camera.bg = v
    if (key === 'paper') p.layers[i].color = v
    if (key === 'silk') p.silk = v
    if (key === 'mat') p.layers[i].mat = +v
    if (key === 'ribbon') p.ribbon = +v
  }
  if (['tilt', 'spin', 'az', 'depth'].includes(k)) return
  else if (k === 'pitch' || k === 'lift') preview('camera')
  else render()
}
$('#right').onchange = (e) => {
  if (e.target.type === 'range') {
    if (glide) releaseGlide()
    else render()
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
  if (/^\d{1,2}$/.test(v)) add(+v, false, e)
}

// The document and undo stack always hold the exact requested pose. Damping
// only affects the displayed copy, so a quick save or a second grip is safe.
let glide, animation
function stopGlide() {
  if (!glide) return
  cancelAnimationFrame(animation)
  animation = 0
  glide = null
  render()
}
function advance() {
  animation = 0
  if (!glide) return
  const g = glide,
    now = performance.now()
  if (g.branch !== current()) return stopGlide()
  if (g.released && now - g.released > 72) return stopGlide()
  g.pose = dampPose(
    g.pose,
    g.branch,
    Math.max(1, now - g.last) * (g.released ? 1.7 : 1),
  )
  g.last = now
  const b = g.branch
  const delta = Math.max(
    Math.abs(g.pose.depth - b.depth) * 3,
    Math.abs(g.pose.tilt - b.tilt),
    Math.hypot(g.pose.x - b.x, g.pose.z - b.z) * 3,
    Math.abs(wrapAngle(g.pose.az - b.az)) * Math.min(1, b.tilt / 25),
    Math.abs(wrapAngle(g.pose.spin - b.spin)) * 0.25,
  )
  if (delta < 0.04) {
    if (g.released) return stopGlide()
    g.pose = {
      tilt: b.tilt,
      az: b.az,
      spin: b.spin,
      depth: b.depth,
      x: b.x,
      z: b.z,
    }
  } else animation = requestAnimationFrame(advance)
  render('branch')
}
function aimAt(target) {
  const b = current()
  if (glide?.released || (glide && glide.branch !== b)) stopGlide()
  if (!glide)
    glide = { branch: b, pose: { ...b }, last: performance.now() - 12 }
  if (!animation) {
    glide.last = performance.now() - 12
    animation = requestAnimationFrame(advance)
  }
  Object.assign(b, target)
}
function releaseGlide() {
  if (!glide || !animation) return stopGlide()
  glide.released = performance.now()
}
const pointers = new Map()
let drag
const span = () => {
  let [a, b] = pointers.values()
  return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
}
function cancelDrag() {
  if (!drag) return
  if (drag.orig) Object.assign(current(), drag.orig)
  else if (drag.span) p.camera.zoom = drag.zoom
  else Object.assign(p.camera, { yaw: drag.yaw, pitch: drag.pitch })
  drag = null
  pointers.clear()
  stopGlide()
  refresh()
}
canvas.onpointerdown = (e) => {
  if (e.button !== 0 && e.button !== 1) return
  if (zoomEnd) render()
  stopGlide()
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size > 1) {
    if (drag?.orig) Object.assign(current(), drag.orig)
    drag = { span: span(), zoom: p.camera.zoom }
    render()
    return
  }
  const around = orbit || e.button === 1
  const hit = !around && view.pick(e, mode === 'photo')
  const adjusting = hit && mode !== 'photo'
  let aim
  if (adjusting) {
    const unchanged = id === hit && mode === 'adjust'
    id = hit
    if (mode !== 'trim') mode = 'adjust'
    const kind = e.shiftKey
      ? 'depth'
      : e.altKey
        ? 'spin'
        : grip === 'move' && p.camera.pitch > 47
          ? 'tilt'
          : grip
    if (mode === 'adjust') aim = view.grip(e, current(), kind)
    if (!unchanged) render()
    if (list) library()
    if (!unchanged) inspector()
    if ($('#warn')) $('#warn').hidden = !overlap
  }
  drag = {
    x: e.clientX,
    y: e.clientY,
    yaw: p.camera.yaw,
    pitch: p.camera.pitch,
    focus: mode === 'photo' ? hit : 0,
    orig: adjusting ? structuredClone(current()) : null,
    aim,
    around,
    threshold: dragThreshold(e.pointerType),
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
    preview('camera')
    return
  }
  if (drag.span) return
  pull(e)
}
function pull(e) {
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (dx === drag.dx && dy === drag.dy) return
  drag.dx = dx
  drag.dy = dy
  if (!drag.moved && Math.hypot(dx, dy) < drag.threshold) return
  drag.moved = true
  drag.focus = 0
  if (drag.orig) {
    if (drag.aim) aimAt(drag.aim(dx, dy))
  } else {
    p.camera.yaw = wrapAngle(drag.yaw - dx * 0.42)
    p.camera.pitch = tenths(clamp(drag.pitch + dy * 0.32, -15, 89))
    preview('camera')
  }
}
function finish(e) {
  if (!pointers.delete(e.pointerId)) return
  if (e.type !== 'pointerup') return cancelDrag()
  if (!drag || (drag.span && pointers.size)) return
  if (!drag.span) pull(e)
  const orig = drag.orig
  if (drag.focus && e.type === 'pointerup') {
    const af = $('#af'),
      rect = canvas.getBoundingClientRect()
    af.style.left = e.clientX - rect.x + 'px'
    af.style.top = e.clientY - rect.y + 'px'
    af.animate(
      [
        { opacity: 1, scale: 1.45 },
        { opacity: 1, scale: 1, offset: 0.22 },
        { opacity: 1, scale: 1, offset: 0.72 },
        { opacity: 0, scale: 1 },
      ],
      850,
    )
    p.camera.focus = drag.focus
    drag = null
    commit()
    toast('对焦距离 ' + Math.round(p.camera.focus) + ' cm')
    return
  }
  if (
    !drag.moved &&
    !orig &&
    !drag.around &&
    !drag.span &&
    mode === 'adjust' &&
    e.type === 'pointerup'
  ) {
    id = null
    pane = ''
    drag = null
    refresh()
    return
  }
  if (mobile() && orig && !drag.moved) pane = 'right'
  drag = null
  if (orig && JSON.stringify(orig) !== JSON.stringify(current())) {
    H.record(p)
    dirty = true
    $('[data-act=undo]').disabled = false
    $('[data-act=redo]').disabled = true
  }
  if (glide) releaseGlide()
  else if (mobile()) refresh()
  else render()
}
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    finish
canvas.onwheel = (e) => {
  if (drag) return
  stopGlide()
  e.preventDefault()
  p.camera.zoom = clamp(p.camera.zoom * Math.exp(-e.deltaY * 0.001), 0.55, 2)
  preview('camera')
  clearTimeout(zoomEnd)
  zoomEnd = setTimeout(() => render(), 130)
}
async function startStudio() {
  document.body.inert = true
  try {
    view = await studio(canvas, (status) => {
      const lamp = $('#lighting')
      if (status === 'ready' && view)
        lamp.dataset.ms = Math.round(view.computeTime)
      lamp.dataset.state = status
      lamp.textContent =
        status === 'ready'
          ? ''
          : status === 'failed'
            ? '使用预览光照'
            : '正在更新光照'
    })
    refresh()
  } catch (e) {
    console.error(e)
    $('#hint').style.display = 'flex'
    $('#hint').textContent = '请启用 WebGL 2，或使用开启硬件加速的浏览器。'
  } finally {
    document.body.inert = false
  }
}
startStudio()
