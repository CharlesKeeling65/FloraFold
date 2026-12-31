// Only user-selected studio files are cached. Other projects under the same
// github.io origin, the gift service, uploads and credentials always bypass us.
const root = self.registration.scope
const name = 'florafold:' + root
const key = root + 'offline.json'
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) =>
  event.waitUntil(self.clients.claim()),
)

async function pinned(file) {
  const marker = await caches.match(key, { cacheName: name })
  if (!marker) return
  const { cache, files } = await marker.json()
  if (!cache.startsWith(name + '@') || !Object.hasOwn(files, file)) return
  return caches.match(root + file, { cacheName: cache })
}
async function serve(request, path, query) {
  // Check for updates on an explicit visit to the installation screen.
  if (path === 'install.html' && query !== '?app') {
    try {
      const response = await fetch(request, { cache: 'no-store' })
      if (response.ok) return response
    } catch {}
  }
  return (await pinned(path).catch(() => undefined)) || fetch(request)
}
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (
    req.method !== 'GET' ||
    !req.url.startsWith(root) ||
    req.headers.has('Range')
  )
    return
  const url = new URL(req.url)
  if (url.searchParams.has('offline-file')) return
  const path = (url.origin + url.pathname).slice(root.length) || 'index.html'
  if (
    !/^(?:(?:index|studio|classic|install)\.html|(?:flowers|transfer)\.js|studio\.webmanifest|icon-(?:192|512)\.png|(?:stems|gallery|botany)\/[\w-]+\.(?:js|jpg|webp|png))$/.test(
      path,
    )
  )
    return
  event.respondWith(serve(req, path, url.search))
})
