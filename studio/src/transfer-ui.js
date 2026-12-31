import css from './transfer.css'
import { getCards, newWorkId, localDay } from './works.js'
import {
  librarySize,
  sameLayout,
  readLibrary,
  planRestore,
  applyRestore,
} from './transfer-store.js'
import { hasEncryption, inspectFile } from './transfer-codec.js'
import { createArchive, readArchive, totals } from './transfer-data.js'
import { roomPhotos, resolveRoom } from './room.js'
import { interiors, seasons, calendarSeason } from './scenery.js'
import { windowScene } from './windows.js'

const bytes = (n) =>
  n < 1024 * 1024
    ? Math.ceil(n / 1024) + ' KB'
    : (n / 1048576).toFixed(1) + ' MiB'
const numbers = ({ works, entries }) =>
  works + ' 件作品 · ' + entries + ' 条记录'
const displayDay = (t) =>
  new Date(t).toLocaleString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
const lamp = { day: '晴日', dusk: '黄昏', night: '入夜' }
const scene = ({ room, windows }) => {
  const season = windows.season === 'auto' ? '随季' : seasons[windows.season]
  return (
    (windows.style === 'plaster' ? '' : season + ' · ') +
    interiors[windows.style] +
    ' · ' +
    lamp[room.light]
  )
}
const stock = { lotus: '荷风', 'coral-vase': '珊瑚枝', 'freckle-vase': '绛雨' }
const glyphs = {
  send: 'M12 15V3m-5 5 5-5 5 5M5 12H3v8c0 1 .8 1 2 1h14q2 0 2-1v-8h-2',
  load: 'M4 19V6a2 2 0 0 1 2-2h4l2 3h7a2 2 0 0 1 2 2v10q0 1-2 1H6q-2 0-2-1M12 10v7m-3-3 3 3 3-3',
  arrow: 'M9 6l6 6-6 6',
  lock: 'M6 10h12q1 0 1 2v8H5v-8q0-2 1-2m2 0V7a4 4 0 0 1 8 0v3m-4 4v2',
  check: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M8 12l3 3 5-6',
}
const style = document.createElement('style')
style.textContent = css
document.head.append(style)

// This module is loaded only when the owner opens “备份与迁移”. Keep every
// selected file, decoded library, URL and password scoped to this one sheet.
globalThis.FloraFoldTransfer = function transfer({
  sheet,
  modal,
  escape,
  svg,
  refresh,
}) {
  let active = true,
    writing = false,
    url,
    controller,
    info
  const $ = (selector) => sheet.querySelector(selector)
  const on = (q, fn) => ($(q).onclick = fn)
  const icon = (name) => svg(glyphs[name])
  const next = (label, action = 'next') =>
    '<button class="primary" data-move="' + action + '">' + label + '</button>'
  const back =
    '<button class="link migration-back" data-move="back">返回</button>'
  function release() {
    controller?.abort()
    controller = null
    if (url) {
      const old = url
      setTimeout(() => URL.revokeObjectURL(old), 5000)
      url = null
    }
  }
  const prevent = (e) => {
    if (writing) e.preventDefault()
  }
  sheet.addEventListener('cancel', prevent)
  sheet.classList.add('moving')
  sheet.addEventListener(
    'close',
    () => {
      active = false
      release()
      sheet.removeEventListener('cancel', prevent)
      sheet.classList.remove('moving')
    },
    { once: true },
  )
  const here = () => active && sheet.open
  function draw(title, body, previous) {
    if (!here()) return
    modal(
      title,
      '<div class="migration">' + body + (previous ? back : '') + '</div>',
    )
    sheet.scrollTop = 0
    $('[data-close]').disabled = writing
    if (previous) on('[data-move=back]', previous)
    $('#sheetTitle').tabIndex = -1
    $('#sheetTitle').focus({ preventScroll: true })
  }
  function message(text) {
    if (here()) {
      const field = $('[role=alert]')
      field.textContent = text
      field.scrollIntoView({ block: 'nearest' })
    }
  }
  function failed(error, previous = start) {
    if (!here() || error.name === 'AbortError') return
    const msg =
      error.code === 'conflict'
        ? '预览后本机库已有改动。请重新选择文件，核对最新的合并结果。'
        : error.code === 'quota'
          ? '本机空间不足。已取消整次恢复，请释放空间后重试。'
          : error.name === 'Error'
            ? error.message
            : '无法完成操作。请检查文件、存储权限和可用空间。'
    draw(
      '未完成',
      '<p role="status">' + escape(msg) + '</p>' + next('返回', 'return'),
    )
    on('[data-move=return]', previous)
  }
  function busy(title, hint, cancellable = true) {
    controller = new AbortController()
    draw(
      title,
      '<p>' +
        hint +
        '</p><progress aria-label="处理进度"></progress><p id="movingProgress" role="status"></p>' +
        (cancellable
          ? '<button class="link" data-move="cancel">取消</button>'
          : ''),
    )
    const signal = controller.signal
    if (cancellable) on('[data-move=cancel]', start)
    return {
      signal,
      progress(i, count) {
        if (!here() || signal.aborted) return
        const bar = $('progress')
        if (bar) {
          bar.max = count
          bar.value = i
          $('#movingProgress').textContent = Math.round((100 * i) / count) + '%'
        }
      },
    }
  }
  function sill(layout, cards) {
    const slots = layout.room.slots
    const { style, season } = layout.windows
    const view = season === 'auto' ? calendarSeason() : season
    const background = style === 'plaster' ? '' : 'season-' + view + '.webp'
    const photo = (file) =>
      globalThis.FloraFoldWindows?.[file] || './gallery/' + file
    const bg = background
      ? ' style="background-image:url(&quot;' + photo(background) + '&quot;)"'
      : ''
    return (
      '<div class="transfer-sill" data-light="' +
      layout.room.light +
      '" data-season="' +
      view +
      '" data-interior="' +
      style +
      '">' +
      windowScene(bg) +
      slots
        .map((key) => {
          const card = cards.find((w) => w.id === key)
          const src = Object.hasOwn(roomPhotos, key)
            ? photo(roomPhotos[key])
            : card?.cover
          const alt = escape(card?.title || stock[key] || '空位')
          return src &&
            (!card ||
              /^data:image\/(?:png|webp|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(
                src,
              ))
            ? '<img src="' + src + '" alt="' + alt + '">'
            : '<span>' + (card ? alt : '') + '</span>'
        })
        .join('') +
      '</div><div class="transfer-caption">' +
      scene(layout) +
      '</div>'
    )
  }
  function option(id, title, note) {
    return (
      '<button class="move-option" data-move="' +
      id +
      '">' +
      icon(id) +
      '<span><b>' +
      title +
      '</b><small>' +
      note +
      '</small></span>' +
      icon('arrow') +
      '</button>'
    )
  }
  async function start() {
    if (!here()) return
    release()
    try {
      draw('备份与迁移', '<p role="status">正在查看本机作品…</p>')
      info = await librarySize()
      const cards = await getCards(info.layout.room.slots)
      if (!here()) return
      info.layout.room = resolveRoom(info.layout.room, cards)
      draw(
        '备份与迁移',
        sill(info.layout, cards) +
          '<h3>' +
          numbers(info) +
          '</h3>' +
          '<div class="move-options">' +
          option('send', '导出整库备份', '含收藏、花房布置、历史版本与心情') +
          option('load', '从文件恢复', '先核对内容，再选择如何合并') +
          '</div>' +
          '<p class="transfer-tip">把备份文件送到另一台设备，在同一入口恢复。全程可离线，不包含自动草稿、花信和邮票。</p>' +
          '<input type="file" id="libraryFile" aria-label="选择整库备份" hidden>',
      )
      on('[data-move=send]', configure)
      on('[data-move=load]', () => $('#libraryFile').click())
      $('#libraryFile').onchange = (event) => {
        const file = event.target.files[0]
        event.target.value = ''
        if (file) selected(file)
      }
    } catch (e) {
      failed(e)
    }
  }
  const password = (id, label) =>
    '<label class="move-field">' +
    label +
    '<input type="password" id="' +
    id +
    '" autocomplete="new-password" autocapitalize="none" spellcheck="false" maxlength="256"></label>'
  function configure() {
    const secure = hasEncryption()
    draw(
      '导出整库备份',
      '<p>' +
        numbers(info) +
        '，含创作日期、心情和随笔。</p>' +
        '<label class="move-check">' +
        icon('lock') +
        '使用密码加密<input type="checkbox" id="lockFile" ' +
        (secure ? 'checked' : 'disabled') +
        '></label>' +
        '<div id="protected">' +
        password('newPassword', '设置密码 · 至少 8 位') +
        password('repeatPassword', '再次输入密码') +
        '<p>请单独保管密码。密码不会上传，忘记后无法找回。</p></div>' +
        '<div id="plain" hidden><p>' +
        (secure ? '' : '此环境暂不支持加密。') +
        '未加密文件可被获得它的人读取。只在自己信任的设备之间传送。</p>' +
        '<label class="move-opt"><input type="checkbox" id="acceptPlain">我了解文件会包含私人记录</label></div>' +
        next('生成备份', 'create'),
      start,
    )
    const update = () => {
      const enabled = $('#lockFile').checked
      $('#plain').hidden = enabled
      $('#protected').hidden = !enabled
      $('#acceptPlain').checked = false
      $('[role=alert]').textContent = ''
    }
    $('#lockFile').onchange = update
    update()
    on('[data-move=create]', async () => {
      let secret = null
      if ($('#lockFile').checked) {
        secret = $('#newPassword').value
        if (secret.trim().length < 8)
          return message('请设置至少 8 位的备份密码。')
        if (secret !== $('#repeatPassword').value)
          return message('两次输入的密码不一致。')
      } else if (!$('#acceptPlain').checked)
        return message('请确认已了解未加密文件的保存风险。')
      const settings = busy('生成备份', '正在打包作品、相册和花房布置…')
      try {
        const data = await readLibrary({
          signal: settings.signal,
          exporting: true,
        })
        if (settings.signal.aborted) return
        const file = await createArchive(data, {
          ...settings,
          password: secret,
        })
        if (!here() || settings.signal.aborted) return
        ready(file, totals(data.items), secret !== null)
      } catch (e) {
        if (!settings.signal.aborted) failed(e)
      } finally {
        secret = null
      }
    })
  }
  function ready(file, counts, encrypted) {
    const title =
      'FloraFold_' +
      localDay().replaceAll('-', '') +
      '_' +
      newWorkId().slice(0, 6)
    const native = !!globalThis.FloraFoldExport
    draw(
      '备份已生成',
      '<p>' +
        numbers(counts) +
        '</p><div class="transfer-file">' +
        icon(encrypted ? 'lock' : 'send') +
        '<b>' +
        title +
        '.florafold</b><small>' +
        (encrypted ? '已加密' : '未加密') +
        ' · ' +
        bytes(file.size) +
        '</small></div>' +
        '<p>请先保存到「文件」或下载目录，再把文件传到新设备。要检查文件，可重新选择它并停在预览页。</p>' +
        (native
          ? next('保存到文件', 'save')
          : '<a id="saveLibrary" class="primary">下载备份</a>') +
        '<button class="link" data-move="done">返回备份与迁移</button>',
    )
    on('[data-move=done]', start)
    if (native)
      on('[data-move=save]', async (e) => {
        const b = e.currentTarget
        b.disabled = true
        try {
          await globalThis.FloraFoldExport(file, 'florafold', title)
          b.textContent = '再次保存到文件'
        } catch {
          message('未能打开系统保存界面。请确认可用空间后重试。')
        } finally {
          b.disabled = false
        }
      })
    else {
      url = URL.createObjectURL(file)
      const a = $('#saveLibrary')
      a.download = title + '.florafold'
      a.href = url
      a.onclick = () => {
        a.textContent = '再次下载备份'
      }
    }
  }
  async function selected(file) {
    controller?.abort()
    const controller0 = new AbortController()
    controller = controller0
    try {
      if (/\.(flower|arrangement)\.json$/i.test(file.name))
        return message('这是单件工程或配方，请用「我的作品」右上角的「导入」。')
      const { encrypted } = await inspectFile(file)
      if (!here() || controller0.signal.aborted) return
      draw(
        '检查备份',
        '<div class="transfer-file">' +
          icon(encrypted ? 'lock' : 'load') +
          '<b>' +
          escape(file.name) +
          '</b><small>' +
          (encrypted ? '已加密' : '未加密') +
          ' · ' +
          bytes(file.size) +
          '</small></div>' +
          (encrypted
            ? password('unlock', '备份密码')
            : '<p>这份文件未加密，请只恢复你信任的来源。</p>') +
          '<p>预览只读取文件，确认前不会更改本机作品。</p>' +
          next('查看备份', 'open'),
        start,
      )
      on('[data-move=open]', async () => {
        let secret = $('#unlock')?.value
        if (encrypted && !secret) return message('请输入备份密码。')
        const settings = busy('正在核对', '检查每件作品和历史版本…')
        settings.sizes = new WeakMap()
        try {
          const incoming = await readArchive(file, {
            ...settings,
            password: secret,
          })
          if (!here() || settings.signal.aborted) return
          const local = await readLibrary(settings)
          if (!here() || settings.signal.aborted) return
          preview(local, incoming, settings.sizes)
        } catch (e) {
          if (!here() || settings.signal.aborted) return
          if (encrypted && e.message.includes('密码')) {
            await selected(file)
            message(e.message)
          } else failed(e)
        } finally {
          secret = null
        }
      })
      if (encrypted)
        $('#unlock').onkeydown = (e) => {
          if (e.key === 'Enter' && !e.isComposing) $('[data-move=open]').click()
        }
    } catch (e) {
      if (here() && !controller0.signal.aborted)
        message(
          e.name === 'Error' ? e.message : '无法读取文件，请先保存到本机。',
        )
    }
  }
  function preview(local, incoming, sizes) {
    const localCount = totals(local.items)
    const { room, windows } = local.layout
    const fresh =
      !localCount.works &&
      windows.style === 'veil' &&
      windows.season === 'auto' &&
      room.light === 'day' &&
      room.slots.join(',') === 'coral-vase,lotus,freckle-vase'
    let useLayout = fresh,
      replace = false
    const nums = totals(incoming.items)
    const previewImage = sill(
      incoming.layout,
      incoming.items.map((i) => i.card),
    )
    function inventory() {
      const list = incoming.items
        .map((i) => i.card)
        .sort((a, b) => b.updated - a.updated)
      let end = 0
      draw(
        '备份里的作品',
        '<p>' +
          numbers(nums) +
          '。选择恢复方式前，可核对每件作品的创作日与记录数。</p>' +
          '<ul class="move-list"></ul><button data-move="more" class="link">查看更多</button>',
        review,
      )
      const more = $('[data-move=more]')
      function showNext() {
        const entries = list.slice(end, end + 12)
        end += entries.length
        $('.move-list').insertAdjacentHTML(
          'beforeend',
          entries
            .map(
              (w) =>
                '<li><div>' +
                escape(w.title || '未命名花束') +
                '<small>' +
                (w.createdDay || '创作日未记录') +
                (w.favorite ? ' · 已收藏' : '') +
                '</small></div>' +
                '<span>' +
                (w.entries || 0) +
                ' 条</span></li>',
            )
            .join(''),
        )
        more.hidden = end >= list.length
      }
      more.onclick = showNext
      showNext()
    }
    function review() {
      const plan = planRestore(local, incoming, { useLayout, replace, sizes })
      const equality =
        sameLayout(local.layout, incoming.layout) && !plan.conflicts
      const confirmDelete = plan.remove.length > 0
      const unchanged =
        !plan.append.length && !plan.remove.length && !plan.changedLayout
      const control = localCount.works
        ? '<div class="move-toggle" role="group" aria-label="恢复方式">' +
          '<button id="mergeLibrary" aria-pressed="' +
          !replace +
          '">合并保留</button>' +
          '<button id="replaceLibrary" aria-pressed="' +
          replace +
          '">完整还原</button></div>'
        : ''
      draw(
        '恢复预览',
        previewImage +
          '<div class="move-lines"><b>备份</b><span>' +
          numbers(nums) +
          '</span><b>本机</b><span>' +
          numbers(localCount) +
          '</span></div>' +
          '<div class="move-archive"><small>' +
          displayDay(incoming.savedAt) +
          ' 备份</small>' +
          (nums.works
            ? '<button data-move="inventory">查看清单</button>'
            : '') +
          '</div>' +
          control +
          '<p class="restore-result" role="status">' +
          (plan.exceedsLimit
            ? '<strong>无法合并。本机内容没有改变。</strong>'
            : replace
              ? '本机将恢复到备份时的状态。' +
                (confirmDelete
                  ? '将移除 ' + plan.remove.length + ' 件本机作品及其相册。'
                  : '没有额外作品需要移除。')
              : (plan.append.length
                  ? '新增 ' + plan.append.length + ' 件作品。'
                  : '没有新作品。') +
                (plan.matches ? '跳过 ' + plan.matches + ' 件相同作品。' : '') +
                (plan.conflicts
                  ? '有 ' + plan.conflicts + ' 件内容不同，保留双方。'
                  : '不覆盖现有作品。')) +
          '</p>' +
          (!replace && !plan.exceedsLimit && plan.previews.length
            ? '<small>将分别保留「' +
              plan.previews.map(escape).join('」「') +
              '」' +
              (plan.conflicts > 3 ? '等' : '') +
              '。</small>'
            : '') +
          (!replace && !equality
            ? '<label class="move-opt"><input type="checkbox" id="useLayout" ' +
              (useLayout ? 'checked' : '') +
              '>采用备份中的花房布置</label>'
            : '') +
          '<div class="move-final">' +
          (plan.exceedsLimit ? '预计合计　' : '完成后　') +
          numbers(plan.result) +
          '</div>' +
          (plan.exceedsLimit
            ? '<p>合并后会超过' +
              (plan.result.works + plan.result.entries > 100000
                ? ' 10 万条记录'
                : ' 128 MiB') +
              ' 的上限，无法再次整库备份。请保留本机作品，在空白作品库中恢复这份文件。</p>'
            : unchanged
              ? '<p>已与所选内容一致，无需再次恢复。</p>' + next('完成', 'noop')
              : next(
                  confirmDelete
                    ? '核对将移除的作品'
                    : plan.replace
                      ? '确认还原'
                      : fresh
                        ? '恢复到这台设备'
                        : '确认合并',
                  'restore',
                )),
        start,
      )
      if (nums.works) on('[data-move=inventory]', inventory)
      if (control) {
        on('#mergeLibrary', () => {
          replace = false
          review()
        })
        on('#replaceLibrary', () => {
          replace = true
          review()
        })
      }
      if ($('#useLayout'))
        $('#useLayout').onchange = (e) => {
          useLayout = e.target.checked
          review()
          $('#useLayout')?.focus({ preventScroll: true })
        }
      if (plan.exceedsLimit) return
      if (unchanged) on('[data-move=noop]', () => sheet.close())
      else
        on('[data-move=restore]', () => {
          if (confirmDelete) return warn(plan)
          restore(plan)
        })
    }
    function warn(plan) {
      const removed = new Set(plan.remove)
      const items = local.items.filter((i) => removed.has(i.card.id))
      const n = totals(items)
      draw(
        '完整还原前确认',
        '<p>将永久移除本机的 ' +
          n.works +
          ' 件作品和 ' +
          n.entries +
          ' 条记录，并采用备份中的花房布置。请先单独备份当前作品库。</p>' +
          '<ul class="move-remove">' +
          items
            .map(
              (i) =>
                '<li>' +
                escape(i.card.title || '未命名花束') +
                ' · ' +
                i.history.length +
                ' 条</li>',
            )
            .join('') +
          '</ul>' +
          '<label class="move-field">输入「还原」确认<input id="typeRestore" autocomplete="off" maxlength="4"></label>' +
          '<button class="move-danger" disabled data-move="replace">移除并还原</button>',
        review,
      )
      const button = $('[data-move=replace]')
      $('#typeRestore').oninput = (e) => {
        button.disabled = e.target.value !== '还原'
      }
      button.onclick = () => {
        if ($('#typeRestore').value === '还原') restore(plan)
      }
    }
    review()
  }
  async function restore(plan) {
    writing = true
    const status = busy(
      '正在恢复',
      '请保持当前窗口打开，正在保存作品与花房。',
      false,
    )
    try {
      await applyRestore(plan, status)
      writing = false
      if (!here()) return
      draw(
        '恢复完成',
        '<div class="move-success">' +
          icon('check') +
          '<h3>' +
          numbers(plan.result) +
          '</h3></div>' +
          '<p>' +
          (plan.changedLayout ? '花房已按备份布置。' : '已保留当前花房布置。') +
          (plan.matches
            ? '相同的 ' + plan.matches + ' 件作品没有重复导入。'
            : '') +
          '</p>' +
          next('看看花房', 'room') +
          (plan.focus
            ? '<button class="link" data-move="album">翻开成长相册</button>'
            : '') +
          '<button class="link" data-move="library">返回我的作品</button>',
      )
      const leave = (target) => {
        sheet.close()
        location.hash = target
      }
      on('[data-move=room]', () => leave('room'))
      if (plan.focus)
        on('[data-move=album]', () => leave('album-' + plan.focus))
      on('[data-move=library]', () => leave('works'))
      sheet.addEventListener('close', refresh, { once: true })
    } catch (e) {
      writing = false
      failed(e)
    }
  }
  start()
}
