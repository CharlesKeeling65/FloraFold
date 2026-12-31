import { getCards, listWorks } from './works.js'
import { loadLayout, rememberLayout } from './layout-store.js'
import { windowStudio } from './windows.js'
import { gallery } from './gallery.js'
import {
  roomPhotos,
  readRoom,
  placeInRoom,
  resolveRoom,
  dailyStudy,
} from './room.js'

const places = ['左侧', '中间', '右侧']
const samples = Object.keys(roomPhotos)
const tag = /^#room(?:-([a-f0-9]{32}))?$/
export const isRoom = () => tag.test(location.hash)
const lamp = [
  [
    'day',
    '晴日',
    'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  ],
  [
    'dusk',
    '黄昏',
    'M2 17h20M5 21h14M6 17a6 6 0 1 1 12 0M12 4v3M3 8l2 2m14 0 2-2',
  ],
  ['night', '入夜', 'M21 14A9.5 9.5 0 0 1 10 3 9.5 9.5 0 1 0 21 14Z'],
]
const sample = (key) => gallery.find((x) => x.key === key)
const photo = (key) =>
  globalThis.FloraFoldWindows?.[roomPhotos[key]] ||
  './gallery/' + roomPhotos[key]
const valid = (src) =>
  /^data:image\/(webp|jpeg|png);base64,[a-z0-9+/]+=*$/i.test(src)

// Measure just the foot of an isolated arrangement in a small, temporary
// alpha thumbnail. Legacy JPEGs and close-ups are better shown as prints.
function alignPicture(image) {
  const node = image.parentElement
  if (!node) return
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 100
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.drawImage(image, 0, 0, 100, 100)
  const pixels = ctx.getImageData(0, 0, 100, 100).data
  // A tightly cropped photo must not spill over a neighbouring display.
  const clipped = (x, y) => pixels[(100 * y + x) * 4 + 3] > 115
  let cropped = false
  for (let i = 0; i < 100; i++)
    if (clipped(i, 0) || clipped(0, i) || clipped(99, i)) {
      cropped = true
      break
    }
  let y = 99
  for (; y >= 0; y--) {
    let hits = 0
    for (let x = 0; x < 100; x++) if (clipped(x, y)) hits++
    if (hits >= 2) {
      if (y === 99 || cropped || y < 50) node.classList.add('framed')
      else node.style.setProperty('--foot', 99 - y + '%')
      return
    }
  }
}

// Off-frame foliage casts a soft shadow onto the plaster. A shared, static
// SVG keeps lighting changes out of WebGL while the studio is closed.
function shade() {
  const sprig =
    '<path d="M0 0Q15 49 10 115" fill="none" stroke="currentColor" stroke-width="2"/>' +
    Array.from({ length: 9 }, (_, i) => {
      const scale = 0.65 + 0.45 * Math.sin(i * 0.48)
      return `<path transform="translate(${Math.min(i * 2, 12)} ${i * 12 + 4}) rotate(${i % 2 ? 18 : -38}) scale(${i % 2 ? scale : -scale} ${scale})" d="M0 0Q4 33 38 36Q31 6 0 0"/>`
    }).join('')
  return `<svg class="bough" viewBox="0 0 800 360" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs><g id="sprig">${sprig}</g></defs>
    <g fill="currentColor"><path d="M860 7Q685 -5 499 132Q649 5 852 -15M829 93Q682 134 624 253Q674 137 823 75"/>
    ${[
      [785, -20, 25, 1.3],
      [675, 25, 56, 0.95],
      [612, 60, 30, 1.1],
      [544, 100, 42, 0.82],
      [768, 95, -4, 1.6],
      [693, 153, 56, 1.2],
      [658, 203, 22, 1.1],
      [788, 196, 12, 1.7],
      [605, -45, 57, 1.3],
    ]
      .map(
        ([x, y, r, s]) =>
          `<use href="#sprig" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`,
      )
      .join('')}
    </g></svg>`
}

export function createRoom({
  main,
  sheet,
  modal,
  toast,
  icon,
  svg,
  img,
  escape,
  cover,
}) {
  const $ = (s) => main.querySelector(s)
  const windows = windowStudio({ main, svg, toast })
  let state,
    cards = [],
    selected = 0,
    pending,
    swapping,
    focusId,
    offset = 0,
    error = ''
  let rollover
  const item = (key) =>
    samples.includes(key) ? sample(key) : cards.find((w) => w.id === key)
  const name = (key) => escape(item(key)?.title || '空位')
  const actions = (id, label, glyph) =>
    `<button id="${id}" class="option">${icon(glyph)}<span>${label}</span></button>`
  function open() {
    pending = tag.exec(location.hash)?.[1]
    if (pending) history.replaceState(null, '', '#room')
    offset = 0
    main.innerHTML = `<section class="room" aria-label="我的花房">
      <div class="room-heading"><h1>我的花房</h1>
      <div class="room-switch" role="group" aria-label="花房光线">${lamp.map(([key, title, path]) => `<button data-room-light="${key}" aria-label="${title}" title="${title}">${svg(path)}<span>${title}</span></button>`).join('')}</div></div>
      <div id="roomStage" data-light="day" role="group" aria-label="窗边三处陈列，点选一束花">
        <div class="sunbeam"></div>${shade()}${windows.stage()}<div class="sill"></div><div class="grain"></div>
        <div id="pieces"></div>
        ${windows.toggle()}
        <button id="roomExpand" aria-label="静静欣赏">${svg('M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5')}</button>
      </div>
      ${windows.controls()}
      <div id="roomSelection" aria-live="polite"></div>
      <a id="roomAlbum" class="album-row" href="#album"></a>
      <p id="roomProblem" role="status"></p>
      <div id="exercise"></div>
    </section>`
    windows.refresh()
    study()
  }
  function study() {
    const now = new Date()
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
    )
    const { key, task, title } = dailyStudy(date)
    const card = sample(key)
    $('#exercise').innerHTML = `<div class="study-heading"><h2>今日练习</h2>
      <button id="another" class="link">${svg('M4 9a8 8 0 0 1 14-3l2 3m0-5v5h-5M20 15a8 8 0 0 1-14 3l-2-3m0 5v-5h5')}换一题</button></div>
      <div class="study-row"><img src="${img(card.slot)}" alt="${card.title}"><div><b>${title}</b><p>${task}</p></div><button id="roomStudy" class="primary" data-start="${key}">去练习 ${svg('M5 12h14m-6-6 6 6-6 6')}</button></div>`
    clearTimeout(rollover)
    rollover = setTimeout(
      () => {
        if (isRoom()) {
          offset = 0
          windows.render()
          study()
        }
      },
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) -
        now +
        500,
    )
  }
  function leave() {
    clearTimeout(rollover)
    document.body.classList.remove('admire')
    state = null
    cards = []
  }
  let loaded
  async function load() {
    const prefs = await loadLayout()
    const rows = await getCards([...prefs.room.slots, pending])
    loaded = prefs
    return rows
  }
  function display(works, warning) {
    cards = works.filter((w) => w.count > 0)
    error = warning
    state = resolveRoom(warning || !loaded ? readRoom() : loaded.room, cards)
    windows.refresh(!warning && loaded ? loaded.windows : undefined)
    if (focusId && state.slots.includes(focusId))
      selected = state.slots.indexOf(focusId)
    else
      selected = Math.max(
        0,
        state.slots.findIndex((x) => !!x && !samples.includes(x)),
      )
    paint()
    if (pending) {
      const id = pending
      pending = null
      if (item(id)) positions(id)
      else toast(warning || '未找到可摆放的作品')
    }
  }
  function lighting() {
    $('#roomStage').dataset.light = state.light
    for (const el of main.querySelectorAll('[data-room-light]'))
      el.setAttribute(
        'aria-pressed',
        String(el.dataset.roomLight === state.light),
      )
  }
  function paint() {
    lighting()
    $('#roomProblem').textContent = error ? '本次仅预览。' + error : ''
    const pieces = $('#pieces')
    $('#roomExpand').hidden = !state.slots.some(Boolean)
    if ($('#roomExpand').hidden) document.body.classList.remove('admire')
    pieces.innerHTML = state.slots
      .map((key, i) => {
        const w = item(key)
        const src = samples.includes(key)
          ? photo(key)
          : valid(w?.cover)
            ? w.cover
            : ''
        const frame = w?.hand || src.startsWith('data:image/jpeg;')
        const foot = [6.9, 5.4, 5.8][samples.indexOf(key)] || 5
        return `<button data-place="${i}" aria-label="${places[i]}，${name(key)}">
        ${
          !key
            ? `<span class="room-plus">${icon('plus')}</span>`
            : `<span class="specimen${frame ? ' framed' : ''}" style="--foot:${foot}%">${src ? `<img src="${src}" alt="" draggable="false" style="--mat:${/^#[0-9a-f]{6}$/i.test(w?.bg) ? w.bg : '#ebe5de'}">` : icon('vase')}</span>`
        }
        <span class="room-dot"></span></button>`
      })
      .join('')
    for (const image of pieces.querySelectorAll(
      '.specimen:not(.framed) img[src^="data:"]',
    )) {
      if (image.complete && image.naturalWidth) alignPicture(image)
      else image.onload = () => alignPicture(image)
    }
    select(selected)
    if (document.body.classList.contains('admire') && !state.slots[selected])
      step(1)
  }
  function select(i) {
    selected = i
    const key = state.slots[i],
      w = item(key),
      demo = samples.includes(key)
    focusId = key
    for (const b of main.querySelectorAll('[data-place]'))
      b.setAttribute('aria-pressed', String(+b.dataset.place === i))
    const title = demo ? w.title.split(' · ')[0] : name(key)
    const info = !w
      ? '从我的作品或示例中选择'
      : demo
        ? '示例 · ' + (w.title.split(' · ')[1] || w.kind)
        : '我的作品 · ' + w.count + ' 枝'
    const mine = w && !demo
    const album = $('#roomAlbum')
    album.href = mine ? '#album-' + key : '#album'
    album.innerHTML =
      svg('M5 5a2 2 0 0 1 2-2h13v15H7a2 2 0 1 0 0 4h13M5 5v15M10 3v15M13 8h4') +
      '<b>成长相册</b><span>' +
      (mine
        ? w.entries
          ? Number(w.entries) + ' 次记录'
          : '补记这束花'
        : '回看我的创作') +
      '</span>' +
      svg('M9 5l7 7-7 7')
    $('#roomSelection').innerHTML =
      `<div class="chosen"><b id="roomName">${title}</b><small>${info}</small></div>
      ${w ? `<button id="roomEdit" data-start="${demo ? key : 'work-' + key}" class="primary">${demo ? '用这束创作' : '继续创作'}</button>` : ''}
      <button id="roomChoose" class="room-secondary">${w ? '换一束' : '摆一束花'}</button>
      ${w ? `<button id="roomMore" aria-label="调整陈列">${svg('M4 12h.5m7.25 0h.5m7.25 0h.5')}</button>` : ''}`
  }
  function commit(next, index, lightOnly = false) {
    // Never replace a stored layout using the empty result of a failed read.
    if (!error) {
      rememberLayout({ room: next }).catch((e) => {
        if (isRoom() && state === next) {
          error = e.message
          $('#roomProblem').textContent = '本次仅预览。' + error
        }
      })
    }
    if (error) $('#roomProblem').textContent = '本次仅预览。' + error
    state = next
    selected = index
    if (sheet.open) sheet.close()
    if (lightOnly) lighting()
    else paint()
    return true
  }
  sheet.addEventListener('close', () => {
    if (state && !sheet.open)
      cards = cards.filter((w) => state.slots.includes(w.id))
  })
  function arrange(key, i) {
    if (key && !item(key)) return
    commit(placeInRoom(state, i, key), i)
  }
  function thumbnail(key) {
    const w = item(key)
    if (!w) return icon('plus')
    return samples.includes(key)
      ? `<img src="${img(w.slot)}" alt="">`
      : cover(w)
  }
  function positions(key) {
    swapping = key
    modal(
      '选择摆放位置',
      `<p>${name(key)} · ${state.slots.includes(key) ? '选择另一处可以互换位置。' : '替换陈列不会删除原作。'}</p>` +
        places
          .map(
            (label, i) =>
              `<button class="option" data-spot="${i}"><span class="mini">${thumbnail(state.slots[i])}</span><span>${label}<small>${name(state.slots[i])}</small></span>${state.slots[i] === key ? '已摆放' : ''}</button>`,
          )
          .join(''),
    )
  }
  async function choose() {
    const previous = state,
      spot = selected
    const limit = 12
    let recent = [],
      unavailable = false
    try {
      recent = await listWorks(limit + 1)
    } catch {
      unavailable = true
    }
    if (!isRoom() || state !== previous || selected !== spot || sheet.open)
      return
    const options = recent
      .slice(0, limit)
      .filter(
        (w) =>
          w.count > 0 &&
          /^[a-f0-9]{32}$/.test(w.id) &&
          typeof w.title === 'string',
      )
    cards = options.concat(
      cards.filter(
        (w) =>
          state.slots.includes(w.id) && !options.some((c) => c.id === w.id),
      ),
    )
    const option = (k) =>
      `<button class="option" data-put="${k}"><span class="mini">${thumbnail(k)}</span><span>${name(k)}${state.slots.includes(k) ? `<small>在${places[state.slots.indexOf(k)]} · 可互换</small>` : ''}</span></button>`
    modal(
      '摆在' + places[selected],
      (unavailable
        ? '<p>暂时读不到作品库，可以先用示例试摆。</p>'
        : options.length
          ? '<h3>最近保存</h3>' + options.map((w) => option(w.id)).join('')
          : '<p>最近没有可摆放的作品。在工作室保存一束花，就能带回这里。</p>') +
        (recent.length > limit
          ? '<a class="link" href="#works">更多作品可在作品库的「···」中摆进花房</a>'
          : '') +
        '<h3>试摆</h3>' +
        samples.map(option).join('') +
        '<button class="primary room-new" data-start="blank">从空瓶开始</button>',
    )
  }
  function expand(value) {
    if (value && !state.slots[selected]) step(1)
    document.body.classList.toggle('admire', value)
    const control = $('#roomExpand')
    control.setAttribute('aria-label', value ? '退出欣赏' : '静静欣赏')
    control.innerHTML = svg(
      value ? 'M6 6l12 12M6 18 18 6' : 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
    )
    control.focus({ preventScroll: true })
  }
  function step(direction) {
    for (let k = 1; k <= 3; k++) {
      const i = (selected + k * direction + 3) % 3
      if (state.slots[i]) return select(i)
    }
  }
  const immersed = () => document.body.classList.contains('admire')
  document.addEventListener('keydown', (e) => {
    if (
      !immersed() &&
      e.key === 'Escape' &&
      !sheet.open &&
      $('#roomChoices') &&
      !$('#roomChoices').hidden
    )
      windows.handle($('#windowDone'))
    if (!immersed()) return
    if (e.key === 'Escape') expand(false)
    if (e.key === 'ArrowRight') step(1)
    if (e.key === 'ArrowLeft') step(-1)
  })
  let start
  main.addEventListener(
    'touchstart',
    (e) => {
      start = immersed() && e.touches.length === 1 ? e.touches[0] : null
    },
    { passive: true },
  )
  main.addEventListener(
    'touchend',
    (e) => {
      if (!start || !immersed()) return
      const dx = e.changedTouches[0].clientX - start.clientX
      const dy = e.changedTouches[0].clientY - start.clientY
      start = null
      // A fast fling can suppress the next synthetic click in mobile Chrome.
      // Only complete a tap on the close control, never a drag across it.
      if (
        e.cancelable &&
        e.target.closest('#roomExpand') &&
        Math.hypot(dx, dy) < 12
      ) {
        e.preventDefault()
        expand(false)
        return
      }
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4)
        step(dx < 0 ? 1 : -1)
    },
    { passive: false },
  )
  function handle(el) {
    const d = el.dataset
    if (!state) return false
    if (el.id === 'roomExpand')
      expand(!document.body.classList.contains('admire'))
    else if (d.roomLight)
      commit({ ...state, light: d.roomLight }, selected, true)
    else if (immersed()) return true
    else if (windows.handle(el)) return true
    else if (d.place) {
      select(+d.place)
      if (!state.slots[selected]) choose()
    } else if (el.id === 'roomChoose') choose()
    else if (el.id === 'roomMore') {
      modal(
        name(focusId),
        actions('roomMove', '调换位置', 'tune') +
          actions('roomRemove', '从花房撤下', 'down') +
          (samples.includes(focusId)
            ? '<p>撤下后，可从「试摆」中重新选择。</p>'
            : '<p>撤下后，作品仍保留在「我的作品」中。</p>'),
      )
    } else if (el.id === 'roomMove') positions(focusId)
    else if (el.id === 'roomRemove') arrange(null, selected)
    else if ('put' in d) arrange(d.put, selected)
    else if ('spot' in d) arrange(swapping, +d.spot)
    else if (el.id === 'another') {
      offset++
      study()
      $('#another').focus({ preventScroll: true })
    } else return false
    return true
  }
  return { display, open, leave, handle, load }
}
