const $ = (id) => document.getElementById(id)
const root = new URL('./', location.href).href
const base = 'florafold:' + root
const key = root + 'offline.json'
const status = $('status')
const download = $('download')
const remove = $('remove')
const check = $('check')
const enter = $('enter')
const stop = $('stop')
const progress = $('progress')
const ready = '离线工作室已就绪'
const standalone =
  matchMedia('(display-mode: standalone)').matches || navigator.standalone
$('pin').hidden = !!standalone
let current, info, controller

async function readMarker() {
  const marker = await caches.match(key, { cacheName: base })
  if (!marker) return
  const data = await marker.json()
  if (data.cache?.startsWith(base + '@')) return data
}
const mode = (action) => {
  remove.hidden = !current || action === 'busy'
  enter.hidden = !current || action === 'busy'
  check.hidden = action === 'busy'
  download.hidden = action !== 'download'
  stop.hidden = progress.hidden = action !== 'busy'
  check.textContent = current ? '检查更新' : '重新检查'
}
const size = (b) => (b / 1048576).toFixed(1) + ' MiB'

async function complete(copy = current) {
  if (
    !copy?.files?.['index.html'] ||
    !copy.files['studio.html'] ||
    !copy.files['install.html']
  )
    return false
  const reg = await navigator.serviceWorker.getRegistration(root)
  if (reg?.scope !== root || !reg.active) return false
  const cache = await caches.open(copy.cache)
  const saved = new Set((await cache.keys()).map((k) => k.url))
  return Object.keys(copy.files).every((p) => saved.has(root + p))
}
function lostWrite() {
  return new DOMException('无法读回本机离线资源', 'NotReadableError')
}
async function activate(copy) {
  // Confirm the staging cache is enumerable through a fresh handle.
  // This includes the three boot files required by a Home Screen launch.
  if (!(await complete(copy))) throw lostWrite()
  const manifest = await caches.open(base)
  const put = (value) => manifest.put(key, new Response(JSON.stringify(value)))
  await put(copy)
  try {
    const stored = await readMarker()
    if (stored?.cache !== copy.cache || stored.id !== copy.id) throw lostWrite()
  } catch (error) {
    if (current) await put(current)
    else await manifest.delete(key)
    throw error
  }
}
async function inspect(launch = false) {
  try {
    current = await readMarker()
    const ok = await complete()
    if (launch && location.search === '?app' && ok) {
      location.replace('./#room')
      return
    }
    mode('ready')
    if (!ok) enter.hidden = true
    check.disabled = true
    status.textContent = ok
      ? ready + ' · v' + current.version
      : '正在检查离线资源…'
    const timeout = new AbortController()
    const timer = setTimeout(() => timeout.abort(), 8000)
    try {
      const resp = await fetch(key, {
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        signal: timeout.signal,
      })
      if (!resp.ok) throw Error()
      const data = await resp.json()
      if (
        !/^[a-f0-9]{20}$/.test(data.id) ||
        !/^\d+\.\d+\.\d+$/.test(data.version) ||
        !data.files?.['index.html'] ||
        !data.files?.['studio.html'] ||
        Object.entries(data.files).some(
          ([k, v]) =>
            !/^(?:(?:stems|gallery|botany)\/)?[a-zA-Z0-9-]+\.(?:html|js|webp|jpg|png|webmanifest)$/.test(
              k,
            ) || !/^[0-9a-f]{64}$/.test(v),
        )
      )
        throw Error()
      info = data
      if (ok && info.id === current.id) {
        status.textContent =
          '已是最新版本 · v' + info.version + ' · ' + size(info.bytes)
        return
      }
      mode('download')
      if (!ok) enter.hidden = true
      status.textContent =
        (ok
          ? '新版本可用'
          : current
            ? '资源不全，请重新下载'
            : '建议使用 Wi-Fi，下载时保持屏幕开启') +
        ' · v' +
        info.version
      download.textContent =
        (ok ? '更新离线资源' : '下载离线资源') + ' · ' + size(info.bytes)
    } catch {
      status.textContent = ok
        ? ready + ' · v' + current.version + '，联网后可检查更新。'
        : '暂时无法取得资源清单，请连接网络后重试。'
    } finally {
      clearTimeout(timer)
      check.disabled = false
    }
  } catch {
    unavailable()
  }
}
async function tidy(keep) {
  for (const c of await caches.keys())
    if (c.startsWith(base + '@') && c !== keep) await caches.delete(c)
}
async function hash(body) {
  const bytes = await crypto.subtle.digest('SHA-256', body)
  return Array.from(new Uint8Array(bytes), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('')
}
// A phone may switch from Wi-Fi to cellular mid-install. Retry the
// individual file, without discarding already verified assets. Each attempt
// has its own deadline and the user can still cancel the entire install.
async function downloadResource(url, expected, signal) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (signal.aborted) throw new DOMException('Stopped', 'AbortError')
    const request = new AbortController()
    const stop = () => request.abort()
    const limit = setTimeout(stop, 45000)
    signal.addEventListener('abort', stop, { once: true })
    try {
      const r = await fetch(url, {
        cache: 'no-store',
        redirect: 'error',
        credentials: 'omit',
        signal: request.signal,
      })
      if (!r.ok) throw Error()
      const data = await r.arrayBuffer()
      if ((await hash(data)) === expected)
        return { data, type: r.headers.get('Content-Type') }
    } catch {
      if (signal.aborted) throw new DOMException('Stopped', 'AbortError')
    } finally {
      clearTimeout(limit)
      signal.removeEventListener('abort', stop)
    }
    if (attempt < 2)
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)))
  }
  throw Error('无法校验离线资源')
}
async function install() {
  mode('busy')
  status.textContent = '正在准备离线工作室…'
  progress.value = 0
  controller = new AbortController()
  const { signal } = controller
  // A unique staging cache prevents a failed update from changing a previous copy.
  const cache = base + '@' + info.id + '-' + crypto.randomUUID()
  try {
    current = await readMarker()
    await tidy(current?.cache)
    await navigator.serviceWorker.register('./sw.js', {
      scope: './',
      updateViaCache: 'none',
    })
    const reg = await navigator.serviceWorker.ready
    if (reg.scope !== root) throw Error()
    const bucket = await caches.open(cache)
    const queue = Object.entries(info.files)
    let bytes = 0
    async function processFile() {
      while (queue.length && !signal.aborted) {
        const [path, expected] = queue.shift()
        const url = root + path
        // Reuse only verified bytes, never fetch through an older pinned worker.
        let body
        if (current?.files[path] === expected) {
          const previous = await caches.match(url, { cacheName: current.cache })
          if (
            previous &&
            (await hash(await previous.clone().arrayBuffer())) === expected
          )
            body = previous
        }
        if (!body) {
          const { data, type } = await downloadResource(
            url + '?offline-file=' + info.id,
            expected,
            signal,
          )
          body = new Response(data, {
            headers: {
              'Content-Type': type || 'application/octet-stream',
              'X-Content-Type-Options': 'nosniff',
            },
          })
          bytes += data.byteLength
        } else bytes += (await body.clone().arrayBuffer()).byteLength
        await bucket.put(url, body)
        // Cache.put can resolve in a restricted or faulty WebKit profile
        // without a readable entry. Never advertise an unchecked install.
        const saved = await bucket.match(url)
        if (!saved || (await hash(await saved.arrayBuffer())) !== expected)
          throw lostWrite()
        progress.value = Math.min(1, bytes / info.bytes)
        status.textContent =
          '正在保存 · ' + size(bytes) + ' / ' + size(info.bytes)
      }
    }
    const jobs = Array.from({ length: 5 }, processFile)
    try {
      await Promise.all(jobs)
    } catch (error) {
      const stopped = signal.aborted
      controller.abort()
      await Promise.allSettled(jobs)
      if (!stopped && error.name === 'AbortError') throw Error()
      throw error
    }
    if (signal.aborted) throw new DOMException('Stopped', 'AbortError')
    if (bytes !== info.bytes) throw Error()
    const committed = { ...info, cache }
    await activate(committed)
    current = committed
    await tidy(cache).catch(() => {})
    mode('ready')
    status.textContent = ready + ' · v' + info.version + '。现在可以断网试试。'
  } catch (error) {
    await caches.delete(cache).catch(() => {})
    mode('download')
    if (!(await complete().catch(() => false))) enter.hidden = true
    const reason =
      error.name === 'QuotaExceededError'
        ? '可用空间不足。'
        : error.name === 'NotReadableError'
          ? '无法读回本机离线资源。请在普通窗口或从主屏幕重开，检查存储权限后再试。'
          : error.name === 'AbortError'
            ? '已取消。'
            : '下载或校验失败，请检查网络和剩余空间后重试。'
    status.textContent =
      reason + (!enter.hidden ? '仍可使用上次下载的版本。' : '')
  } finally {
    controller = null
  }
}
async function exclusive(action) {
  if (navigator.locks)
    return navigator.locks.request(base, { ifAvailable: true }, (lock) =>
      lock
        ? action()
        : (status.textContent = '另一个窗口正在更新，请稍后重试。'),
    )
  return action()
}
function unavailable() {
  for (const control of [stop, check, remove, download, enter, progress])
    control.hidden = true
  status.textContent =
    '此环境无法保存离线资源。请用 Safari 或 Chrome 通过 HTTPS 打开，允许此站点存储数据。'
}

check.onclick = () => inspect()
download.onclick = () => exclusive(install)
stop.onclick = () => controller?.abort()
remove.onclick = () =>
  exclusive(async () => {
    if (
      !confirm('移除这台设备上的离线花材和工作室资源？已保存的作品仍会保留。')
    )
      return
    try {
      await caches.delete(base)
      await tidy()
      await inspect()
    } catch {
      unavailable()
    }
  })
if (
  !('serviceWorker' in navigator) ||
  !window.isSecureContext ||
  !window.crypto?.randomUUID
)
  unavailable()
else inspect(true)
