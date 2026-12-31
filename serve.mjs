import { installFiles } from './mobile/web/build.mjs'
import { plantFiles } from './tools/plant-packs.mjs'
import { gallery } from './studio/src/gallery.js'
import { roomImages } from './studio/src/room.js'
import http from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
const files = new Map(
  [
    'index.html',
    'studio.html',
    'classic.html',
    'flowers.js',
    'transfer.js',
    ...installFiles,
  ].map((name) => ['/' + name, readFileSync('docs/' + name)]),
)
for (const { slot: i } of gallery) {
  const path = '/gallery/' + i + '.jpg'
  files.set(path, readFileSync('docs' + path))
}
for (const name of roomImages) {
  const path = '/gallery/' + name
  files.set(path, readFileSync('docs' + path))
}
for (const name of plantFiles) {
  const path = '/botany/' + name
  files.set(path, readFileSync('docs' + path))
}
for (const name of readdirSync('docs/stems')) {
  if (/^(?:[145]-\d+|0-[678])\.js$/.test(name))
    files.set('/stems/' + name, readFileSync('docs/stems/' + name))
}
for (const name of readdirSync('docs/gifts')) {
  if (/^(?:index\.html|[145]\.(?:html|png|mp4))$/.test(name))
    files.set('/gifts/' + name, readFileSync('docs/gifts/' + name))
}
const cloud = process.argv.includes('--cloudbase')
const share = cloud || process.argv.includes('--links')
const port = Number(process.env.PORT || (cloud ? 4188 : share ? 4186 : 4173))
const origin = 'http://127.0.0.1:' + port
let gifts
if (share) {
  let recipient = origin
  if (cloud) {
    const { readConfig } = await import('./share/cloudbase/cli.mjs')
    const { cloudStore } = await import('./share/cloudbase/sender.mjs')
    const { makeService } = await import('./share/service.mjs')
    const { dirname, join } = await import('node:path')
    const path = process.env.FLORAFOLD_CONFIG || '.local-gifts/sender.local'
    const cfg = await readConfig(path)
    recipient = cfg.reader
    const store = await cloudStore(cfg, join(dirname(path), 'receipts'))
    const sweep = () =>
      store
        .sweep()
        .catch(() => console.warn('Expired letter cleanup will retry'))
    void sweep()
    setInterval(sweep, 3600000).unref()
    const service = makeService({
      studioOrigin: origin,
      publicOrigin: origin,
      storeFor: () => store,
      open: true,
    })
    gifts = async (req, res) => {
      if (!['POST', 'DELETE'].includes(req.method)) return false
      return service(req, res)
    }
  } else {
    const { createApp } = await import('./share/run.mjs')
    gifts = await createApp({
      studioOrigin: origin,
      publicOrigin: origin,
      viewerPath: 'dist/gift-service/reader.html',
      folder: process.env.GIFT_FOLDER || '.local-gifts',
      open: true,
      code: process.env.GIFT_CODE,
    })
  }
  if (cloud) files.set('/sent', readFileSync('dist/sent.html'))
  for (const path of cloud ? ['/studio.html', '/sent'] : ['/studio.html']) {
    const html = files.get(path).toString()
    files.set(
      path,
      Buffer.from(
        html.replace(
          /<meta name="gift-server"[^>]*>/,
          '<meta name="gift-server" content="' +
            origin +
            '">' +
            '<meta name="gift-public" content="' +
            recipient +
            '">',
        ),
      ),
    )
  }
}
http
  .createServer(async (req, res) => {
    if (gifts) {
      if (req.headers.host !== '127.0.0.1:' + port)
        return res.writeHead(403).end()
      if (await gifts(req, res)) return
    }
    const path = req.url
      .split('?')[0]
      .replace(/^\/gifts\/?$/, '/gifts/index.html')
    const page = files.get(path === '/' ? '/index.html' : path)
    if (!page) return res.writeHead(404).end()
    res
      .writeHead(200, {
        'Content-Type': path.endsWith('.webmanifest')
          ? 'application/manifest+json'
          : path.endsWith('.json')
            ? 'application/json'
            : path.endsWith('.mp4')
              ? 'video/mp4'
              : path.endsWith('.png')
                ? 'image/png'
                : path.endsWith('.webp')
                  ? 'image/webp'
                  : path.endsWith('.jpg')
                    ? 'image/jpeg'
                    : (path.endsWith('.js') ? 'text/javascript' : 'text/html') +
                      '; charset=utf-8',
        'Cache-Control': 'no-store',
        'Content-Length': page.length,
      })
      .end(page)
  })
  .listen(port, '127.0.0.1', () =>
    console.log('FloraFold → http://127.0.0.1:' + port),
  )
