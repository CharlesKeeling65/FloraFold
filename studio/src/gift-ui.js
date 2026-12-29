import { linkPanel, mountLinks } from './gift-links.js'
import { envelopePlates } from './envelope.js'
import {
  papers,
  initialLetter,
  frontPrint,
  backPrint,
  printPair,
  photo,
  nearest,
  choose,
} from './gift-print.js'
import {
  stageStyle,
  stageMarkup,
  icon,
  giftHTML,
  recordMovie,
  recorderType,
} from './gift-view.js'

const template = () => `
<div class="fg-layout">
  <div class="bar">
   <button id="leave">${icon('back')}<span>工作室</span></button>
   <div class="wordmark">花信 <i>FloraFold</i></div>
   <div class="right">
    <button id="look" aria-label="预览花礼">${icon('eye')}<span>预览</span></button>
    <button id="share" class="blue">${icon('share')}保存与分享</button>
   </div>
  </div>
  ${stageMarkup}
  <aside>
    <div id="edit">
    <h1>制作花礼</h1>
    <nav class="tabs">
    <button data-tab="front">卡面</button><button data-tab="macro">花朵特写</button><button data-tab="note">寄语</button>
    </nav>
    <section data-page="front">
     <label>花礼名称<input id="title" maxlength="16" placeholder="给这束花起个名字"></label>
     <h3>卡纸</h3>
     <div class="swatches">${papers.map((p, i) => `<button data-color="${i}"><i style="--color:${p.base};--edge:${p.foil}"></i><span>${p.name}</span></button>`).join('')}</div>
     <div class="seal-option"><label><input type="checkbox" id="envelope">加上信封和火漆</label><button id="trySeal">试拆</button></div>
     <h3>照片背景</h3>
     <div class="tabs"><button data-plain="0">融入卡纸</button><button data-plain="1">保留原片</button></div>
     <label>镭射光泽 <output id="percent"></output>
      <input id="power" type="range" min="0" max="100" step="1">
     </label>
     <button class="next" data-go="macro">选择背面特写 <span>→</span></button>
    </section>
    <section data-page="macro" hidden>
      <p>点照片中的花朵，重新对焦拍摄。</p>
      <div class="picker">
       <img draggable="false" alt="点选花朵拍摄特写"><i></i>
      </div>
      <label><span id="targetLabel">特写主体</span><select id="target"></select></label>
      <label>放大倍率 <output id="times"></output>
       <input type="range" id="zoom" min="1.4" max="6" step="0.1">
      </label>
      <button class="next" data-go="note">写下寄语 <span>→</span></button>
    </section>
    <section data-page="note" hidden>
     <div class="seal-option"><label><input type="checkbox" id="localNote">在此浏览器保留花礼与寄语草稿</label></div>
     <label>送给<input id="to" maxlength="16" placeholder="对方的称呼"></label>
     <label>寄语 <output id="count"></output>
      <textarea id="text" maxlength="96" rows="5" placeholder="挑这束花的时候，我想起了…"></textarea>
     </label>
     <div class="ideas"><button data-note="0">生日</button><button data-note="1">想念</button><button data-note="2">感谢</button></div>
     <label>署名<input id="from" maxlength="16" placeholder="你的名字"></label>
     <button class="next" data-go="save">保存与分享 <span>→</span></button>
    </section>
    </div>
    <section id="save" hidden>
     <button id="return">${icon('back')}继续编辑</button>
     <h1>送出花信</h1>
     ${linkPanel()}
     <div class="files">
      <button data-out="html">${icon('card')}<span>互动闪卡<small>HTML · 用浏览器打开，可拖动和翻面</small></span>${icon('save')}</button>
      <button data-out="video">${icon('film')}<span>花信短片<small id="format"></small></span>${icon('save')}</button>
      <button data-out="pair">${icon('image')}<span>双面合图<small>PNG · 2640 × 2000</small></span>${icon('save')}</button>
      <button data-out="system" hidden>${icon('share')}<span>分享双面合图<small>选择应用和收件人</small></span></button>
     </div>
     <button id="abort" hidden>取消录制</button>
     <p>互动文件内含卡片和寄语，请发给信任的人。聊天应用若无法预览网页文件，可改发短片或合图。</p>
    </section>
    <div id="hint" role="status"></div>
  </aside>
  <button id="endPreview" hidden>${icon('back')}继续编辑</button>
  <div id="busy" role="status">正在冲印花束与特写…</div>
</div>`
const suggestions = [
  '祝你生日快乐。\n愿你新的一岁，有花也有远方。',
  '今天遇到一束很像你的花。\n想了想，还是送给你最好。',
  '谢谢你记得那些小事。\n今天的花，想先给你看。',
]
const saveBlob = (blob, name) => {
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
const pause = () =>
  new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  )
export function giftDraft(p, demo) {
  return initialLetter(p.scene, p.title, demo)
}
export function openGift(dialog, view, draft, autosave) {
  const proof = dialog.open ? dialog.querySelector('#modal img') : null
  const box = document.createElement('div')
  dialog.querySelector('#modal').replaceChildren(box)
  const root = box.attachShadow({ mode: 'open' })
  const $ = (s) => root.querySelector(s)
  const all = (s) => [...root.querySelectorAll(s)]
  dialog.classList.add('gift')
  root.innerHTML =
    '<style>' +
    stageStyle +
    document.getElementById('fg-css').textContent +
    '</style>' +
    template()
  const layout = $('.fg-layout')
  if (view.validPreview(proof)) $('#busy').prepend(proof)
  const player = globalThis.flowerLetter(layout)
  let card = {},
    macro,
    shot,
    subject,
    points = [],
    targetIndex = 0
  let closed = false,
    timer,
    revision = 0,
    pending = false,
    busy = false,
    record,
    tab = 'front',
    preview = false
  const report = (text = '', error = false) => {
    $('#hint').textContent = text
    $('#hint').classList.toggle('error', error)
  }
  const fields = ['title', 'to', 'text', 'from']
  function reflect() {
    layout.style.setProperty('--desk', papers[draft.paper].desk)
    for (const b of all('[data-color]'))
      b.setAttribute('aria-pressed', +b.dataset.color === draft.paper)
    for (const b of all('[data-plain]'))
      b.setAttribute('aria-pressed', Boolean(+b.dataset.plain) === draft.plain)
    $('#envelope').checked = draft.envelope
    $('#percent').textContent = Math.round(draft.power * 100) + '%'
    $('#times').textContent = draft.zoom.toFixed(1) + '×'
    $('#count').textContent = draft.text.length + ' / 96'
  }
  // Print the envelope lazily, never while the recipient is still typing.
  let wrap
  function prepareMail() {
    if (!draft.envelope) return
    if (wrap?.index !== draft.paper || wrap.name !== draft.to) {
      wrap = {
        index: draft.paper,
        name: draft.to,
        layers: envelopePlates(draft.paper, draft.to.trim()),
      }
    }
    card.wrap = wrap.layers
  }
  function render(side = 'all') {
    if (closed || !macro) return
    if (side === 'all' || side === 'front')
      Object.assign(card, frontPrint(draft, shot, subject, card.flowers))
    if (side === 'all' || side === 'back')
      Object.assign(
        card,
        backPrint(draft, macro, points[targetIndex], shot.width / shot.height),
      )
    Object.assign(card, {
      power: draft.power,
      desk: papers[draft.paper].desk,
      frontText: draft.title || '花信',
      backText:
        [draft.to, draft.text, draft.from].filter(Boolean).join('，') ||
        '花朵特写',
    })
    card.wrap = null
    player.set(card)
    reflect()
    report(
      card.valid ? '' : '文字或换行过多，请缩短寄语后再保存。',
      !card.valid,
    )
    lock()
  }
  function lock() {
    const bad = !card.valid || pending || busy
    for (const b of all('[data-out],#look,#share,[data-go=save]'))
      b.disabled = bad
    for (const b of all('#return,#leave')) b.disabled = busy
    $('#trySeal').disabled = !draft.envelope || bad
    if ($('#publish')) $('#mailbox').inert = busy
  }
  function page(key) {
    if (busy || !macro) return
    const saving = key === 'save'
    if (saving && (!card.valid || pending)) return
    if (saving) {
      refreshLinks()
      const format = type.includes('mp4') ? 'MP4' : 'WebM'
      $('#format').textContent =
        format +
        (draft.envelope ? ' · 拆封与翻面 · 约 12 秒' : ' · 翻面 · 约 10 秒')
    }
    $('#edit').hidden = saving
    $('#save').hidden = !saving
    $('#share').hidden = saving
    if (!saving) {
      tab = key
      for (const b of all('[data-tab]'))
        b.setAttribute('aria-pressed', b.dataset.tab === key)
      for (const pane of all('[data-page]'))
        pane.hidden = pane.dataset.page !== key
      player.flip(key !== 'front')
    }
    if (card.valid && !pending) report()
    $('aside').scrollTop = 0
  }
  function inspect(active) {
    preview = active
    if (active) {
      prepareMail()
      player.seal()
    } else player.flip(tab !== 'front')
    layout.classList.toggle('preview', active)
    $('#endPreview').hidden = !active
    ;(active ? $('#endPreview') : $('#look')).focus({ preventScroll: true })
  }
  function mark() {
    const pt = points[targetIndex]
    if (!pt) return
    $('#target').value = String(targetIndex)
    const cross = $('.picker i')
    cross.style.left = pt.u * 100 + '%'
    cross.style.top = pt.v * 100 + '%'
  }
  let lastGood
  function retake() {
    const pt = points[targetIndex]
    draft.focus = pt
    mark()
    const thisShot = ++revision
    clearTimeout(timer)
    pending = true
    lock()
    report('重新对焦中…')
    timer = setTimeout(async () => {
      if (closed) return
      try {
        const frame = await photo(view.giftMacro(pt, draft.zoom))
        if (thisShot !== revision || closed) return
        macro = frame
        lastGood = { index: targetIndex, zoom: draft.zoom }
        pending = false
        render('back')
        if (tab === 'macro') player.flip(true)
      } catch {
        if (thisShot === revision) {
          pending = false
          targetIndex = lastGood.index
          draft.focus = points[targetIndex]
          draft.zoom = lastGood.zoom
          $('#zoom').value = draft.zoom
          mark()
          reflect()
          lock()
          report('特写拍摄失败，已保留上次的照片。', true)
        }
      }
    }, 140)
  }
  for (const field of fields) {
    const input = $('#' + field)
    input.value = draft[field]
    input.oninput = () => {
      draft[field] = input.value
      render(field === 'title' ? 'front' : 'back')
      player.flip(field !== 'title')
    }
  }
  for (const b of all('[data-note]'))
    b.onclick = () => {
      if (draft.text.trim() && !confirm('用这句示例替换当前寄语？')) return
      $('#text').value = suggestions[+b.dataset.note]
      $('#text').oninput()
    }
  for (const b of all('[data-tab],[data-go]'))
    b.onclick = () => page(b.dataset.tab || b.dataset.go)
  for (const b of all('[data-color]'))
    b.onclick = () => {
      draft.paper = +b.dataset.color
      render()
    }
  for (const b of all('[data-plain]'))
    b.onclick = () => {
      draft.plain = !!+b.dataset.plain
      player.flip(false)
      render('front')
    }
  $('#power').value = Math.round(100 * draft.power)
  $('#power').oninput = (e) => {
    draft.power = e.target.valueAsNumber / 100
    render('light')
  }
  $('#zoom').value = draft.zoom
  $('#zoom').oninput = (e) => {
    draft.zoom = e.target.valueAsNumber
    reflect()
    retake()
  }
  $('#target').onchange = (e) => {
    targetIndex = +e.target.value
    retake()
  }
  $('.picker').onclick = (e) => {
    if (!points.length) return
    const r = $('.picker img').getBoundingClientRect()
    targetIndex = points.indexOf(
      nearest(
        points,
        (e.clientX - r.x) / r.width,
        (e.clientY - r.y) / r.height,
        r.width / r.height,
      ),
    )
    retake()
  }
  $('#envelope').onchange = (e) => {
    draft.envelope = e.target.checked
    render('light')
  }
  $('#trySeal').onclick = $('#look').onclick = () => inspect(true)
  $('#endPreview').onclick = () => inspect(false)
  $('#share').onclick = () => page('save')
  $('#return').onclick = () => page(tab)
  const keep = $('#localNote')
  keep.checked = !!autosave?.keep
  keep.onchange = () => autosave?.update(keep.checked)
  const edited = (event) => {
    if (event.target !== keep && keep.checked) autosave?.update(true)
  }
  for (const event of ['click', 'input', 'change'])
    $('#edit').addEventListener(event, edited)
  $('#leave').onclick = () => dialog.close()
  $('#abort').onclick = () => record?.abort()
  const refreshLinks = mountLinks({
    root,
    prepare: () => {
      prepareMail()
      return card
    },
    lock: (active) => {
      busy = active
      lock()
    },
  })
  const type = recorderType()

  $('[data-out=video]').hidden = !type || !player.dynamic
  let fileSharing = false
  try {
    fileSharing =
      navigator.canShare &&
      navigator.share &&
      navigator.canShare({
        files: [new File(['a'], '花信.png', { type: 'image/png' })],
      })
  } catch {}
  $('[data-out=system]').hidden = !fileSharing
  for (const b of all('[data-out]'))
    b.onclick = async () => {
      if (busy || pending || !card.valid) return
      const name = (draft.title.trim() || '花信').replace(
        /[^a-z0-9\u3400-\u9fff._-]/gi,
        '_',
      )
      const kind = b.dataset.out
      busy = true
      lock()
      try {
        let ext, blob
        report('正在准备文件…')
        if (kind === 'html' || kind === 'video') prepareMail()
        if (kind === 'html') {
          await pause()
          if (closed) return
          blob = new Blob([giftHTML(card)], { type: 'text/html;charset=utf-8' })
          ext = 'html'
        } else if (kind === 'video') {
          record = new AbortController()
          $('#abort').hidden = false
          $('#abort').scrollIntoView({ block: 'nearest' })
          blob = await recordMovie(player, card, record.signal, (n) =>
            report('录制中 ' + n + '% · 请保持页面可见'),
          )
          ext = blob.type.split('/')[1]
        } else {
          blob = await new Promise((resolve) => printPair(card).toBlob(resolve))
          if (!blob) throw Error('未生成合图')
          ext = 'png'
          if (kind === 'system') {
            await navigator.share({
              files: [new File([blob], name + '.png', { type: 'image/png' })],
            })
            return report('已完成系统分享')
          }
        }
        if (closed) return
        if (globalThis.FloraFoldExport)
          await globalThis.FloraFoldExport(blob, ext, name)
        else saveBlob(blob, name + '.' + ext)
        report(
          '已生成 ' +
            ext.toUpperCase() +
            ' · ' +
            (blob.size / 1048576).toFixed(2) +
            ' MB',
        )
      } catch (e) {
        if (e.name === 'AbortError' || record?.signal.aborted) report('已取消')
        else report('生成失败。请保持页面可见，或改用另一种格式。', true)
      } finally {
        busy = false
        record?.abort()
        record = null
        $('#abort').hidden = true
        lock()
      }
    }
  const events = new AbortController()
  // Native dialog dismissal restores focus to the control used to open it.

  dialog.addEventListener(
    'cancel',
    (e) => {
      if (preview) {
        e.preventDefault()
        inspect(false)
      } else if (busy) {
        e.preventDefault()
        record?.abort()
      }
    },
    { signal: events.signal },
  )
  dialog.addEventListener(
    'close',
    () => {
      if (dialog.open) return
      closed = true
      events.abort()
      clearTimeout(timer)
      record?.abort()
      player.destroy()
      dialog.classList.remove('gift')
      box.remove()
    },
    { signal: events.signal },
  )
  reflect()
  if (!dialog.open) dialog.showModal()
  async function init() {
    $('aside').inert = true
    lock()
    await pause()
    if (closed) return
    const frames = view.giftFrames(proof, draft.zoom, (visible) => {
      const f = draft.focus
      const same =
        f && visible.filter((q) => q.id === f.id && q.type === f.type)
      return same?.length ? nearest(same, f.u, f.v, 1) : choose(visible, draft)
    })
    points = frames.points
    const { pt, url } = frames
    targetIndex = points.indexOf(pt)
    lastGood = { index: targetIndex, zoom: draft.zoom }
    for (const [i, q] of points.entries()) {
      $('#target').append(
        new Option(
          (q.tracked ? '当前焦点 · ' : '') +
            q.name +
            '  #' +
            q.id +
            ' · ' +
            q.depth.toFixed(1) +
            ' cm',
          String(i),
        ),
      )
    }
    ;[shot, subject, macro] = await Promise.all([
      photo(url),
      photo(frames.subject),
      photo(frames.macro),
    ])
    if (closed) return
    proof?.remove()
    $('.picker img').src = url
    $('.picker').style.aspectRatio = String(shot.width / shot.height)
    mark()
    render()
    page('front')
    $('#busy').hidden = true
    $('aside').inert = false
    layout.dataset.ready = 'true'
    // The next Tab enters the player without outlining the entire card on launch.
  }
  init().catch((e) => {
    if (closed) return
    $('#busy').textContent = e.message.startsWith('画面内')
      ? e.message
      : '未能生成花礼，请返回工作室重试。'
    $('#busy').append($('#leave'))
  })
}
