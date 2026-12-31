import { icon } from '../../src/icons.js'
import licenseText from '../../LICENSE'
import { createAlbum, isAlbum } from './album.js'
import { createRoom, isRoom } from './room-ui.js'
import { sceneryKey } from './scenery.js'
import { roomKey } from './room.js'
import { migrationSignal } from './layout-store.js'
import {
  listWorks,
  getWork,
  renameWork,
  duplicateWork,
  deleteWork,
  toggleFavorite,
} from './works.js'
import { go, draftPrefix } from './navigation.js'

import { gallery, featuredSlots, shelfSlots, vaseSlots } from './gallery.js'
const $ = (s) => document.querySelector(s)
const img = (n) =>
  globalThis.FloraFoldPhotos?.[n - 1] || './gallery/' + n + '.jpg'
const svg = (path) =>
  `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const heart = svg('M12 21 3.6 12.5C-2.5 5 7 0 12 6.8 17 0 26.5 5 20.4 12.5Z')
const grid = svg('M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z')
const arrow = svg('M5 12h14m-6-6 6 6-6 6')
const chevron = svg('M9 5l7 7-7 7')
const escape = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const nameOf = (w) => escape(w.title || '未命名花束')
const type = (w) =>
  w.hand ? '手捧花' : ['small', 'large'].includes(w.vessel) ? '花篮' : '瓶插'
const stamp = (t) =>
  new Date(t).toLocaleDateString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
const newButton = `<button data-new class="primary">${icon('plus')}新建</button>`
document.body.innerHTML = `<div id="home">
<header><div class="bar"><a href="#home" class="brand" aria-label="FloraFold 首页">/*brand*/FloraFold</a>
<nav><a href="#home">${svg('M3 10 12 2l9 8v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z')}首页</a><a href="#room">${svg('M12 21v-7m0 3C6 17 3 14 3 9c5 0 8 2 9 6 1-4 4-6 9-6 0 5-3 8-9 8ZM9 10C8 7 10 4 12 2c2 2 4 5 3 8')}花房</a><a href="#works">${grid}我的作品</a></nav>
<div class="actions"><label id="appearance"><select id="theme" aria-label="界面外观"><option value="system">跟随系统</option><option value="light">浅色</option><option value="dark">深色</option></select></label>${newButton}</div>
</div></header><main></main>
<footer><details class="license"><summary>个人非商业免费 · 使用许可</summary><div></div></details></footer>
<div id="status" role="status"></div>
<dialog aria-labelledby="sheetTitle"></dialog></div>`
$('.license div').textContent = licenseText
if (
  location.protocol === 'https:' ||
  location.hostname === '127.0.0.1' ||
  location.hostname === 'localhost'
) {
  if (!globalThis.FloraFoldExport && !globalThis.FloraFoldOffline)
    $('footer').insertAdjacentHTML(
      'afterbegin',
      '<a class="installation" href="./install.html">安装与离线使用 →</a>',
    )
}
// The shared theme module runs after the appearance picker exists.
const main = $('main'),
  sheet = $('dialog')
let lineup = featuredSlots,
  feature = 0,
  cards = [],
  drafts = [],
  active,
  favorites = false,
  filter = '',
  epoch = 0,
  warning = '',
  timer,
  busy = false
function toast(text) {
  clearTimeout(timer)
  $('#status').textContent = text
  timer = setTimeout(() => ($('#status').textContent = ''), 3200)
}
function modal(title, body) {
  sheet.innerHTML = `<div class="section"><h2 id="sheetTitle">${title}</h2><button data-close aria-label="关闭">${icon('cross')}</button></div>${body}<p role="alert"></p>`
  if (!sheet.open) sheet.showModal()
}
const choice = (dest, label, ic) =>
  `<button class="option" data-start="${dest}">${icon(ic)}<span>${label}</span>${chevron}</button>`
sheet.addEventListener('close', () => {
  if (!sheet.open) sheet.replaceChildren()
})
const album = createAlbum({
  main,
  sheet,
  modal,
  toast,
  icon,
  svg,
  cover,
  escape,
  nameOf,
})
const room = createRoom({
  main,
  sheet,
  modal,
  toast,
  icon,
  svg,
  img,
  escape,
  cover,
})
function create() {
  modal(
    '新建作品',
    `<div class="vessels">${[
      ['blank', '瓶插', 'vase'],
      ['bouquet', '手捧花', 'wrap'],
      ['basket', '花篮', 'basket'],
    ]
      .map(
        ([dest, label, ic]) =>
          `<button data-start="${dest}">${icon(ic)}${label}</button>`,
      )
      .join(
        '',
      )}</div>${choice('starter', '三枝起手', 'flower')}${choice('import', '打开作品文件或配方', 'folder')}`,
  )
}
function hero() {
  const n = lineup[feature]
  const { title, key, kind, tone } = gallery[n - 1]
  const host = $('#feature')
  host.style.backgroundColor = tone
  host.innerHTML = `<img src="${img(n)}" fetchpriority="high" alt="${title}"><div class="caption">
 <span>本期精选　/　${vaseSlots.includes(n) ? title.split(' · ')[1] : kind}</span><h1>${vaseSlots.includes(n) ? title.split(' · ')[0] : title}</h1>
 <button data-start="${key}">用这束花创作 ${arrow}</button></div>
 <div class="turn"><button data-turn="-1" aria-label="上一束">${chevron}</button><span>${feature + 1} / ${lineup.length}</span><button data-turn="1" aria-label="下一束">${chevron}</button></div>`
}
function cover(w) {
  return /^data:image\/(jpeg|webp|png);base64,[a-z0-9+/]+=*$/i.test(w.cover)
    ? `<img src="${w.cover}" loading="lazy" alt="" style="background-color:${/^#[a-f0-9]{6}$/i.test(w.bg) ? w.bg : 'var(--surface)'}">`
    : icon(w.hand ? 'wrap' : type(w) === '花篮' ? 'basket' : 'vase')
}
function recentRow(w, heading) {
  return `<button class="continue" data-start="${w.draft ? 'draft-' : 'work-'}${w.id}"><span class="tile">${cover(w)}</span><span><b>${heading} · ${nameOf(w)}</b><small>${w.draft ? '自动草稿' : '我的作品'} · ${stamp(w.updated)}</small></span>${chevron}</button>`
}
// Native lazy loading can admit the entire gallery on a long mobile page.
// Keep below-the-fold photos out of the initial request and decode budget.
const photos =
  'IntersectionObserver' in window
    ? new IntersectionObserver(
        (entries, observer) => {
          for (const { isIntersecting, target } of entries) {
            if (!isIntersecting) continue
            target.src = img(Number(target.dataset.photo))
            observer.unobserve(target)
          }
        },
        { rootMargin: '36px 0px' },
      )
    : null
function setShelf(fresh) {
  const chosen = fresh ? vaseSlots : shelfSlots
  const next = fresh ? vaseSlots : featuredSlots
  if (lineup !== next) feature = 0
  lineup = next
  hero()
  for (const control of main.querySelectorAll('[data-shelf]'))
    control.setAttribute(
      'aria-pressed',
      String((control.dataset.shelf === 'new') === fresh),
    )
  photos?.disconnect()
  const grid = $('#samples')
  grid.innerHTML = chosen
    .map((n) => {
      const { title, key, kind, tone, stems } = gallery[n - 1]
      const [label, flowers] = vaseSlots.includes(n)
        ? title.split(' · ')
        : [title]
      const summary = flowers
        ? `<b class="named">${label}<span>${stems} 枝</span></b><small>${flowers}</small>`
        : `<b>${label}</b><small>${kind} · ${stems} 枝</small>`
      return `<button class="sample" data-start="${key}"><span class="tile" style="background:${tone}"><img data-photo="${n}" loading="lazy" decoding="async" alt=""></span>${summary}</button>`
    })
    .join('')
  if (!fresh)
    grid.insertAdjacentHTML(
      'beforeend',
      `<button class="sample" data-start="starter"><span class="tile sketch">${icon('flower')}</span><b>三枝起手</b><small>从简单搭配开始</small></button>`,
    )
  for (const image of grid.querySelectorAll('[data-photo]')) {
    if (photos) photos.observe(image)
    else image.src = img(Number(image.dataset.photo))
  }
}
function landing() {
  main.innerHTML = `<section id="feature" aria-label="精选作品" aria-live="polite"></section><div id="recent"></div>
 <div class="section"><h2>灵感花廊</h2><button class="link" data-start="blank">从空瓶开始 ${chevron}</button></div>
 <div class="tabs sample-tabs" role="group" aria-label="筛选示例">
 <button data-shelf="all" aria-controls="samples">全部 ${shelfSlots.length}</button>
 <button data-shelf="new" aria-controls="samples">新瓶插 ${vaseSlots.length}</button></div>
 <section class="grid" id="samples" aria-label="瓶插与花束示例"></section>`
  setShelf(location.hash === '#new-vases')
  let touch
  const host = $('#feature')
  host.ontouchstart = (e) =>
    (touch = e.touches.length === 1 ? e.touches[0] : null)
  host.ontouchend = (e) => {
    if (!touch) return
    const dx = e.changedTouches[0].clientX - touch.clientX
    if (
      Math.abs(dx) > 50 &&
      Math.abs(e.changedTouches[0].clientY - touch.clientY) < 40
    )
      turn(dx > 0 ? -1 : 1)
    touch = null
  }
}
function turn(d) {
  feature = (feature + d + lineup.length) % lineup.length
  hero()
}
function collection() {
  main.innerHTML = `<div class="section intro"><h1>我的作品</h1><div class="album-actions"><a href="#album" class="link">成长相册</a><button class="link" data-start="import">${icon('folder')}导入</button></div></div>
 <div class="library-safe"><span class="note">作品与相册保存在本机</span><button class="link" data-transfer>备份与迁移 ${chevron}</button></div>
 <div id="filters"><div class="tabs"><button data-filter="all">全部</button><button data-filter="star">收藏</button></div>
 <label class="search">${icon('search')}<input type="search" placeholder="搜索作品" aria-label="搜索作品" maxlength="48"></label></div>
 <div id="matches" aria-live="polite"></div><div id="drafts"></div>`
  $('.search input').value = filter
  $('.search input').oninput = (e) => {
    filter = e.target.value
    display()
  }
}
function display() {
  if (isRoom()) return room.display(cards, warning)
  if ($('#recent')) {
    const w = [cards[0], drafts[0]]
      .filter(Boolean)
      .sort((a, b) => b.updated - a.updated)[0]
    $('#recent').innerHTML = w ? recentRow(w, '继续创作') : ''
    return
  }
  const items = cards.filter(
    (w) =>
      (!favorites || w.favorite) &&
      w.title.toLowerCase().includes(filter.trim().toLowerCase()),
  )
  for (const tab of document.querySelectorAll('[data-filter]'))
    tab.setAttribute(
      'aria-pressed',
      String((tab.dataset.filter === 'star') === favorites),
    )
  $('#filters').hidden = !cards.length
  $('#matches').innerHTML = items.length
    ? `<div class="grid">${items
        .map(
          (
            w,
          ) => `<article><button data-start="work-${w.id}" class="sample"><span class="tile">${cover(w)}</span>
 <b>${nameOf(w)}</b><small>${type(w)} · ${w.count} 枝</small></button>
 <button data-star="${w.id}" aria-label="${w.favorite ? '取消收藏' : '收藏'} ${nameOf(w)}" aria-pressed="${w.favorite}">${heart}</button>
 <button data-more="${w.id}" aria-label="管理 ${nameOf(w)}">${svg('M4 12h.4m7.4 0h.4m7.4 0h.4')}</button></article>`,
        )
        .join('')}</div>`
    : `<div class="empty">${favorites ? heart : grid}<h2>${warning ? '作品库暂不可用' : cards.length ? (filter.trim() ? '没有匹配的作品' : '还没有收藏的作品') : '保存第一束花'}</h2><p>${warning || (cards.length ? (filter.trim() ? '试试其他名称。' : '轻点封面上的爱心，收藏喜欢的花束。') : '在工作室轻点保存，就能在这里继续创作。')}</p>${!cards.length ? newButton : ''}</div>`
  $('#drafts').innerHTML =
    drafts.length && !favorites && !filter.trim()
      ? `<h2>自动草稿</h2><p class="note">独立保留最近三份，可在工作室的「新建」中管理。</p>${drafts.map((w) => recentRow(w, '恢复')).join('')}`
      : ''
}
// Read only summaries here. The editor validates each document before opening.
function draftList() {
  const result = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key?.startsWith(draftPrefix)) continue
      const id = key.slice(draftPrefix.length)
      if (!/^[a-z0-9]+-[a-z0-9]+$/.test(id)) continue
      try {
        const data = JSON.parse(localStorage.getItem(key))
        for (const value of [data.project, data.previous]) {
          try {
            const p = JSON.parse(value)
            if (
              p.format !== 'FloraFold/1' ||
              !Array.isArray(p.stems) ||
              !Number.isSafeInteger(data.time)
            )
              continue
            result.push({
              id,
              draft: true,
              updated: data.time,
              title: p.title,
              hand: p.hand,
              vessel: p.vessel,
            })
            break
          } catch {}
        }
      } catch {}
    }
  } catch {}
  return result.sort((a, b) => b.updated - a.updated).slice(0, 3)
}
async function refresh() {
  const token = ++epoch
  if (isAlbum()) return album.refresh()
  const library = location.hash === '#works'
  let next = []
  let message = ''
  try {
    next = await (isRoom() ? room.load() : listWorks(library ? Infinity : 1))
  } catch {
    message = '请检查浏览器的存储权限，或在工作室下载文件备份。'
  }
  if (token !== epoch) return
  cards = next.filter(
    (w) => /^[a-f0-9]{32}$/.test(w.id) && typeof w.title === 'string',
  )
  drafts = isRoom() ? [] : draftList()
  warning = message
  display()
}
function route() {
  if (
    !isRoom() &&
    !isAlbum() &&
    !['', '#home', '#works', '#new-vases'].includes(location.hash)
  )
    return go(location.hash.slice(1), true, true)
  photos?.disconnect()
  const lib = location.hash === '#works'
  if (sheet.open) sheet.close()
  document.title =
    (isAlbum()
      ? '成长相册'
      : lib
        ? '我的作品'
        : isRoom()
          ? '我的花房'
          : '花艺工作室') + ' · FloraFold'
  for (const link of document.querySelectorAll('nav a')) {
    if (
      link.hash === (isAlbum() || lib ? '#works' : isRoom() ? '#room' : '#home')
    )
      link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  active = null
  room.leave()
  album.leave()
  if (isAlbum()) album.open()
  else if (lib) collection()
  else if (isRoom()) room.open()
  else landing()
  scrollTo(0, 0)
  refresh()
}
function manage(w) {
  active = w
  const op = (key, label, ic) =>
    `<button class="option" data-op="${key}">${icon(ic)}<span>${label}</span></button>`
  modal(
    nameOf(w),
    `<p>${type(w)} · ${w.count} 枝 · ${stamp(w.updated)}</p>${op('edit', '继续创作', 'pen')}${w.count ? op('exhibit', '摆进花房', 'flower') : ''}${w.count || w.entries ? op('album', '成长相册', 'folder') : ''}${op('rename', '重命名', 'tune')}${op('copy', '复制作品', 'copy')}${op('backup', '下载作品备份', 'down')}${op('delete', '删除作品', 'trash')}`,
  )
}
async function perform(cmd, w) {
  if (!w) return
  const args = [w.id, w.revision]
  if (cmd === 'album') {
    sheet.close()
    location.hash = 'album-' + w.id
    return
  }
  if (cmd === 'exhibit') {
    sheet.close()
    location.hash = 'room-' + w.id
    return
  }
  if (cmd === 'edit') {
    sheet.close()
    return go('work-' + w.id)
  }
  if (cmd === 'rename') {
    modal(
      '重命名',
      '<form><input id="name" aria-label="作品名称" maxlength="48" required><button class="primary">完成</button></form>',
    )
    $('#name').value = w.title
    $('#name').select()
    $('form').onsubmit = (e) => {
      e.preventDefault()
      run('confirm', w)
    }
    return
  }
  if (cmd === 'delete')
    return modal(
      '删除作品？',
      `<p>将从此浏览器删除「${nameOf(w)}」和这束花的成长相册，无法撤销。自动草稿单独保留。</p><button class="danger" data-op="remove">确认删除</button><button class="cancel" data-close>取消</button>`,
    )
  if (cmd === 'backup') {
    const record = await getWork(w.id)
    const file = new Blob([record.project], { type: 'application/json' })
    if (globalThis.FloraFoldExport) {
      await globalThis.FloraFoldExport(file, 'flower.json', record.title)
    } else {
      const a = document.createElement('a')
      a.download =
        record.title.replace(/[^\w\u3400-\u9fff.-]/g, '_') + '.flower.json'
      a.href = URL.createObjectURL(file)
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 10000)
    }
  }
  if (cmd === 'confirm') {
    if (!$('#name').value.trim()) throw Error('请输入作品名称')
    await renameWork(...args, $('#name').value)
  }
  if (cmd === 'star') await toggleFavorite(...args)
  if (cmd === 'copy') await duplicateWork(...args)
  if (cmd === 'remove') await deleteWork(...args)
  sheet.close()
  if (cmd === 'copy') toast('已创建副本')
  await refresh()
}
async function run(cmd, w) {
  if (busy) return
  busy = true
  try {
    await perform(cmd, w)
  } catch (e) {
    if (sheet.open) $('dialog [role=alert]').textContent = e.message
    else toast(e.message)
    await refresh()
  } finally {
    busy = false
  }
}
let transferScript
async function openTransfer() {
  modal(
    '备份与迁移',
    '<p id="transferWait" role="status">正在打开本机作品库…</p>',
  )
  const anchor = $('#transferWait')
  try {
    if (!globalThis.FloraFoldTransfer) {
      transferScript ??= new Promise((resolve, reject) => {
        const s = document.createElement('script')
        s.src = './transfer.js?v=__TRANSFER_BUILD__'
        s.onload = () => (globalThis.FloraFoldTransfer ? resolve() : reject())
        s.onerror = reject
        document.head.append(s)
      })
      await transferScript
    }
    if (anchor.isConnected && sheet.open)
      globalThis.FloraFoldTransfer({
        sheet,
        modal,
        escape,
        svg,
        refresh: () => {
          filter = ''
          favorites = false
          route()
        },
      })
  } catch {
    transferScript = null
    anchor.textContent = '迁移工具尚未就绪，请检查离线资源或联网重试。'
  }
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('button')
  if (!el || busy) return
  const d = el.dataset
  if ('transfer' in d) return openTransfer()
  if (isAlbum() && album.handle(el)) return
  if (isRoom() && room.handle(el)) return
  if ('new' in d) create()
  if ('close' in d) sheet.close()
  if (d.start) {
    if (sheet.open) sheet.close()
    go(d.start, true, false, el.id === 'roomStudy')
  }
  if (d.turn) turn(+d.turn)
  if (d.shelf && el.getAttribute('aria-pressed') !== 'true') {
    const fresh = d.shelf === 'new'
    setShelf(fresh)
    try {
      history.replaceState(null, '', fresh ? '#new-vases' : '#home')
    } catch {}
  }
  if (d.filter) {
    favorites = d.filter === 'star'
    display()
  }
  if (d.more) manage(cards.find((w) => w.id === d.more))
  if (d.star)
    run(
      'star',
      cards.find((w) => w.id === d.star),
    )
  if (d.op) run(d.op, active)
})
window.addEventListener('hashchange', route)
window.addEventListener('storage', (e) => {
  if (
    !sheet.open &&
    (e.key === migrationSignal ||
      (isRoom() && [sceneryKey, roomKey, null].includes(e.key)))
  )
    refresh()
})
window.addEventListener('pageshow', (e) => {
  if (e.persisted) refresh()
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !sheet.open) refresh()
})
route()
