// Only the native entry loads this adapter. The browser never receives
// a path or a filesystem capability. Save confirmation belongs to GTK.
window.floraFoldSave = async function (source, name) {
  let data
  if (source instanceof Blob) data = new Uint8Array(await source.arrayBuffer())
  else {
    const prefix = 'data:image/png;base64,'
    if (!String(source).startsWith(prefix)) throw Error('Unexpected image type')
    const raw = atob(source.slice(prefix.length))
    data = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i)
  }
  const clean = name.replace(/[\\/\u0000-\u001f]/g, '_').replace(/^\.+/, '_')
  const header = btoa(String.fromCharCode(...new TextEncoder().encode(clean)))
  return window.__TAURI__.core.invoke('save_artifact', data, {
    headers: { 'x-florafold-name': header },
  })
}
