// Used only in packaged apps. Each chunk stays below the WebView IPC limit.
// A native picker chooses the output location. Never accept a path from HTML.
;(() => {
  const api = globalThis.webkit?.messageHandlers?.flora
  if (globalThis.FloraAndroid?.appearance) {
    globalThis.FloraFoldRoom = {
      getItem(key) {
        return FloraAndroid.readRoom() ?? localStorage.getItem(key)
      },
      setItem(key, value) {
        if (!FloraAndroid.writeRoom(value)) throw Error('无法保存花房布置')
      },
    }
    const system = matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      const manual = document.documentElement.dataset.theme
      FloraAndroid.appearance(manual ? manual === 'dark' : system.matches)
    }
    new MutationObserver(sync).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })
    system.addEventListener?.('change', sync)
    addEventListener('DOMContentLoaded', sync, { once: true })
  }
  const send = async (request) => {
    const body = JSON.stringify(request)
    const ok = api
      ? await api.postMessage(body)
      : globalThis.FloraAndroid.send(body)
    if (ok !== true) throw Error('无法导出文件，请稍后重试。')
  }
  const chunk = 144 * 1024
  const read = (blob) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result.split(',')[1])
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  let busy = false
  globalThis.FloraFoldExport = async (body, format, name) => {
    if (busy) throw Error('请先完成上一次导出。')
    const png = typeof body === 'string'
    const prefix = 'data:image/png;base64,'
    if (png && (format !== 'png' || !body.startsWith(prefix)))
      throw Error('图片格式不支持。')
    const data = png ? body.slice(prefix.length) : ''
    const bytes = png
      ? (data.length * 3) / 4 -
        (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0)
      : body.size
    const title = String(name || 'FloraFold')
      .replace(/[^a-zA-Z0-9_\u3400-\u9fff-]/g, '_')
      .slice(0, 48)
    busy = true
    let open = false
    try {
      await send({ op: 'begin', bytes, format, title })
      open = true
      for (let start = 0; start < bytes; start += chunk) {
        const block = png
          ? data.slice((start / 3) * 4, ((start + chunk) / 3) * 4)
          : await read(body.slice(start, start + chunk))
        await send({ op: 'part', start, data: block })
      }
      await send({ op: 'finish' })
      open = false
    } finally {
      if (open) await send({ op: 'cancel' }).catch(() => {})
      busy = false
    }
  }
})()
