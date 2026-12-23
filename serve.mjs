import http from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
const files = new Map(
  ['index.html', 'classic.html', 'flowers.js'].map((name) => [
    '/' + name,
    readFileSync('docs/' + name),
  ]),
)
for (const name of readdirSync('docs/gifts')) {
  if (/^(?:index\.html|[145]\.(?:html|png|mp4))$/.test(name))
    files.set('/gifts/' + name, readFileSync('docs/gifts/' + name))
}
const port = Number(process.env.PORT || 4173)
http
  .createServer((req, res) => {
    const path = req.url
      .split('?')[0]
      .replace(/^\/gifts\/?$/, '/gifts/index.html')
    const page = files.get(path === '/' ? '/index.html' : path)
    if (!page) return res.writeHead(404).end()
    res
      .writeHead(200, {
        'Content-Type': path.endsWith('.mp4')
          ? 'video/mp4'
          : path.endsWith('.png')
            ? 'image/png'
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
