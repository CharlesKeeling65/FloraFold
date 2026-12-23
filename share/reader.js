import {
  readHeader,
  dimensions,
  transparent,
  maxBytes,
  coverKeys,
} from '../studio/src/gift-wire.js'

const $ = (key) => document.querySelector(key)
const wait = $('#wait'),
  status = $('#status'),
  retry = $('#retry')
const stage = $('.fg-view'),
  front = $('#front')
const id = location.pathname.split('/').filter(Boolean).pop()
const api = document.querySelector('meta[name=postage-reader]')
  ? '/post/data/'
  : document.querySelector('meta[name=cloudbase-reader]')
    ? '/g/data/'
    : '/api/gifts/'
const offline = '网络暂时不通，稍后可以重试。'
let player,
  controller,
  queued = false,
  progress = 0
function showProgress() {
  const label = front.hidden
    ? '正在取信'
    : queued
      ? '已轻触，花卡备好即拆'
      : '轻触火漆，花卡备好即拆'
  showStatus(label + '　' + progress + '%')
}
function queue() {
  if (front.hidden || wait.hidden) return
  queued = true
  front.setAttribute('aria-pressed', 'true')
  showProgress()
}
front.onclick = queue
front.onkeydown = (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    queue()
  }
}
let start
front.onpointerdown = (e) => {
  start = e.clientY
  front.setPointerCapture(e.pointerId)
}
front.onpointerup = (e) => {
  if (start - e.clientY > 30) queue()
  start = undefined
}
front.onpointercancel = () => {
  start = undefined
}
function showStatus(s) {
  status.textContent = s
}
function fail(text) {
  wait.hidden = false
  $('#brand').hidden = false
  stage.hidden = true
  front.hidden = true
  retry.hidden = false
  showStatus(text)
}
async function decode(blob, codec, name) {
  const img = new Image()
  const src = URL.createObjectURL(blob)
  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve
      img.onerror = reject
      img.src = src
    })
    const [w, h] = dimensions(name)
    const mask = codec === 'jpeg' && transparent(name)
    if (img.naturalWidth !== w || img.naturalHeight !== (mask ? 2 * h : h))
      throw Error()
    if (!mask) return img
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(img, 0, 0)
    const rgb = g.getImageData(0, 0, w, h)
    g.drawImage(img, 0, -h)
    const a = g.getImageData(0, 0, w, h).data
    for (let i = 0; i < a.length; i += 4) rgb.data[i + 3] = a[i]
    g.putImageData(rgb, 0, 0)
    return c
  } finally {
    URL.revokeObjectURL(src)
  }
}

// Streaming clients can see the real envelope while the full print arrives.
// A buffered WebView uses the exact same parser.
async function unpack(response, signal) {
  const reader = response.body?.getReader?.()
  const bytes = new Uint8Array(maxBytes)
  let length = 0,
    parsed,
    index = 0
  const card = {},
    wrap = {},
    pending = []
  for (;;) {
    const { done, value } = reader
      ? await reader.read()
      : { value: new Uint8Array(await response.arrayBuffer()) }
    if (done) break
    if (signal.aborted || value.length + length > maxBytes) throw Error()
    bytes.set(value, length)
    length += value.length
    parsed ??= readHeader(bytes.subarray(0, length))
    if (parsed) {
      const { layers, meta, total } = parsed
      while (index < layers.length && layers[index].end <= length) {
        const { name, offset, end } = layers[index++]
        const blob = new Blob([bytes.subarray(offset, end)], {
          type: 'image/' + meta.codec,
        })
        pending.push(
          decode(blob, meta.codec, name)
            .then((image) => {
              const dest = coverKeys.includes(name) ? wrap : card
              dest[name] = image
              if (
                !signal.aborted &&
                front.hidden &&
                wrap.pocket &&
                wrap.flap &&
                wrap.wax
              ) {
                const g = front.getContext('2d')
                g.drawImage(wrap.pocket, 0, 0)
                g.shadowColor = '#13091b66'
                g.shadowOffsetY = 12
                g.shadowBlur = 18
                g.drawImage(wrap.flap, 0, 0)
                g.drawImage(wrap.wax, 290, 425)
                $('#brand').hidden = true
                front.hidden = false
                showProgress()
                document.body.style.setProperty('--desk', meta.desk)
              }
            })
            .catch(() => false),
        )
      }
      if (length > total) throw Error()
      const next = Math.min(99, Math.floor((length * 100) / total))
      if (next !== progress) {
        progress = next
        showProgress()
      }
    }
    if (!reader) break
  }
  if (
    !parsed ||
    parsed.total !== length ||
    (await Promise.all(pending)).includes(false)
  )
    throw Error()
  const { desk, frontText, backText, power, wrap: sealed } = parsed.meta
  return {
    ...card,
    desk,
    frontText,
    backText,
    power,
    wrap: sealed ? wrap : null,
  }
}

async function open() {
  controller?.abort()
  controller = new AbortController()
  const { signal } = controller
  queued = false
  progress = 0
  front.setAttribute('aria-pressed', 'false')
  retry.hidden = true
  front.hidden = true
  showStatus('正在取信…')
  const timer = setTimeout(() => controller.abort(), 25000)
  try {
    const response = await fetch(api + id, {
      cache: 'no-store',
      credentials: 'omit',
      signal,
      referrerPolicy: 'no-referrer',
    })
    if ([404, 410].includes(response.status))
      return fail('这封花信已失效，或已被寄件人撤回。')
    if (response.status === 429) return fail('打开次数较多，请稍后重试。')
    if (!response.ok) return fail(offline)
    const card = await unpack(response, signal)
    if (signal.aborted) return
    document.body.style.setProperty('--desk', card.desk)
    wait.hidden = true
    stage.hidden = false
    player = globalThis.flowerLetter(document.body)
    player.set(card)
    if (queued && card.wrap) player.flip()
  } catch {
    if (controller.signal === signal) fail(offline)
  } finally {
    clearTimeout(timer)
  }
}
retry.onclick = open
addEventListener('pagehide', () => {
  controller?.abort()
  player?.destroy()
  player = null
  stage.hidden = true
  front.hidden = true
  wait.hidden = false
  showStatus('正在取信…')
})
addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})
open()
