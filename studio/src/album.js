import {
  albumFor,
  portraitsFor,
  listWorks,
  copyMoment,
  deleteMoment,
  editMoment,
  recordMoment,
  setCreationDay,
} from './works.js'
import {
  dateInput,
  journalFields,
  bindJournal,
  readJournal,
  moodMark,
} from './journal.js'
import { go } from './navigation.js'

const route = /^#album(?:-([a-f0-9]{32}))?$/
export const isAlbum = () => route.test(location.hash)
const prettyDay = (day, short = false) => {
  if (!day) return short ? '待补日期' : '创作日期待补'
  const [year, month, date] = day.split('-')
  return (
    (short ? '' : year + ' 年 ') + Number(month) + ' 月 ' + Number(date) + ' 日'
  )
}
const perPage = 8

export function createAlbum({
  main,
  sheet,
  modal,
  toast,
  icon,
  svg,
  cover,
  escape,
  nameOf,
}) {
  const $ = (q) => main.querySelector(q)
  let id,
    card,
    rows = [],
    index = 0,
    compare = false,
    busy = false,
    token = 0
  const back = svg('M15 5 8 12l7 7')
  const bookmark = svg(
    'M4 5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0 0 4h14M4 5v15m5-17v15m3-11h5',
  )
  const pair = svg('M4 4h6v16H4zM14 4h6v16h-6z')
  const title = (label) =>
    `<div class="album-title"><h1>${label}</h1><a class="link" href="#works">我的作品 ${svg('M9 5l7 7-7 7')}</a></div>`
  const all = `<a href="#album" class="link album-back">${back} 全部相册</a>`
  function leave() {
    token++
    id = null
    card = null
    rows = []
    index = 0
    compare = false
  }
  function fail(e) {
    main.innerHTML =
      title('成长相册') +
      `<div class="empty">${bookmark}<h2>${e.code === 'missing' ? '作品已移除' : '暂时无法查看记录'}</h2><p>${escape(e.message)}</p>${all}</div>`
  }
  function shelf(cards) {
    const works = cards.filter(
      (w) => (w.count || w.entries) && /^[a-f0-9]{32}$/.test(w.id),
    )
    works.sort(
      (a, b) => (b.lastEntry || b.updated) - (a.lastEntry || a.updated),
    )
    main.innerHTML =
      title('成长相册') +
      '<div class="library-safe"><span class="note">记录只在本机</span><button class="link" data-transfer>备份与迁移 ' +
      svg('M9 5l7 7-7 7') +
      '</button></div>' +
      (works.length
        ? `<p class="note">按最近记录排列。打开一束花，看看它的变化。</p>
     <div class="albums">${works
       .map(
         (w) => `<a class="album-book" href="#album-${w.id}">
        <div class="album-art">${cover(w)}</div>
        <b>${nameOf(w)}</b>
        <small>${w.createdDay ? escape(prettyDay(w.createdDay)) : '待补创作日期'} · ${Number(w.entries) || 0} 次记录</small>
     </a>`,
       )
       .join('')}</div>`
        : `<div class="empty">${bookmark}<h2>留住第一束花</h2>
       <p>保存一束花，再做些改变。每次更新后，都能在这里并排回看两次的构图。</p>
       <button data-start="lotus" class="primary">从《荷风》开始</button>
       <a href="#room" class="link">去花房看看</a></div>`)
  }
  function photo(row, shots, caption, n) {
    const art = shots[row.number]
      ? cover({ ...row, cover: shots[row.number] })
      : '<span class="no-shot">暂无封面</span>'
    const crossYear =
      compare &&
      rows.at(-1)?.day?.slice(0, 4) !==
        rows[index === rows.length - 1 ? 0 : index]?.day?.slice(0, 4)
    const when =
      crossYear && row.day
        ? row.day.replaceAll('-', '.')
        : prettyDay(row.day, true)
    return `<figure${compare && index === n ? ' class="current"' : ''}><div class="album-art">${art}</div><figcaption>${caption}　${escape(when)}${crossYear ? '' : ' · ' + Number(row.count) + ' 枝'}</figcaption></figure>`
  }
  function detail() {
    main.innerHTML = `<article class="album">
    ${all}
    <div class="album-title">
      <div><h1>${nameOf(card)}</h1>
       <div class="note created"><button data-album="birth" aria-label="修改创作日期，${escape(prettyDay(card.createdDay))}">${card.createdDay ? '创作于 ' + escape(prettyDay(card.createdDay)) : '补填创作日期'} ${svg('M9 6l6 6-6 6')}</button><span>${rows.length} 次记录</span></div></div>
      <button data-start="work-${id}" class="primary">继续创作</button>
    </div>
    <div id="albumBody" aria-live="polite"></div>
    <div id="albumTimeline"></div>
    <div class="library-safe album-foot"><span class="note">单件工程不含成长记录</span><button class="link" data-transfer>备份与迁移 ${svg('M9 6l6 6-6 6')}</button></div>
   </article>`
  }
  async function paint() {
    const current = ++token
    const row = rows[index]
    if (!row) {
      $('#albumBody').innerHTML =
        `<div class="album-page"><div class="album-art">${cover(card)}</div><div class="memory-info">
       <h2>还没有成长记录</h2>
       <p>${card.count ? '用当前构图留下第一张照片，也可以补记当时的心情。' : '在工作室插入花枝并保存，就能留下第一份记录。'}</p>
       ${card.count ? '<button class="primary" data-album="add">记下这一刻</button>' : ''}</div></div>`
      return
    }
    const reference = index === rows.length - 1 ? 0 : rows.length - 1
    const start = Math.floor(index / perPage) * perPage
    const range = rows.slice(start, start + perPage)
    const numbers = new Set(range.map((r) => r.number))
    if (compare) numbers.add(rows[reference].number)
    const shots = await portraitsFor(id, [...numbers])
    if (current !== token || !isAlbum()) return
    const first = reference > index ? reference : index
    const last = first === reference ? index : reference
    const label = (n) =>
      n === rows.length - 1
        ? '首次'
        : n === 0
          ? '最近'
          : '第 ' + (rows.length - n) + ' 次'
    $('#albumBody').innerHTML = `<div class="album-page">
      <div class="album-photo ${compare ? 'paired' : ''}">
      ${compare ? photo(rows[first], shots, label(first), first) + photo(rows[last], shots, label(last), last) : photo(row, shots, label(index))}
      ${rows.length > 1 ? `<button data-album="compare" aria-pressed="${compare}">${pair}${compare ? '结束对比' : reference === 0 ? '与最近对比' : '与首次对比'}</button>` : ''}
      </div>
      <section class="memory-info">
        <div class="entry-heading"><h2>${escape(prettyDay(row.day))}</h2><button data-album="edit" class="link">${row.note || row.mood ? '编辑记录' : '补记心情'}</button></div>
        ${row.mood ? moodMark(row.mood) : ''}
        ${row.note ? `<p class="memory-copy">${escape(row.note)}</p>` : '<p class="note">这一天，还没有写下随笔。</p>'}
        <div class="memory-actions">
          <button data-album="copy">${icon('copy')} 从这一版继续</button>
          <button data-album="remove" aria-label="删除这条记录">${icon('trash')}</button>
        </div>
      </section>
   </div>`
    const host = $('#albumTimeline')
    host.classList.toggle('paged', rows.length > perPage)
    host.innerHTML = `<div class="history-heading"><h2>每次创作</h2>
     ${card.count ? '<button data-album="add" class="link">记下这一刻</button>' : ''}
     ${
       rows.length > perPage
         ? `<button data-select="${Math.max(0, start - 1)}" ${start === 0 ? 'disabled' : ''}>较新</button>
     <button data-select="${start + perPage}" ${start + perPage >= rows.length ? 'disabled' : ''}>较早</button>`
         : ''
     }</div>
    <div class="history-list" role="group" aria-label="切换创作记录">${range
      .map(
        (
          r,
          n,
        ) => `<button data-select="${start + n}" aria-pressed="${start + n === index}">
       <span class="album-art">${shots[r.number] ? cover({ ...r, cover: shots[r.number] }) : icon('flower')}</span>
       <b>${escape(prettyDay(r.day, true))}</b><small>${Number(r.count)} 枝${r.mood ? ' · ' + escape(r.mood) : ''}</small>
    </button>`,
      )
      .join('')}</div>`
    const active = host.querySelector('button[aria-pressed=true]')
    if (active) {
      const rail = active.parentElement
      rail.scrollLeft =
        active.offsetLeft -
        rail.offsetLeft -
        rail.clientWidth / 2 +
        active.clientWidth / 2
    }
  }
  async function refresh(focus) {
    if (!isAlbum() || sheet.open) return
    id = route.exec(location.hash)[1]
    const current = ++token
    try {
      if (!id) {
        const family = await listWorks()
        if (current === token) shelf(family)
        return
      }
      const highlight = focus ?? rows[index]?.number
      const data = await albumFor(id)
      if (current !== token) return
      card = data.card
      rows = data.rows
      index = Math.max(
        0,
        rows.findIndex((r) => r.number === highlight),
      )
      compare = compare && rows.length > 1
      detail()
      await paint()
    } catch (e) {
      if (isAlbum() && id === route.exec(location.hash)[1]) fail(e)
    }
  }
  function open() {
    main.innerHTML = title('成长相册')
  }
  function ask(command) {
    const row = rows[index]
    if (command === 'birth') {
      const first = rows.find((r) => r.origin)
      modal(
        '修改创作日期',
        '<fieldset class="memory">' +
          dateInput(true) +
          '</fieldset><p>' +
          (first ? '会一并更新首次记录的日期。' : '只修改这束花的创作日期。') +
          '</p><button class="primary album-commit" data-confirm-album="birth">保存日期</button>',
      )
      bindJournal(sheet, { day: card.createdDay })
    } else if (command === 'copy')
      modal(
        '从这一版继续？',
        '<p>把当时的花束和机位另存为新作品。原作和记录都会保留，心情与随笔不复制。</p><button class="primary" data-confirm-album="copy">另存并打开</button><button data-close class="cancel">取消</button>',
      )
    else if (command === 'remove')
      modal(
        '删除这条记录？',
        '<p>将永久移除这一版的构图、心情和随笔。当前作品和其他记录都会保留。</p><button data-confirm-album="remove" class="danger">删除记录</button><button data-close class="cancel">取消</button>',
      )
    else {
      const add = command === 'add'
      modal(
        add ? '记下这一刻' : '编辑记录',
        journalFields(add ? !card.createdDay && !rows.length : row.origin) +
          `<button class="primary album-commit" data-confirm-album="${command}">保存记录</button>`,
      )
      bindJournal(sheet, add ? {} : row)
    }
  }
  async function commit(command) {
    if (busy || !sheet.open) return
    const row = rows[index],
      work = id
    const params = [id, row?.number, row?.edits]
    busy = true
    try {
      const note = ['edit', 'add', 'birth'].includes(command)
        ? readJournal(sheet)
        : null
      sheet.querySelectorAll('button').forEach((b) => (b.disabled = true))
      let focus
      if (command === 'copy') {
        const copy = await copyMoment(...params)
        if (isAlbum() && work === id) {
          sheet.close()
          go('work-' + copy.id)
        }
        return
      }
      if (command === 'birth') {
        const first = rows.find((r) => r.origin)
        if (first)
          await editMoment(id, first.number, first.edits, {
            ...first,
            day: note.day,
          })
        else await setCreationDay(id, card.createdDay || '', note.day)
      }
      if (command === 'remove') await deleteMoment(...params)
      if (command === 'edit') await editMoment(...params, note)
      if (command === 'add') focus = await recordMoment(id, card.revision, note)
      if (work !== id || !isAlbum()) return
      sheet.close()
      await refresh(focus)
      toast(
        command === 'remove'
          ? '已删除记录，作品仍保留'
          : command === 'birth'
            ? '创作日期已更新'
            : '记录已保存',
      )
    } catch (e) {
      if (sheet.open) {
        sheet.querySelector('[role=alert]').textContent = e.message
        sheet.querySelectorAll('button').forEach((b) => (b.disabled = false))
      } else toast(e.message)
    } finally {
      busy = false
    }
  }
  function handle(el) {
    if (busy) return true
    const { album, select, confirmAlbum } = el.dataset
    if (confirmAlbum) commit(confirmAlbum)
    else if (select !== undefined || album === 'compare') {
      if (album === 'compare') compare = !compare
      else if (rows[Number(select)]) index = Number(select)
      const saved = el.matches(':focus-visible')
      paint()
        .then(() => {
          if (saved)
            $(
              album
                ? '[data-album=compare]'
                : 'button[data-select][aria-pressed=true]',
            )?.focus({ preventScroll: true })
        })
        .catch((e) => toast(e.message))
    } else if (album) ask(album)
    else return false
    return true
  }
  return { open, refresh, leave, handle }
}
