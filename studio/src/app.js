import { packs } from './plant-list.js'
import { atelierDesign } from './atelier-designs.js'
import { winterDesign } from './winter-designs.js'
import { c1Design } from './c1-designs.js'
import { b2Design } from './b2-designs.js'
import { b1Design } from './b1-designs.js'
import { a2Design } from './a2-designs.js'
import { a1Design } from './a1-designs.js'
import { go, draftPrefix } from './navigation.js'
import { journalFields, bindJournal, readJournal } from './journal.js'
import { saveWork, getWork } from './works.js'
import { studyFor } from './room.js'
import { instrument } from './instrument.js'
import { missing, fetchParts } from './load-parts.js'
import { newKey, recent, checkpoint } from './drafts.js'
import { preset, seasonal } from './collection.js'
import { warmBloom } from './bloom-contact.js'
import { vesselPicker } from './vessel-picker.js'
import { vesselCategory } from './vessels.js'
import { family, variety } from './varieties.js'
import { reposition, groups, changeForm, canBloom } from './custom.js'
import { giftDraft, openGift } from './gift-ui.js'
import assets from './assets.js'
import '../../src/theme.js'
import {
  focusPanel,
  paintFocus,
  toggleMarkers,
  inspectFocus,
} from './focus-panel.js'
import { dampPose, dragThreshold, touchGrip } from './gesture.js'
import { bindCompass, compassPanel } from './compass.js'
import { roles, shelfTypes, starter, starterTypes, nextStem } from './shelf.js'
import { freeExample, april } from './free-example.js'
import {
  layout,
  cut,
  demos,
  lenses,
  formats,
  leafIds,
  stemLength,
} from './arrangements.js'
import { meter } from './optics.js'
import { openProject } from './recipe.js'
import { stops, shutters, sensitivities, tenths } from './state.js'
import {
  flowers,
  initial,
  flowerName,
  history,
  serializeProject,
  clamp,
  materials,
  ribbons,
} from './state.js'
import { editExample } from './edits.js'
import { studio } from './view.js'
import { icon } from '../../src/icons.js'
const portraits = assets['branch-thumbs']
const { covers } = assets
const $ = (s) => document.querySelector(s),
  all = (s) => document.querySelectorAll(s),
  canvas = $('canvas'),
  mobile = () =>
    matchMedia('(max-width:900px), (pointer:coarse) and (max-height:520px)')
      .matches
// Match the three gallery prints without altering the calibrated camera
// model or an author's saved project.
function galleryProject(number = 1) {
  const project = initial(false, number)
  const [lift, zoom, bg] = {
    1: [-6, 0.98, '#a39e95'],
    4: [-1, 0.92, '#a5a2aa'],
    5: [1, 0.95, '#91968d'],
  }[number]
  Object.assign(project.camera, {
    lift,
    zoom,
    bg,
    focusMode: 'group',
    nativeDOF: false,
  })
  return project
}
const guest = globalThis.FloraFoldGuest
const plates = globalThis.FloraFoldPreview
const galleryEntries = [
  ...demos,
  ...seasonal,
  ...(guest
    ? [{ num: 8, title: '花友来稿 · 春日瓶插', stems: guest.doc.stems }]
    : []),
].sort((a, b) => a.num - b.num)
function openDemo(n) {
  if (n === 8 && guest) return openProject(structuredClone(guest.doc))
  return layout(n) ? galleryProject(n) : preset(n)
}
const giftDemo = /^#gift-([145])$/.exec(location.hash)
const start = galleryEntries.find(
  (d) => location.hash === '#' + d.num || Number(giftDemo?.[1]) === d.num,
)
let letter
const trial = editExample(location.hash.slice(1))
const cameraEntry = location.hash === '#camera'
const workMatch = /^#work-([a-f0-9]{32})$/.exec(location.hash)
const draftMatch = /^#draft-([a-z0-9]+-[a-z0-9]+)$/.exec(location.hash)
const startTrio = location.hash === '#starter'
let p =
    trial ||
    atelierDesign(location.hash.slice(1)) ||
    winterDesign(location.hash.slice(1)) ||
    c1Design(location.hash.slice(1)) ||
    b2Design(location.hash.slice(1)) ||
    b1Design(location.hash.slice(1)) ||
    a2Design(location.hash.slice(1)) ||
    a1Design(location.hash.slice(1)) ||
    (location.hash === '#april'
      ? april()
      : location.hash === '#april-original'
        ? april(true)
        : location.hash === '#free'
          ? freeExample()
          : startTrio ||
              workMatch ||
              draftMatch ||
              ['#blank', '#bouquet', '#basket', '#import'].includes(
                location.hash,
              )
            ? initial(true)
            : openDemo(start?.num ?? 1)),
  grip = 'move',
  filter = 0,
  role = 'all',
  query = '',
  enhanced = true,
  id,
  H = history(trial ? initial(false, p.scene) : p),
  mode = cameraEntry ? 'photo' : 'adjust',
  list = false,
  pane = cameraEntry && mobile() ? 'right' : '',
  timer,
  view,
  dirty = false
if (location.hash === '#basket' || location.hash === '#bouquet') {
  p.hand = location.hash === '#bouquet'
  if (!p.hand) p.vessel = 'small'
  H = history(p)
}
if (trial) H.record(p)
if (startTrio) {
  p.stems = starter(p)
  id = p.stems[0].id
  H.record(p)
}
let initialCamera = structuredClone(p.camera)
let draftKey = newKey(),
  draftTimer,
  pendingDraft,
  keepLetter = false,
  warned = false
let archive = []
function flushDraft() {
  clearTimeout(draftTimer)
  if (!pendingDraft) return
  try {
    checkpoint(localStorage, draftKey, pendingDraft, keepLetter ? letter : null)
    pendingDraft = null
    warned = false
  } catch {
    if (!warned) toast('本机草稿未能保存，请下载作品备份')
    warned = true
    return false
  }
  return true
}
function changed() {
  dirty = true
  remember()
}
function remember() {
  // Never snapshot an incomplete drag or a cancelled slider.
  pendingDraft = structuredClone(p)
  clearTimeout(draftTimer)
  draftTimer = setTimeout(flushDraft, 240)
}
window.addEventListener('pagehide', flushDraft)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flushDraft()
})
function showDrafts() {
  const node = $('#recent')
  node.replaceChildren()
  try {
    archive = recent(localStorage)
  } catch {
    node.textContent = '无法使用本机草稿，请下载作品备份'
    return
  }
  if (!archive.length) return
  const heading = document.createElement('small')
  heading.textContent = '本机草稿 · 最近三份，仅保存在此浏览器'
  node.append(heading)
  archive.forEach(({ project, previous, letter, time }, i) => {
    const row = document.createElement('div')
    row.className = 'archive'
    const doc = project || previous
    row.innerHTML =
      btn('resume:' + i, '<span></span><small></small>', '', 'resume') +
      (project && previous ? btn('previous:' + i, '上一版') : '') +
      btn('erase:' + i, '删除', '', 'erase')
    row.querySelector('span').textContent = doc.title
    row.querySelector('small').textContent =
      new Date(time).toLocaleString('zh-CN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) +
      ' · ' +
      doc.stems.length +
      ' 枝' +
      (!project ? ' · 仅上一版可恢复' : letter ? ' · 含花礼' : '')
    node.append(row)
  })
}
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
  `<img ${t >= 85 ? 'loading="lazy" ' : ''}draggable="false" alt="" src="${plates?.thumbs[t] || portraits[t]}">`
const gallery = (compact = false) =>
  '<div class="gallery">' +
  (compact ? demos : galleryEntries)
    .map((d) => {
      const src =
        d.num === 8
          ? guest.cover
          : plates?.covers[d.num] ||
            (covers[d.num] ? 'data:image/jpeg;base64,' + covers[d.num] : null)
      return `<button data-act="sample:${d.num}" class="sample ${d.num === p.scene || d.title === p.title ? 'chosen' : ''}" title="${d.title}" aria-label="${d.title}">${src ? '<img alt="" src="' + src + '">' : thumbnail(d.stems[0].type ?? d.stems[0][0])}<span>${compact ? d.title.split('与')[0] : d.title}<small>${d.num === 8 ? '本机作品' : '花 ' + d.num}　·　${d.stems.length} 枝</small></span></button>`
    })
    .join('') +
  '</div>'
const qualitySwitch = () =>
  options(['基础渲染', '动态光照'], Number(enhanced), 'quality')
const spacingKey = 'flora.studio.spacing'
let spacing = 'warn'
try {
  if (localStorage.getItem(spacingKey) === 'auto') spacing = 'auto'
} catch {
  /* Storage may be unavailable in an offline file. */
}
// Comparison links can choose a mode for this visit without changing the
// user's saved preference or putting new fields in a flower project.
const requestedSpacing = new URLSearchParams(location.search).get('spacing')
if (['warn', 'auto'].includes(requestedSpacing)) spacing = requestedSpacing
// Keep the stronger stop opt-in and session-local, separate from a project.
let guard = new URLSearchParams(location.search).get('guard') === '1'
let elastic = new URLSearchParams(location.search).get('elastic') !== '0'
function spacingPanel() {
  return (
    '<div class="spacing" title="仅调整当前操作的花枝与自选纸口。点加和复制先找空位，拖入微调最多 5 毫米，移动或倾斜时最多 18.5 毫米。"><span>花间距</span>' +
    choices(
      'spacing',
      '花枝相挤时',
      'spacing',
      [
        ['warn', '仅提醒'],
        ['auto', '自动轻微避让'],
      ],
      spacing,
    ) +
    `</div><button id="spacingGuard" data-act="guard" aria-pressed="${guard}" ${spacing === 'auto' ? '' : 'hidden'}><span>挤压限位</span><span class="brakeSwitch" aria-hidden="true"></span></button>
    <button id="elasticToggle" data-act="elastic" title="外层小花受挤时收拢，移开后恢复" aria-pressed="${elastic}" ${spacing === 'auto' ? '' : 'hidden'}><span>绣球回弹</span><span class="brakeSwitch" aria-hidden="true"></span></button>`
  )
}
const note = $('#warn')
let hideNote
function clearContact() {
  clearTimeout(hideNote)
  if (!note.hidden) note.hidden = true
}
function contactNote(message, status) {
  if (note.dataset.status !== status) note.dataset.status = status
  if (note.textContent !== message) note.textContent = message
  $('#notice').classList.remove('show')
  if (note.hidden) note.hidden = false
  clearTimeout(hideNote)
  hideNote = setTimeout(clearContact, status === 'warn' ? 4400 : 2100)
}
function reportContact(result, added = false) {
  const { warning, shift } = result
  if (!warning && !shift && !result.limited) return clearContact()
  const index = warning && p.stems.findIndex((b) => b.id === warning.id)
  const other = warning && '#' + (index + 1) + ' ' + flowerName(p.stems[index])
  const message = result.limited
    ? '挤压限位 · 回拖或换个方向'
    : warning
      ? warning.stem
        ? warning.otherStem
          ? '花朵碰到 ' + other + (warning.leaf ? ' 的枝叶' : ' 的茎')
          : (warning.leaf ? '枝叶' : '花茎') + '碰到 ' + other + ' 的花朵'
        : '与 ' + other + ' 相挤'
      : added
        ? '已为新枝留出空间'
        : '已轻微避让'
  contactNote(message, warning || result.limited ? 'warn' : 'moved')
}
function hasPaper() {
  return p.hand && !p.originalWrap && p.layers.length && p.stems.length
}
function paperNotice(fit, adjusted) {
  const index = p.stems.findIndex((b) => b.id === fit.id)
  const who = index < 0 ? '花枝' : '第 ' + (index + 1) + ' 枝'
  if (fit.blocked) contactNote(who + '仍可能穿纸，试试提起或修剪', 'warn')
  else if (adjusted && fit.drape) contactNote('包装已沿枝叶留出空间', 'moved')
  else if (fit.drape && !p.drape)
    contactNote(who + '靠近纸面，可按花束展开', 'warn')
  else if (adjusted)
    contactNote('纸口已留出空间 · ' + p.spread.toFixed(2) + ' ×', 'moved')
  else if (fit.spread > p.spread)
    contactNote(who + '靠近纸面，可按花束展开', 'warn')
  else return false
  return true
}
// Fit only on deliberate layout edits. A loaded work, an undo or a colour
// change must never re-pack the bouquet. Automatic widening is part of
// the same history entry as the stem or vessel which caused it.
function settlePaper(explicit = false, keepWidth = false) {
  if (!hasPaper()) {
    delete p.drape
    return false
  }
  const fit = view.paperFit(explicit ? { ...p, spread: 1 } : p)
  const auto = explicit || spacing === 'auto'
  const adjust = explicit || (auto && !keepWidth && fit.spread > p.spread)
  if (adjust) p.spread = fit.spread
  if (auto) {
    if (fit.drape) p.drape = true
    else delete p.drape
  }
  return paperNotice(fit, adjust || (auto && fit.drape))
}
function vesselCommit(refine) {
  settlePaper()
  commit(refine)
}
const displayLens = (v) => Number(v.toFixed(2)) + ' mm'
function toast(s, duration = 2500) {
  clearTimeout(timer)
  $('#notice').textContent = s
  $('#notice').classList.add('show')
  timer = setTimeout(() => $('#notice').classList.remove('show'), duration)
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
let springFrame = 0
function render(fast = false) {
  if (view.interrupted) return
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
          spread: glide.spread ?? p.spread,
          stems: p.stems.map((b) =>
            b === glide.branch ? { ...b, ...glide.pose } : b,
          ),
        }
      : p
  cancelAnimationFrame(springFrame)
  view.setElastic(spacing === 'auto' && elastic)
  view.draw(
    shown,
    mode === 'photo' ? null : id,
    0,
    enhanced,
    fast,
    spacing === 'auto',
  )
  // Keep recovery alive even when the pointer or the aiming damper stops.
  if (view.springActive && !animation)
    springFrame = requestAnimationFrame(() => render(glide ? 'branch' : false))
  compass?.paint()
  const lift = !fast && $('#liftStem')
  if (lift && current())
    lift.hidden = view.visibleDepth(p, current(), 5) >= current().depth
  if ((fast === 'branch' || (!fast && mode === 'adjust')) && current()) {
    for (const key of ['az', 'tilt', 'spin', 'depth']) {
      const input = $('[data-range=' + key + ']')
      if (!input) continue
      const n = tenths(current()[key])
      if (
        input.valueAsNumber === n &&
        input.parentNode.querySelector('output').textContent ===
          n + input.dataset.unit
      )
        continue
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
  const pitchText = p.camera.pitch.toFixed(1) + '°'
  if (
    pitch &&
    (pitch.valueAsNumber !== p.camera.pitch ||
      pitch.parentNode.querySelector('output').textContent !== pitchText)
  ) {
    pitch.value = p.camera.pitch
    pitch.parentNode.querySelector('output').textContent = pitchText
    pitch.style.setProperty('--pc', (100 * (p.camera.pitch + 15)) / 104 + '%')
  }
  const zoom = Math.round(p.camera.zoom * 100) + '%'
  if ($('#zoom').textContent !== zoom) $('#zoom').textContent = zoom
  const meterLabel = $('#meter')
  if (meterLabel) {
    const text =
      '1/' + meter(view.focus.info?.camera || p.camera).shutter + ' s'
    if (meterLabel.textContent !== text) meterLabel.textContent = text
  }
}
function commit(refine = false) {
  H.record(p, refine)
  changed()
  refresh()
}
// Load before mutating the active document or its undo stack. Keep the
// previous view intact on failure. A retry uses the same pose and intent.
let loading = false
function deferParts(next, run) {
  const names = missing(next)
  if (!names.length) return false
  const stage = $('#stage')
  const locks = [...all('header,main,footer,dialog')].filter((el) => !el.inert)
  const lock = (enabled) => {
    loading = enabled
    stage.setAttribute('aria-busy', String(enabled))
    for (const el of locks) el.inert = enabled
  }
  const go = () => {
    lock(true)
    const wait = setTimeout(() => toast('正在载入所选花材…'), 180)
    fetchParts(names).then(
      () => {
        clearTimeout(wait)
        lock(false)
        run()
      },
      () => {
        clearTimeout(wait)
        lock(false)
        if (confirm('花材未能载入，当前作品已保留。要重试吗？')) go()
      },
    )
  }
  go()
  return true
}
function add(t, copy = false, drop) {
  if (!flowers[t]) return
  if (p.stems.length >= 32) return toast('已放入 32 枝，请先移除一枝')
  if (deferParts({ stems: [{ type: t }] }, () => add(t, copy, drop))) return
  const ids = new Set(p.stems.map((b) => b.id))
  let next = Math.max(0, ...ids) + 1
  if (next > 1e9) {
    next = 1
    while (ids.has(next)) next++
  }
  const b = copy ? structuredClone(current()) : nextStem(p, next, t)
  if (!copy && p.scene && cut(t)) b.seat = 0
  if (drop) Object.assign(b, view.placement(b, p, drop))
  if (copy) {
    if (!b.tilt) b.tilt = 14
    b.az = tenths(b.az > 154 ? b.az - 26 : b.az + 26)
    b.id = next
  }
  const kind = drop ? 'drop' : copy ? 'copy' : 'add'
  const result = view.beginPlacement(p, b, kind).solve(b, spacing === 'auto')
  Object.assign(b, result.branch)
  id = next
  grip = 'move'
  if (mobile()) pane = ''
  p.stems.push(b)
  mode = 'adjust'
  const fitted = settlePaper()
  commit()
  if (fitted) return
  if (result.warning || result.shift) reportContact(result, !drop)
  else toast('已添加 · ' + flowerName(b))
}

const sources = [
  [0, '全库'],
  ...demos.map((d) => [d.num, '花 ' + d.num]),
  [9, '基础'],
  [2, '花 2'],
  [3, '花 3'],
  [6, '花 6'],
  [7, '花 7'],
  [10, '枝叶与配花 · A1'],
  [11, '观叶植物 · A2'],
  [12, '主花与配花 · B1'],
  [13, '主花与配花 · B2'],
  [14, '结构花材 · C1'],
  ...packs.map(([, source, title]) => [source, title]),
]
function choices(key, label, action, items, value) {
  return (
    `<div id="${key}" role="group" aria-label="${label}">` +
    items
      .map(
        ([k, text]) =>
          `<button data-act="${action}:${k}" aria-pressed="${k === value}">${text}</button>`,
      )
      .join('') +
    '</div>'
  )
}
function formLabel(i) {
  if (i === 5) return '圆叶'
  const v = variety(i),
    s = cut(i)
  return v ? v.form : s ? s.key + ' · 花 ' + s.doc.num : '基础 ' + i
}
function formChoices(types, selected) {
  return (
    '<div class="forms">' +
    types
      .map((i) =>
        btn(
          (selected === undefined ? 'chooseAdd:' : 'change:') + i,
          thumbnail(i) +
            '<span>' +
            flowers[i][0].replace('（拟剑兰）', '') +
            '<small>' +
            formLabel(i) +
            '</small></span>',
          '',
          selected === i ? 'currentForm' : '',
        ),
      )
      .join('') +
    '</div>'
  )
}
function related(b) {
  return groups(shelfTypes(0, 0, 'all', '')).get(
    family(flowers[b.type][0], b.type),
  )
}
function cards() {
  const box = $('#cards')
  // When a filter changes far down a long list, bring its first match
  // just below the sticky controls without shifting a visible header.
  const left = $('#left')
  if (left.scrollTop) {
    const start = box.offsetTop - $('.shelfFilters').offsetHeight
    left.scrollTop = Math.min(left.scrollTop, start)
  }
  const types = shelfTypes(p.scene, filter, role, query)
  const families = groups(types)
  $('#shelfCount').textContent = families.size + ' 组 · ' + types.length + ' 款'
  box.innerHTML = types.length
    ? [...families]
        .map(([key, forms]) => {
          const i = forms[0],
            name =
              forms.length > 1 ? key : flowers[i][0].replace('（拟剑兰）', '')
          const label =
            forms.length > 1 ? forms.length + ' 种形态 ›' : formLabel(i)
          return `<div class="species"><button class="card" draggable="true" data-act="${forms.length > 1 ? 'forms' : 'add'}:${i}" title="${forms.length > 1 ? '选择花型' : '添加'}${name}">${thumbnail(i)}<span>${name}<small>${label}</small></span></button><button class="quick" data-act="add:${i}" aria-label="添加${flowers[i][0]}">${icon('plus')}</button></div>`
        })
        .join('')
    : '<div class="shelfEmpty">没有匹配的花材' +
      btn('clearShelf', '清除筛选') +
      '</div>'
}

// Keep the header height fixed after the first insertion. Another tap in
// the same place should insert the same card, even on a narrow screen.
function quickAdd() {
  const button = $('#library .starter')
  if (!button) return
  const last = p.stems.at(-1)
  const action = last ? 'repeat:' + last.type : 'starter'
  if (button.dataset.act !== action) {
    const label = last ? '再添一枝' : '三枝起手'
    const note = last
      ? flowers[last.type][0].replace('（拟剑兰）', '')
      : '主花 · 配花 · 叶材'
    const thumbs = last ? [last.type] : starterTypes
    button.dataset.act = action
    button.title = last
      ? '添加同款花材，自动错落摆放'
      : '玫瑰、飞燕草与尤加利，可一起撤销'
    button.innerHTML =
      `<span>${label}<small>${note}</small></span>` +
      '<i>' +
      thumbs.map(thumbnail).join('') +
      '</i>' +
      icon('plus')
  }
  button.disabled = p.stems.length >= 32
}
let shelf
function library() {
  // Selecting or nudging a stem doesn't change any of the thumbnail
  // images. Keep the gallery nodes (and the user's search and scroll position).
  const key = list
    ? JSON.stringify([id, p.stems.map((b) => [b.id, b.type])])
    : 'scene' + p.scene
  if (shelf === key) {
    $('#tabs b').textContent = p.stems.length
    quickAdd()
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
      (p.scene
        ? '<div class="shelfTitle"><h3>示例花束</h3>' +
          btn('new', '全部 ' + galleryEntries.length + ' 束', '') +
          btn('freeStart', '空瓶', 'plus') +
          '</div>' +
          gallery(true) +
          '<small class="shelfSource">可混搭全库 · 点选花型，按 ＋ 快速添加</small>'
        : '<button class="starter"></button>') +
      '<div class="shelfFilters">' +
      choices('roles', '构图角色', 'role', roles, role) +
      '<div class="catalogBar"><small id="shelfCount"></small><select aria-label="花材来源" id="sourceFilter">' +
      [...sources]
        .sort((a, b) => a[0] - b[0])
        .map(
          ([v, label]) =>
            '<option value="' +
            v +
            '" ' +
            (filter === v ? 'selected' : '') +
            '>' +
            label +
            '</option>',
        )
        .join('') +
      '</select></div>' +
      '<label class="search">' +
      icon('search') +
      '<input id="query" type="search" placeholder="花名或编号" aria-label="搜索花材"></label></div>' +
      '<div id="cards"></div><p class="libraryHint">点击或拖入画布，添加花材</p>'
    quickAdd()
    $('#sourceFilter').onchange = (e) => {
      filter = Number(e.target.value)
      cards()
    }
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
              branchLabel(b) +
              '<small>#' +
              (i + 1) +
              '</small>',
            '',
            b.id === id ? 'stem active' : 'stem',
          ),
        )
        .join('') || '<p class="empty">还没有花枝</p>'
}
function branchLabel(b) {
  const dot = b.petals
    ? '<i class="petalTint" style="background:' + b.petals.color + '"></i>'
    : ''
  return dot + flowerName(b)
}
function range(k, title, min, max, unit, step = 1) {
  const v =
    k === 'spread'
      ? p.spread
      : ((mode === 'photo' ? p.camera : current())[k] ?? 1)
  return `<label class="range">${row(title, `<output>${k === 'pitch' || k === 'lift' ? v.toFixed(1) : mode === 'photo' || k === 'spread' || k === 'bloom' ? v : tenths(v)}${unit}</output>`)}<input aria-label="${title}" type="range" data-range="${k}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${v}" style="--pc:${(100 * (v - min)) / (max - min)}%"></label>`
}
function select(k, names, v) {
  return `<select aria-label="选择款式" data-key="${k}">${names.map((n, i) => `<option ${i === v ? 'selected' : ''} value="${i}">${n}</option>`).join('')}</select>`
}
const color = (key, val) =>
  `<input aria-label="调整颜色" type="color" data-key="${key}" value="${val}">`
const grips = {
  move: ['移动', '左右摆动，上下提插。俯视时沿瓶口向外摆。'],
  anchor: ['落点', '在瓶口或握点内平移整枝，保持倾角和插深。'],
  tilt: ['倾斜', '绕握点摆动，保持插深。俯视更方便调前后。'],
  depth: [
    '提插',
    '上下拖动，只改变插入深度。<span class="shortcut">快捷键 Shift。</span>',
  ],
  spin: [
    '转枝',
    '左右拖动，让整枝花沿茎轴旋转。<span class="shortcut">快捷键 Alt。</span>',
  ],
}
let compass
function inspector() {
  const expanded = $('#compass')?.open
  compass = null
  const b = current()
  warmBloom(p, mode === 'adjust' ? b : null, view?.peekStem)
  const el = $('#inspector')
  $('#modes').innerHTML = modes
    .map(([key, ic, name]) => btn(key, name, ic, mode === key ? 'active' : ''))
    .join('')
  const shown = pane === 'left' ? (list ? 'list' : 'lib') : pane ? mode : ''
  // Closing the settings drawer leaves a larger viewfinder for tap-to-focus.
  const active = mode === 'photo' ? 'photo' : shown
  $('#mobile').innerHTML = [
    ['lib', 'flower', '花材'],
    ['list', 'list', '已插'],
    ...modes,
  ]
    .map(([key, ic, name]) =>
      btn('mobile:' + key, name, ic, active === key ? 'active' : ''),
    )
    .join('')
  for (const button of $('#mobile').children)
    button.setAttribute(
      'aria-expanded',
      button.dataset.act === 'mobile:' + shown,
    )
  $('[data-act="mobile:photo"]').setAttribute('aria-pressed', mode === 'photo')
  canvas.classList.toggle('shooting', mode === 'photo')
  canvas.setAttribute(
    'aria-label',
    mode === 'photo'
      ? '摄影取景框，点花瓣或叶片对焦，拖动环视'
      : '三维插花画布，拖动空白环视，点击花枝选中',
  )
  if (mode === 'photo') {
    const c = p.camera
    el.innerHTML =
      row(
        '<h2>相机</h2>',
        btn('resetCamera', '重置摄影参数', 'reset', 'thin'),
      ) +
      focusPanel(c) +
      qualitySwitch() +
      options(['A　光圈优先', 'M　手动'], Number(c.manual), 'manual') +
      '<div class="exif">' +
      row(
        '镜头',
        select('lens', lenses(p).map(displayLens), lenses(p).indexOf(c.lens)),
      ) +
      row(
        c.focusMode === 'group' ? '起始光圈' : '光圈',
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
      (p.scene
        ? '<h3>景深标尺</h3>' +
          options(['原工程', '实物尺寸'], c.nativeDOF ? 0 : 1, 'dofScale')
        : '') +
      range('pitch', '相机俯角', -15, 89, '°', 0.1) +
      range('lift', '机位升降', -12, 22, ' cm', 0.5) +
      '<div class="divider"><h3>灯光色温</h3>' +
      options(
        ['3200 K', '5500 K', '6500 K'],
        [3200, 5500, 6500].indexOf(c.light),
        'light',
      ) +
      '<h3>背景</h3><div class="swatches palette">' +
      [
        layout(p.scene)?.camera.bg || initial(true).camera.bg,
        '#f3efe9',
        '#e7d5d1',
        '#ccd6e1',
        '#343738',
      ]
        .map(
          (v) =>
            `<button title="${v}" data-act="bg:${v}" style="background:${v}" class="chip ${v === c.bg ? 'active' : ''}"></button>`,
        )
        .join('') +
      color('bg', c.bg) +
      '</div></div>' +
      btn('export', '预览与出图', 'camera', 'primary wide') +
      btn('gift', '制作花礼', 'flower', 'outline wide')
    return
  }
  if (mode === 'wrap' && p.hand && p.scene && p.originalWrap) {
    el.innerHTML =
      row('<h2>原作包装</h2>', btn('containers', '更换花器', '', 'outline')) +
      '<p class="intro">保留这束花原有的折纸和缎带。切换到自选包装后，可以重新搭配纸张与丝带。</p>' +
      btn('custom', '自选包装', 'wrap', 'wide outline')
    return
  }
  if (mode === 'wrap') {
    el.innerHTML =
      row('<h2>花器与包装</h2>', btn('containers', '更换花器', '', 'outline')) +
      (!p.hand && ['small', 'large'].includes(p.vessel)
        ? row('花篮丝带', color('silk', p.silk))
        : '') +
      (!p.hand
        ? '<p class="empty">包装仅在手捧花中显示</p>' +
          btn('toBouquet', '切到手捧花', 'wrap', 'primary wide')
        : (p.scene
            ? btn('original', '恢复原作包装', 'reset', 'wide outline')
            : '') +
          options(
            [p.scene ? '原作折纸' : '立体折纸', '自由卷纸'],
            p.wrapShape === 'fold' ? 0 : 1,
            'shape',
          ) +
          range('spread', '纸口宽度', 0.74, 1.72, ' ×', 0.01) +
          row(
            '<small>收拢　／　舒展</small>',
            btn('fitPaper', '按花束展开', '', 'outline'),
          ) +
          '<h3>包装纸 · 从内到外</h3>' +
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
  if (!b && p.scene && p.stems.length && mode === 'adjust') {
    const doc = layout(p.scene)
    const counts = new Map()
    for (const b of p.stems) {
      const name = flowerName(b).replace('（拟剑兰）', '')
      counts.set(name, (counts.get(name) || 0) + 1)
    }
    el.innerHTML =
      `<h2 id="composition"></h2><small class="sub">花 ${doc.num}　·　${doc.subtitle}</small>` +
      qualitySwitch() +
      spacingPanel() +
      '<p class="intro">点选花枝进行调整，拖动空白处环视。切换前后效果时保留当前机位。</p>' +
      '<div class="recipe">' +
      row('<h3>花材搭配</h3>', '<small>' + p.stems.length + ' 枝</small>') +
      [...counts]
        .map(([n, total]) => row(n, '<small>' + total + '</small>'))
        .join('') +
      '</div>' +
      btn('photo', '摄影', 'camera', 'primary wide') +
      btn('freeStart', '从空白开始', 'plus', 'outline wide')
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
        : '从「花材」选择一种花。花茎会自动落入瓶口或握点。') +
      '</p>' +
      (mode === 'adjust' ? spacingPanel() : '') +
      '<div class="guide"><h3>摆放花枝</h3><p>左右拖动花头，调整伸展方向。上下拖动，提起或插深。</p><h3>转动视角</h3><p>拖动空白处环视。<span class="shortcut">按住空格拖动，随时绕花束观察。</span></p><h3>细调</h3><p>选中后可单独倾斜、提插或转枝。<span class="shortcut">按 Esc 取消这次拖动。</span></p></div>' +
      btn('lib', '打开花材库', '', 'outline wide')
    return
  }
  const title = mode === 'trim' ? '修剪花枝' : '花枝调整'
  const variants = related(b)
  const summary =
    row('<h2>' + title + '</h2>', btn('default', '重置', 'reset', 'thin')) +
    '<div class="summary">' +
    thumbnail(b.type) +
    '<div><h3>' +
    branchLabel(b) +
    '</h3><small>' +
    flowers[b.type][1] +
    '</small></div><small class="count">#' +
    (p.stems.indexOf(b) + 1) +
    '</small></div>'
  const lift =
    '<div id="liftStem" hidden>' +
    btn(
      'liftStem',
      p.hand
        ? '提到握点上方'
        : vesselCategory(p) === 'vase'
          ? '提回瓶口'
          : '提回篮口',
      '',
      'wide outline',
    ) +
    '</div>'
  if (mode === 'trim') {
    const leaves = leafIds(b.type, 0)
    el.innerHTML =
      summary +
      range('cut', '底端剪短', 0, 8, ' cm', 0.5) +
      '<small>剩余枝长约 ' +
      Number(
        (
          ((!p.scene || b.seat !== undefined) && cut(b.type)
            ? stemLength(b.type)
            : flowers[b.type][2]) - b.cut
        ).toFixed(2),
      ) +
      ' cm · 过深时会略微提起花枝</small>' +
      lift +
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
        : '<p class="empty">此枝没有可移除的叶片</p>' +
          (b.removed.length
            ? btn('restore', '恢复全部叶片', 'reset', 'wide outline')
            : ''))
    return
  }
  el.innerHTML =
    summary +
    (variants.length > 1
      ? btn(
          'variant',
          '更换花型　·　' + variants.length + ' 款',
          'flower',
          'wide outline',
        )
      : '') +
    (canBloom(b.type)
      ? range('bloom', '开放度', 0, 1.3, '', 0.01) +
        '<small>收拢　　　　原状 1.0　　　　舒展</small>'
      : '') +
    '<div class="actions">' +
    btn('forward', '移到前侧') +
    btn('backward', '退到后侧') +
    btn('inspect', '查重叠') +
    '</div>' +
    spacingPanel() +
    '<div id="grip">' +
    Object.entries(grips)
      .filter(([k]) => k !== 'anchor' || !p.scene || b.seat === 0)
      .map(([k, [name]]) =>
        btn('grip:' + k, name, '', grip === k ? 'active' : ''),
      )
      .join('') +
    '</div><small id="gripNote">' +
    grips[grip][1] +
    '</small>' +
    compassPanel(expanded, p.scene && cut(b.type) && b.seat === undefined) +
    range('depth', '插入深度', 1, 24, ' cm', 0.1) +
    lift +
    range(
      'tilt',
      p.scene && cut(b.type) && b.seat === undefined
        ? '相对原枝倾角'
        : '倾斜角度',
      0,
      65,
      '°',
      0.1,
    ) +
    range('az', '朝向', -180, 180, '°', 0.1) +
    range('spin', '整枝旋转', -180, 180, '°', 0.1) +
    '<div class="divider">' +
    row('<h3>枝叶修剪</h3>', btn('trim', '修剪', 'cut', 'outline')) +
    '<small>剪短花茎或移除叶片</small></div><div class="actions">' +
    btn('copy', '复制', 'copy') +
    btn('delete', '移除', 'trash', 'danger') +
    '</div>'
  compass = bindCompass($('#compass'), p, b, {
    begin() {
      if (drag || sliding) return false
      stopGlide()
      view.beginDrag(id)
      return true
    },
    move: aimAt,
    end(changed) {
      if (!changed) {
        clearContact()
        return stopGlide()
      }
      settlePaper()
      releaseGlide()
      recordAdjustment()
    },
  })
}
function refresh() {
  $('#title').innerHTML = '<span></span>' + icon('pen')
  $('#title span').textContent = p.title
  $('#title').setAttribute('aria-label', '修改作品名称，' + p.title)
  for (const [key, v] of [
    ['undo', H.undo.length],
    ['redo', H.redo.length],
    ['export', p.stems.length],
  ])
    document.querySelector('[data-act="' + key + '"]').disabled = !v
  vessels.sync(p)
  document.body.dataset.pane = pane
  library()
  inspector()
  render()
}
const modal = $('dialog')
modal.addEventListener('close', () => {
  // A queued close may run after the next dialog has already opened.
  if (!modal.open && !modal.classList.contains('gift'))
    $('#modal').replaceChildren()
})
function show(title, body) {
  $('#modal').innerHTML =
    row('<h2>' + title + '</h2>', btn('close', '', 'cross')) + body
  modal.showModal()
}
function exportFromDevice(body, ext) {
  globalThis
    .FloraFoldExport(body, ext.slice(1), p.title)
    .catch(() => toast('未能导出，请检查存储空间后再试。'))
}
function download(url, ext) {
  if (globalThis.FloraFoldExport) return exportFromDevice(url, ext)
  const a = document.createElement('a')
  a.download = p.title.replace(/[^a-z0-9\u3400-\u9fff._-]/gi, '_') + ext
  a.href = url
  a.click()
}

function downloadFile(file, extension) {
  if (globalThis.FloraFoldExport) return exportFromDevice(file, extension)
  const url = URL.createObjectURL(file)
  download(url, extension)
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
function save() {
  let text
  try {
    text = serializeProject(p)
  } catch {
    toast('作品未通过回读检查，请撤销上次调整后再保存')
    return
  }
  downloadFile(new Blob([text], { type: 'application/json' }), '.flower.json')
  flushDraft()
  dirty = !!pendingDraft
  toast(
    dirty ? '请确认下载完成，本机草稿保存失败' : '已请求下载，请确认文件已保存',
  )
}

let savedWork,
  writing = false,
  pendingExit
function enterLibrary(where) {
  if (!dirty) {
    modal.close()
    return go(where, false)
  }
  show(
    '离开工作室？',
    '<p>这次修改还没存入「我的作品」。</p>' +
      btn('store:' + where, '保存后离开', 'save', 'primary wide') +
      btn('discard:' + where, '直接离开', '', 'wide outline') +
      btn('close', '继续创作', '', 'wide'),
  )
}
async function coverImage() {
  // Do not store a camera overlay, a transient spring pose or a high-DPR capture.
  if (!p.stems.length) return ''
  await view.settle()
  const url = view.snapshot(512, true)
  if (!/^data:image\/(webp|png);base64,/.test(url)) return ''
  if (url.length < 500000) return url
  // Very detailed PNG fallbacks can exceed the work card's character limit.
  // Resample the existing transparent image, never render the scene twice.
  const source = new Image()
  source.src = url
  await source.decode()
  const small = document.createElement('canvas')
  small.width = source.naturalWidth / 2
  small.height = source.naturalHeight / 2
  small.getContext('2d').drawImage(source, 0, 0, small.width, small.height)
  const scaled = small.toDataURL('image/png')
  return scaled.startsWith('data:image/png;') && scaled.length < 500000
    ? scaled
    : ''
}
let coverTask
function storeDialog(where) {
  pendingExit = where
  show(
    savedWork ? '保存修改' : '存到我的作品',
    '<div id="storePreview"><span>正在准备封面…</span></div>' +
      '<label for="storeName">作品名称</label><input id="storeName" maxlength="48" enterkeyhint="done">' +
      (p.stems.length
        ? '<details id="storeMemory"><summary>日期与心情 · 选填</summary>' +
          journalFields(!savedWork) +
          '</details>'
        : '') +
      '<small class="save-privacy">仅保存在此浏览器。寄语和邮票不会写入作品。</small><p id="storeMessage" role="status"></p>' +
      btn(
        'write',
        savedWork ? '更新作品' : '保存作品',
        'save',
        'primary wide',
      ) +
      (savedWork ? btn('write:copy', '另存副本', 'copy', 'wide outline') : '') +
      btn('save', '下载作品备份', 'down', 'wide'),
  )
  $('#storeName').value = p.title
  if (p.stems.length) bindJournal(modal)
  const dest = $('#storePreview')
  coverTask = coverImage()
    .catch(() => '')
    .then((url) => {
      if (url) {
        const photo = new Image()
        photo.src = url
        photo.alt = '作品封面'
        dest.style.backgroundColor = p.camera.bg
        dest.replaceChildren(photo)
      } else
        dest.textContent = p.stems.length
          ? '暂时无法生成封面，仍可保存'
          : '空白作品'
      return url
    })
}
modal.addEventListener('cancel', (e) => {
  if (writing) e.preventDefault()
})
async function storeCurrent(copy) {
  if (writing) return
  const name = $('#storeName'),
    message = $('#storeMessage')
  let title = name.value.trim() || '未命名花束'
  if (copy && title === savedWork?.title)
    title = title.slice(0, 45).replace(/[\uD800-\uDBFF]$/, '') + ' 副本'
  writing = true
  name.disabled = true
  const controls = all('#modal button, #modal .memory')
  controls.forEach((t) => (t.disabled = true))
  message.textContent = '正在保存…'
  try {
    flushDraft()
    const journal = readJournal(modal, true)
    const project = serializeProject({ ...p, title })
    const cover = await coverTask
    const result = await saveWork({
      ...(copy ? {} : savedWork),
      journal,
      project,
      cover,
    })
    savedWork = { id: result.id, revision: result.revision }
    if (p.title !== title) {
      p.title = title
      H.record(p)
      refresh()
    }
    dirty = false
    // Refreshes must reload the named work, including after saving a copy.
    try {
      window.history.replaceState(null, '', '#work-' + result.id)
    } catch {}
    if (pendingExit) {
      modal.close()
      return go(pendingExit, false)
    }
    show(
      '已保存到我的作品',
      '<div id="storePreview"></div>' +
        (p.stems.length
          ? btn('exhibit', '摆进花房', 'flower', 'primary wide')
          : '') +
        (result.entries ? btn('album', '查看成长相册', 'folder', 'wide') : '') +
        btn('close', '继续创作', '', 'wide') +
        btn('works', '查看我的作品', 'folder', 'wide'),
    )
    if (cover) {
      const photo = new Image()
      photo.src = cover
      photo.alt = '已保存的作品'
      $('#storePreview').style.backgroundColor = p.camera.bg
      $('#storePreview').append(photo)
    } else $('#storePreview').textContent = title
  } catch (e) {
    message.textContent =
      typeof e.code === 'string'
        ? e.message
        : '保存失败，原作未被替换。请先下载作品备份。'
    name.disabled = false
    controls.forEach((t) => (t.disabled = false))
  } finally {
    writing = false
  }
}
async function restoreEntry() {
  if (/^#(work|draft)-/.test(location.hash) && !(workMatch || draftMatch))
    throw Error('作品编号无效')
  if (workMatch) {
    const item = await getWork(workMatch[1])
    p = openProject(JSON.parse(item.project))
    savedWork = { id: item.id, revision: item.revision }
  } else if (draftMatch) {
    const item = recent(localStorage).find(
      (row) => row.key === draftPrefix + draftMatch[1],
    )
    if (!item) throw Error('草稿已失效')
    p = item.project || item.previous
    if (item.project) {
      draftKey = item.key
      letter = item.letter
      keepLetter = !!letter
    }
    dirty = true
  } else return
  initialCamera = structuredClone(p.camera)
  H = history(p)
}

function replace(next, quality = true) {
  if (dirty && !confirm('当前作品有改动，确定放弃并继续？')) return
  clearSlider()
  clearContact()
  clearTimeout(timer)
  $('#notice').classList.remove('show')
  flushDraft()
  pendingDraft = null
  draftKey = newKey()
  keepLetter = false
  view.leaveProject()
  initialCamera = structuredClone(next.camera)
  p = next
  if (savedWork || draftMatch) {
    savedWork = undefined
    try {
      window.history.replaceState(null, '', '#blank')
    } catch {}
  }
  vessels.reset()
  letter = undefined
  grip = 'move'
  filter = 0
  role = 'all'
  query = ''
  shelf = null
  $('#left').scrollTop = 0
  H = history(p)
  id =
    next.scene ||
    galleryEntries.some((d) => d.title === p.title) ||
    (guest?.doc.title === p.title && guest.doc.stems.length === p.stems.length)
      ? undefined
      : p.stems.at(-1)?.id
  enhanced = quality
  mode = 'adjust'
  list = false
  dirty = false
  pane = ''
  refresh()
  return true
}
$('#file').onchange = async (e) => {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return
  try {
    if (f.size > 1_000_000) throw Error('作品过大')
    let repaired = false
    const next = openProject(JSON.parse(await f.text()), () => {
      repaired = confirm(
        '原对焦点已失效。保留焦距、移除失效焦点并打开副本？原文件不会被修改。',
      )
      return repaired
    })
    if (!next) return
    const open = () => {
      if (replace(next) && repaired) {
        changed()
        toast('已打开修复副本，请另存作品')
      }
    }
    if (!deferParts(next, open)) open()
  } catch {
    toast('请检查作品或花材配方的版本、编号和参数')
  }
}
let inspection = []
function checkTrim(b, leaf) {
  const c = p.camera
  if (c.target?.id !== b.id || (!leaf && cut(b.type) && p.scene)) return
  const focus = view.focus.info.camera.focus
  render()
  if (view.focus.remains(c.target, b, leaf)) return
  Object.assign(c, { focus, focusMode: 'single', target: null })
  toast('对焦位置已剪除，保留上次距离')
}
function setTarget(pt, mode) {
  if (!pt) {
    toast('这里没有可见花枝，请点花瓣或叶片')
    return false
  }
  clearTimeout(timer)
  $('#notice').classList.remove('show')
  Object.assign(p.camera, {
    focus: pt.depth,
    focusMode: mode,
    target: pt.target,
    nativeDOF: p.camera.nativeDOF && !!p.camera.target,
  })
  toggleMarkers(true)
  return true
}
function action(code) {
  if (writing || loading || !view || drag || compass?.active) return
  if (view.interrupted && !['save', 'close', 'png'].includes(code))
    return toast('画布已暂停，可先保存作品')
  stopGlide()
  clearSlider()
  clearContact()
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
    case 'elastic':
      elastic = !elastic
      $('#elasticToggle').setAttribute('aria-pressed', elastic)
      render()
      toast(elastic ? '绣球受挤时收拢，移开后回弹' : '已恢复绣球的自然花形')
      return
    case 'guard':
      guard = !guard
      $('#spacingGuard').setAttribute('aria-pressed', guard)
      toast(
        guard
          ? '移动、倾斜或开花时，过挤会提前停下'
          : '恢复轻微避让，花枝跟随拖动',
      )
      return
    case 'spacing':
      spacing = k === 'auto' ? 'auto' : 'warn'
      try {
        localStorage.setItem(spacingKey, spacing)
      } catch {}
      $('#spacingGuard').hidden = spacing !== 'auto'
      $('#elasticToggle').hidden = spacing !== 'auto'
      render()
      all('#spacing button').forEach((el) =>
        el.setAttribute('aria-pressed', el.dataset.act === code),
      )
      toast(
        spacing === 'auto'
          ? '花枝轻微避让，开花和纸口也会留出空间'
          : '只提示相挤，保留你的落点',
      )
      return
    case 'grip':
      grip = k
      inspector()
      return
    case 'starter': {
      const trio = starter(p)
      if (!trio.length) return
      if (deferParts({ stems: trio }, () => action(code))) return
      p.stems.push(...trio)
      id = trio[0].id
      mode = 'adjust'
      grip = 'move'
      if (mobile()) pane = ''
      const fitted = settlePaper()
      commit()
      if (!fitted) toast('已放入三枝 · 可一起撤销')
      return
    }
    case 'role':
    case 'source':
    case 'clearShelf':
      if (a === 'role') role = k
      else if (a === 'source') filter = n
      else {
        filter = 0
        role = 'all'
        $('#sourceFilter').value = '0'
        $('#query').value = query = ''
      }
      all('.shelfFilters button').forEach((t) =>
        t.setAttribute(
          'aria-pressed',
          t.dataset.act === 'role:' + role ||
            t.dataset.act === 'source:' + filter,
        ),
      )
      cards()
      return
    case 'sample': {
      const next = openDemo(n)
      if (deferParts(next, () => action(code))) return
      if (modal.open) modal.close()
      replace(next)
      return
    }
    case 'quality':
      enhanced = !!n
      inspector()
      render()
      return
    case 'shape':
      p.wrapShape = n ? 'roll' : 'fold'
      break
    case 'original':
    case 'custom':
      p.originalWrap = a === 'original'
      if (p.originalWrap) p.vessel = 'vase'
      break
    case 'endPhoto':
      mode = 'adjust'
      pane = ''
      return refresh()
    case 'lib':
    case 'list':
      if (mobile() && mode === 'photo') mode = 'adjust'
      list = a === 'list'
      if (mobile()) pane = 'left'
      refresh()
      return
    case 'repeat':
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
      if (c.target?.id === b.id) {
        c.focus = p.stems.length === 1 ? 0 : view.focus.info.camera.focus
        c.target = null
        c.focusMode = 'single'
        toast('已移除对焦主体')
      }
      if (p.stems.length === 1)
        Object.assign(c, { focus: 0, focusMode: 'single', target: null })
      p.stems.splice(p.stems.indexOf(b), 1)
      id = undefined
      break
    case 'forms': {
      const key = family(flowers[n][0], n)
      return show(
        key + ' · 选择花型',
        formChoices(groups(shelfTypes(p.scene, filter, role, query)).get(key)),
      )
    }
    case 'chooseAdd':
      modal.close()
      return add(n)
    case 'variant':
      return show('更换花型', formChoices(related(b), b.type))
    case 'change': {
      if (!b || b.type === n || !related(b).includes(n)) return
      if (deferParts({ stems: [{ type: n }] }, () => action(code))) return
      modal.close()
      const tracked = c.target?.id === b.id ? c.focusMode : null
      const distance = view.focus.info.camera.focus
      const oldLeafCount = b.removed.length
      changeForm(p, b, n)
      protectDepth(b)
      if (b.removed.length !== oldLeafCount)
        toast('保留相同编号的修剪记录，缺少的叶组已跳过')
      if (tracked) retarget(tracked, distance)
      break
    }
    case 'inspect': {
      const result = view.beginPlacement(p, b, 'copy').solve(b, false)
      const leaf = view.inspectLeaves(p, b)
      const other = p.stems.find((x) => x.id === result.warning?.id)
      const label = leaf
        ? '叶 ' +
          leaf.index +
          ' 可能碰到第 ' +
          (1 + p.stems.findIndex((x) => x.id === leaf.other)) +
          ' 枝的花瓣。'
        : ''
      return show(
        '检查重叠',
        (leaf
          ? '<p>' +
            label +
            ' 修剪后可以撤销。</p>' +
            btn(
              'trimContact:' + leaf.leaf,
              '剪掉叶 ' + leaf.index,
              'cut',
              'wide outline',
            )
          : '') +
          (other
            ? '<p>当前枝可能与第 ' +
              (1 + p.stems.indexOf(other)) +
              ' 枝「' +
              flowerName(other) +
              '」相交。可切到另一枝，决定谁在前面。</p>' +
              btn(
                'neighbor:' + other.id,
                '选中相邻枝',
                'flower',
                'wide outline',
              )
            : '<p>未检测到明显的花冠或花茎冲突。细小花瓣与叶片仍可能交叠。</p>') +
          '<div class="actions">' +
          btn('forward', '当前枝向前') +
          btn('backward', '当前枝向后') +
          '</div>' +
          btn('trimHere', '修剪当前枝', 'cut', 'wide outline'),
      )
    }
    case 'neighbor':
      modal.close()
      return action('pick:' + n)
    case 'trimContact':
      modal.close()
      if (!b.removed.includes(n)) action('leaf:' + n)
      return
    case 'trimHere':
      modal.close()
      return action('trim')
    case 'liftStem':
      b.depth = view.visibleDepth(p, b, 5)
      break
    case 'forward':
    case 'backward':
      if (modal.open) modal.close()
      reposition(b, c, a === 'forward' ? 1 : -1)
      protectDepth(b)
      break
    case 'containers':
    case 'vase':
    case 'bouquet':
    case 'basket':
      return vessels.toggle(
        p,
        a === 'containers' ? vesselCategory(p) : a,
        vesselCommit,
      )
    case 'toBouquet':
      vessels.toggle(p, 'bouquet', vesselCommit)
      return vessels.close()
    case 'vessel':
      return vessels.select(p, k, vesselCommit)
    case 'fitPaper':
      if (!settlePaper(true)) return toast('先添加花枝和包装纸')
      break
    case 'default':
      if (mode === 'trim') {
        b.cut = 0
        b.removed = []
      } else
        Object.assign(b, { x: 0, z: 0, depth: 10, tilt: 0, az: 0, spin: 0 })
      break
    case 'leaf':
      if (!leafIds(b.type, 0).includes(n)) return
      b.removed = b.removed.includes(n)
        ? b.removed.filter((i) => i !== n)
        : [...b.removed, n]
      if (b.removed.includes(n)) checkTrim(b, true)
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
    case 'dofScale':
      c.nativeDOF = n === 0
      if (c.nativeDOF && c.focusMode === 'group')
        Object.assign(c, {
          focus: view.focus.info.camera.focus,
          focusMode: 'single',
          target: null,
        })
      break
    case 'manual':
      c.manual = !!n
      break
    case 'light':
      c.light = [3200, 5500, 6500][n]
      break
    case 'afDefault':
      Object.assign(c, {
        focus: (layout(p.scene)?.focus || 138) / c.zoom,
        focusMode: 'single',
        target: null,
      })
      break
    case 'afHide':
      toggleMarkers()
      paintFocus(view.focus.info)
      return
    case 'afZoom': {
      const doubled = $('.afLoupe').classList.toggle('doubled')
      $('[data-act=afZoom]').textContent = doubled ? '回到 1×' : '放大 2×'
      return
    }
    case 'afPoint': {
      const pt = inspection[n]
      modal.close()
      if (!setTarget(pt, c.focusMode === 'track' ? 'track' : 'single')) return
      break
    }
    case 'afMode': {
      if (!p.stems.length) return toast('先添加一枝花')
      const info = view.focus.info
      if (k === 'group') {
        if (!info.total) return toast('请将花枝移入取景框')
        Object.assign(c, {
          focusMode: k,
          target: null,
          nativeDOF: false,
          focus: info.camera.focus || view.focus.best(id).depth,
        })
        $('#notice').classList.remove('show')
        toggleMarkers(true)
      } else if (
        !setTarget(info.target?.visible ? info.target : view.focus.best(id), k)
      )
        return
      break
    }
    case 'focus':
      if (c.focus)
        Object.assign(c, { focus: 0, focusMode: 'single', target: null })
      else if (!setTarget(view.focus.best(id), 'single')) return
      break
    case 'bg':
      c.bg = k
      break
    case 'full':
      if (mobile()) {
        pane = ''
        refresh()
      } else document.body.classList.toggle('focus')
      return
    case 'undo':
    case 'redo': {
      const v = H.step(a === 'redo', c)
      if (!v) return
      p = v
      if (!current()) id = undefined
      changed()
      refresh()
      return
    }
    case 'zoom':
      c.zoom = 1
      H.navigate(c)
      remember()
      render()
      return
    case 'minus':
    case 'plus':
      c.zoom = clamp(c.zoom + (a === 'minus' ? -0.1 : 0.1), 0.55, 2)
      H.navigate(c)
      remember()
      render()
      return
    case 'top':
      c.pitch = 89
      c.yaw = 0
      H.navigate(c)
      remember()
      inspector()
      render()
      return
    case 'reset':
      for (const field of ['yaw', 'pitch', 'zoom', 'lift', 'lens'])
        c[field] = initialCamera[field]
      return commit()
    case 'resetCamera': {
      const next = structuredClone(initialCamera)
      if (
        next.target &&
        !p.stems.some(
          (b) => b.id === next.target.id && b.type === next.target.type,
        )
      )
        Object.assign(next, { target: null, focusMode: 'single' })
      Object.assign(c, next)
      return commit()
    }
    case 'erase': {
      const entry = archive[n]
      if (!entry || !confirm('删除此作品在本机的草稿和上一版？')) return
      try {
        localStorage.removeItem(entry.key)
        if (entry.key === draftKey) {
          pendingDraft = null
          keepLetter = false
          draftKey = newKey()
        }
        showDrafts()
      } catch {
        toast('未能删除，请检查浏览器存储设置')
      }
      return
    }
    case 'resume':
    case 'previous': {
      const entry = archive[n]
      if (!entry) return
      const doc = a === 'resume' ? entry.project : entry.previous
      if (deferParts(doc || entry.previous, () => action(code))) return
      if (!replace(structuredClone(doc || entry.previous))) return
      modal.close()
      if (doc && doc === entry.project) draftKey = entry.key
      if (doc && doc === entry.project && entry.letter) {
        letter = entry.letter
        keepLetter = true
      }
      dirty = true
      toast(
        keepLetter ? '草稿已恢复，制作花礼可继续编辑寄语' : '已恢复本机草稿',
      )
      return
    }
    case 'album':
    case 'exhibit':
      if (savedWork && !dirty) {
        modal.close()
        go((a === 'album' ? 'album-' : 'room-') + savedWork.id, false)
      }
      return
    case 'home':
    case 'room':
    case 'works':
      enterLibrary(a)
      return
    case 'discard':
      modal.close()
      go(k, false)
      return
    case 'store':
      storeDialog(k)
      return
    case 'write':
      storeCurrent(k === 'copy')
      return
    case 'save':
      save()
      return
    case 'new':
      flushDraft()
      show(
        '新建作品',
        btn(
          'blank',
          '从空瓶开始 · 全部 ' + flowers.length + ' 款花材',
          'plus',
          'wide outline',
        ) +
          btn('open', '打开作品文件或花材配方', 'folder', 'wide outline') +
          row(
            btn('home', '返回首页', 'flower', 'wide'),
            btn('works', '我的作品', 'list', 'wide'),
          ) +
          btn('room', '我的花房', 'flower', 'wide') +
          '<div id="recent"></div>' +
          gallery(),
      )
      showDrafts()
      return
    case 'freeStart':
    case 'blank':
      modal.close()
      replace(initial(true))
      return
    case 'open':
      modal.close()
      $('#file').click()
      return
    case 'title':
      show(
        '作品名称',
        '<input maxlength="48" id="rename" aria-label="作品名称" enterkeyhint="done" autofocus>' +
          btn('rename', '确定', '', 'primary wide'),
      )
      $('#rename').value = p.title
      $('#rename').select()
      return
    case 'rename':
      p.title = $('#rename').value.trim() || '未命名花束'
      modal.close()
      break
    case 'gift':
    case 'afInspect':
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
              action(a)
            }
          })
          .catch(() => {
            if ($('#exposing'))
              $('#exposing').textContent = '光照未完成，请重试。'
          })
        return
      }
      if (a === 'gift') {
        letter ??= giftDraft(p, false)
        openGift(modal, view, letter, {
          keep: keepLetter,
          update(keep) {
            const clear = keepLetter && !keep
            keepLetter = keep
            remember()
            if (clear && flushDraft() === false) {
              alert('未能移除寄语，请到新建作品中删除本机草稿')
            }
          },
        })
        return
      }
      if (a === 'afInspect') {
        inspection = view.focus.info.points
        const body = inspectFocus(view.focus.info)
        const url = view.snapshot()
        if (!body) return toast('画面中没有可检查的测距点')
        show('局部检查', body)
        for (const img of all('.detailCrop img')) img.src = url
        return
      }
      show(
        '作品预览',
        '<img alt="作品预览"><small>PNG · ' +
          formats(p).join(' × ') +
          ' px　' +
          (enhanced ? '动态光照' : '基础渲染') +
          '<br>个人非商业免费 · 商用与宣传须先获授权</small>' +
          btn('png', '下载图片', 'down', 'primary wide') +
          btn('gift', '制作花礼', 'flower', 'outline wide'),
      )
      view.previewPhoto($('#modal img'))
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
  if (
    [
      'shape',
      'custom',
      'original',
      'delete',
      'layer',
      'copylayer',
      'remove',
      'change',
      'leaf',
      'restore',
      'default',
      'forward',
      'backward',
      'liftStem',
    ].includes(a)
  )
    settlePaper()
  commit()
}
all('[data-icon]').forEach((x) => {
  x.insertAdjacentHTML('afterbegin', icon(x.dataset.icon))
  if (x.title) x.setAttribute('aria-label', x.title)
})
const vessels = vesselPicker()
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
  compass?.cancel()
  cancelDrag()
})
document.onkeydown = (e) => {
  if (compass?.active) {
    if (e.key === 'Escape') compass.cancel()
    e.preventDefault()
    return
  }
  if (drag) {
    if (e.key === 'Escape') cancelDrag()
    return
  }
  const typing = e.target.matches(
    'input[type=text],input:not([type]),input[type=search],textarea',
  )
  if (
    e.code === 'Space' &&
    !e.target.closest('#compass,#vesselSwitch,[data-act=home]') &&
    !modal.open &&
    !typing &&
    e.target.tagName !== 'SELECT'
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
  if (e.target.matches('[data-act=home]') && ['Enter', ' '].includes(e.key)) {
    e.preventDefault()
    return action('home')
  }
  if (e.target.id === 'storeName' && e.key === 'Enter' && !e.isComposing)
    return action('write')
  if (e.target.id === 'rename' && e.key === 'Enter' && !e.isComposing)
    action('rename')
  if (modal.open || typing) return
  if (e.ctrlKey || e.metaKey) {
    const key = e.key.toLowerCase()
    if (['s', 'z', 'y'].includes(key)) {
      e.preventDefault()
      action(key === 's' ? 'save' : key === 'y' || e.shiftKey ? 'redo' : 'undo')
    }
  } else if (e.key === 'Delete' && current()) action('delete')
}
let sliding, bloomGrip, spreadGrip
function clearSlider() {
  bloomGrip = spreadGrip = undefined
}
function paintRange(input, value) {
  input.value = value
  input.parentNode.querySelector('output').textContent =
    value + input.dataset.unit
  input.style.setProperty(
    '--pc',
    (100 * (value - input.min)) / (input.max - input.min) + '%',
  )
}
function adjustBloom(input, value) {
  const b = current()
  if (!bloomGrip || bloomGrip.branch !== b) {
    bloomGrip = { branch: b, solver: view.beginBloom(p, b) }
  }
  const result = bloomGrip.solver.solve(value, spacing === 'auto', guard)
  if (result.limited) {
    const i = p.stems.findIndex((n) => n.id === result.warning?.id)
    contactNote(
      '花瓣已接触' +
        (i >= 0 ? '第 ' + (i + 1) + ' 枝' : '邻花') +
        '，移开后可继续',
      'warn',
    )
  } else reportContact(result)
  paintRange(input, result.value)
  // Do not rebuild a procedural blossom for each blocked pointer event.
  if ((b.bloom ?? 1) === result.value) return false
  b.bloom = result.value
  return true
}
function adjustSpread(input, requested) {
  // A deliberate narrowing may approach a leaf, but it must never cause an
  // already tight sleeve to jump wider than it was at pointerdown.
  spreadGrip ??= {
    start: p.spread,
    fit: view.paperFit({ ...p, spread: 0.74 }),
  }
  const { start, fit } = spreadGrip
  const min = spacing === 'auto' ? Math.min(start, fit.spread) : 0.74
  const next = Math.max(min, requested)
  const changed = next !== p.spread
  p.spread = next
  paintRange(input, next)
  if (!paperNotice(fit, next > requested)) clearContact()
  return changed
}
// Don't start a second pointer gesture on the canvas or a slider mid-swing.
document.addEventListener(
  'pointerdown',
  (e) => {
    if (compass?.active) {
      e.preventDefault()
      e.stopPropagation()
    }
  },
  true,
)
$('#right').onpointerdown = (e) => {
  if (e.target.type !== 'range') return
  stopGlide()
  clearSlider()
  sliding = structuredClone(p)
}
function cancelSlider() {
  if (!sliding) return
  clearContact()
  clearSlider()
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
    if (k === 'bloom' || k === 'spread') {
      const changed =
        k === 'bloom' ? adjustBloom(t, Number(v)) : adjustSpread(t, Number(v))
      if (changed) preview(k)
      return
    }
    if (['tilt', 'spin', 'az', 'depth'].includes(k))
      aimAt({ [k]: Number(v) }, k === 'tilt' ? 'incline' : 'fine')
    else if (k === 'cut') {
      const b = current()
      b.cut = Number(v)
      // Undo a temporary lift when the same gesture returns to a shorter cut.
      b.depth = sliding?.stems.find((s) => s.id === b.id)?.depth ?? b.depth
      protectDepth(b)
    } else (mode === 'photo' ? p.camera : current())[k] = Number(v)
    t.parentNode.querySelector('output').textContent =
      (k === 'pitch' || k === 'lift' ? Number(v).toFixed(1) : v) +
      t.dataset.unit
    t.style.setProperty('--pc', (100 * (v - t.min)) / (t.max - t.min) + '%')
  } else if (t.dataset.key) {
    const [key, i] = t.dataset.key.split(':')
    const values = {
      aperture: stops,
      shutter: shutters,
      iso: sensitivities,
      lens: lenses(p),
    }
    if (values[key]) p.camera[key] = values[key][+v]
    if (key === 'aperture' && !p.camera.focus && p.stems.length)
      setTarget(view.focus.best(id), 'single')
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
function retarget(mode, distance) {
  render()
  const t = view.focus.best(id, true)
  if (t) setTarget(t, mode)
  else {
    Object.assign(p.camera, {
      focus: distance,
      focusMode: 'single',
      target: null,
    })
    toast('此枝在画面中不可见，已保留上次对焦距离')
  }
}
function recordAdjustment() {
  H.record(p)
  changed()
  all('[data-act=undo]').forEach((t) => (t.disabled = !H.undo.length))
  $('[data-act=redo]').disabled = true
}
$('#right').onchange = (e) => {
  if (e.target.type === 'range') {
    const key = e.target.dataset.range
    clearSlider()
    if (key === 'bloom') {
      view.finishBloom(current(), p)
      protectDepth(current())
      if (p.camera.target?.id === id)
        retarget(p.camera.focusMode, view.focus.info.camera.focus)
    }
    if (key === 'spread') settlePaper(false, true)
    if (key === 'cut') checkTrim(current(), false)
    if (key === 'bloom' || key === 'cut') settlePaper()
    if (mode === 'trim') inspector()
    if (glide) {
      settlePaper()
      releaseGlide()
    } else render()
    recordAdjustment()
  } else {
    if (e.target.dataset.key === 'ribbon') settlePaper()
    commit()
  }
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
  if (!glide) return
  if (glide.branch !== current()) return stopGlide()
  // Drain while the existing frame is still marked as scheduled.
  drag?.touch?.flush()
  animation = 0
  const g = glide,
    now = performance.now()
  if (g.released && now - g.released > 72) return stopGlide()
  g.pose = dampPose(
    g.pose,
    g.branch,
    Math.max(1, now - g.last) * (g.released ? 1.7 : 1),
    g.touch,
  )
  if (g.paper) {
    // Follow the damped stem, not the raw pointer. Return the paper towards
    // its original width on reversal. Never store a transient excursion.
    const wanted = g.released
      ? p.spread
      : g.paper({ ...g.branch, ...g.pose }).spread
    const rate =
      1 - Math.exp(-Math.max(1, now - g.last) / (g.released ? 15 : 31))
    g.spread =
      Math.abs(wanted - g.spread) < 0.006
        ? wanted
        : g.spread + (wanted - g.spread) * rate
    g.paperDelta = Math.abs(wanted - g.spread)
  }
  g.last = now
  const b = g.branch
  const delta = Math.max(
    (g.paperDelta || 0) * 6,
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
function protectDepth(b) {
  const limit = view.visibleDepth(p, b)
  if (limit >= b.depth) return
  b.depth = limit
  toast('为保留花枝轮廓，插深已限制到 ' + limit + ' cm')
}
function aimAt(target, control = 'fine') {
  const b = current()
  if (glide?.released || (glide && glide.branch !== b)) stopGlide()
  // Show the first deliberate finger motion without waiting for another
  // animation frame. Subsequent events share the normal damping loop.
  const firstTouch = !glide && !!drag?.touch
  if (!glide) {
    const initial = { ...b }
    warmBloom(p, null)
    glide = {
      branch: b,
      initial,
      pose: { ...b },
      touch: firstTouch,
      placement: view.beginPlacement(p, initial, drag?.kind || control),
      paper: hasPaper() && spacing === 'auto' ? view.beginPaper(p, b) : null,
      spread: p.spread,
    }
  }
  if (!animation) {
    glide.last = performance.now() - 12
    if (!firstTouch) animation = requestAnimationFrame(advance)
  }
  // The pointer is absolute from the initial grip. Never feed a previous
  // correction back into the next pointer target or a saved undo step.
  const raw = {
    ...(drag || control === 'incline' ? glide.initial : b),
    ...target,
  }
  const result = glide.placement.solve(raw, spacing === 'auto', guard)
  Object.assign(b, result.branch)
  if (glide.initial.depth !== b.depth || glide.initial.tilt !== b.tilt)
    protectDepth(b)
  reportContact(result)
  if (firstTouch) advance()
}
function releaseGlide() {
  if (!glide || !animation) return stopGlide()
  glide.released = performance.now()
  view.prepareRelease(p, id)
}
const pointers = new Map()
let drag
const span = () => {
  let [a, b] = pointers.values()
  return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
}
function cancelDrag() {
  if (!drag) return
  clearContact()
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
  clearContact()
  $('#notice').classList.remove('show')
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size > 1) {
    if (drag?.orig) Object.assign(current(), drag.orig)
    drag = {
      span: span(),
      zoom: p.camera.zoom,
      fromBranch: !!(drag?.orig || drag?.fromBranch),
    }
    render()
    return
  }
  const around = orbit || e.button === 1
  const hit = !around && mode !== 'photo' && view.pick(e, false)
  const adjusting = hit && mode !== 'photo'
  let aim, kind
  if (adjusting) {
    const unchanged = id === hit && mode === 'adjust'
    id = hit
    if (mode !== 'trim') mode = 'adjust'
    kind = e.shiftKey
      ? 'depth'
      : e.altKey
        ? 'spin'
        : grip === 'move' && p.camera.pitch > 47
          ? 'tilt'
          : grip
    if (mode === 'adjust') aim = view.grip(e, current(), kind)
    if (!unchanged) render()
    if (aim) view.beginDrag(hit)
    if (list) library()
    if (!unchanged) inspector()
  }
  drag = {
    x: e.clientX,
    y: e.clientY,
    yaw: p.camera.yaw,
    pitch: p.camera.pitch,
    focus: mode === 'photo' && !around,
    orig: adjusting ? structuredClone(current()) : null,
    aim,
    kind,
    around,
    touch: aim && e.pointerType === 'touch' ? touchGrip(aim, aimAt) : null,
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
    if (drag.touch) drag.touch.move(dx, dy, !!animation, spacing === 'auto')
    else if (drag.aim) aimAt(drag.aim(dx, dy))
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
  // A pointerup can repeat the pending coordinates. Always commit them
  // before history and lighting, while cancellation just drops the grip.
  drag.touch?.flush()
  const orig = drag.orig
  if (drag.focus && e.type === 'pointerup') {
    // Only sample after excluding gestures. The marker uses this same pixel.
    const pt = view.focus.hit({ clientX: drag.x, clientY: drag.y })
    drag = null
    if (setTarget(pt, p.camera.focusMode === 'track' ? 'track' : 'single'))
      commit()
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
  // A camera-only move leaves the library, selection and project intact.
  // A pinch that cancelled a stem drag still has to rebind its controls.
  const cameraOnly = !orig && !drag.fromBranch && (drag.moved || drag.span)
  if (!orig && (drag.moved || drag.span)) {
    H.navigate(p.camera)
    remember()
  }
  if (mobile() && orig && !drag.moved) pane = 'right'
  drag = null
  if (orig && JSON.stringify(orig) !== JSON.stringify(current())) {
    settlePaper()
    H.record(p)
    changed()
    $('[data-act=undo]').disabled = false
    $('[data-act=redo]').disabled = true
  }
  if (glide) releaseGlide()
  else if (mobile() && !(cameraOnly && mode === 'adjust')) refresh()
  else render()
}
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    finish
canvas.onwheel = (e) => {
  if (drag || compass?.active) return
  stopGlide()
  e.preventDefault()
  p.camera.zoom = clamp(p.camera.zoom * Math.exp(-e.deltaY * 0.001), 0.55, 2)
  H.navigate(p.camera)
  remember()
  preview('camera')
  clearTimeout(zoomEnd)
  zoomEnd = setTimeout(() => render(), 130)
}
let restored = false
async function startStudio() {
  document.getElementById('boot')?.setAttribute('aria-busy', 'true')
  try {
    if (!restored) {
      try {
        await restoreEntry()
        restored = true
      } catch (e) {
        const message = $('#bootMessage')
        message.textContent =
          typeof e.code === 'string' ? e.message : '这份作品或草稿已失效。'
        const back = document.createElement('button')
        back.className = 'primary'
        back.textContent = '返回我的作品'
        back.onclick = () => go('works', false)
        message.append(back)
        return
      }
    }
    const names = missing(p)
    if (names.length) {
      try {
        await fetchParts(names)
      } catch {
        const error = document.getElementById('bootMessage')
        error.textContent = '未能载入全部花材，作品未被替换。'
        const retry = document.createElement('button')
        retry.className = 'primary'
        retry.textContent = '重试'
        retry.onclick = () => {
          error.textContent = '正在重新载入…'
          startStudio()
        }
        error.append(retry)
        return
      }
    }
    view = await studio(
      canvas,
      (status) => {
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
      },
      trial ? null : layout(p.scene),
      paintFocus,
    )
    canvas.dataset.context = 'ready'
    canvas.addEventListener('webglcontextlost', () => {
      canvas.dataset.context = 'lost'
      compass?.cancel()
      cancelSlider()
      cancelDrag()
      stopGlide()
      canvas.inert = true
      flushDraft()
      toast('画布已暂停，正在恢复。可先保存作品。')
    })
    canvas.addEventListener('webglcontextrestored', () => {
      render()
      canvas.inert = false
      canvas.dataset.context = 'ready'
      toast('画布已恢复')
    })
    refresh()
    document.getElementById('boot')?.remove()
    if (new URLSearchParams(location.search).get('diagnose') === '1')
      instrument(view, canvas)
    const scan = document.querySelector('meta[name="gift-stamps"]')?.dataset
      .scanned
    if (scan)
      toast(
        scan === 'true'
          ? '已贴好花信邮票 · 拍摄制卡后即可寄出'
          : '请在寄信时手动输入邮票码',
      )
    if (new URLSearchParams(location.search).get('exercise') === '1') {
      const task = studyFor(location.hash.slice(1))
      if (task && !scan) toast(task, 9000)
    }
    if (location.hash === '#import')
      show(
        '导入作品',
        '<p>选择本机的花束工程或花材配方文件。</p>' +
          btn('open', '选择 JSON 文件', 'folder', 'primary wide') +
          btn('works', '返回我的作品', '', 'wide'),
      )
    if (giftDemo) {
      letter = giftDraft(p, true)
      action('gift')
    }
  } catch (e) {
    console.error(e)
    const message = document.getElementById('bootMessage')
    if (message)
      message.textContent =
        '启动未完成。请开启 WebGL 2 硬件加速后重试，或打开轻量版。'

    $('#hint').style.display = 'flex'
    $('#hint').textContent = '请启用 WebGL 2，或使用开启硬件加速的浏览器。'
  } finally {
    document.getElementById('boot')?.removeAttribute('aria-busy')
  }
}
startStudio()
