import http from 'node:http'
import { readFileSync } from 'node:fs'
const page = readFileSync('docs/index.html')
const port = Number(process.env.PORT || 4173)
http
  .createServer((req, res) => {
    if (!['/', '/index.html'].includes(req.url)) {
      res.writeHead(404).end()
      return
    }
    res
      .writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      })
      .end(page)
  })
  .listen(port, '127.0.0.1', () =>
    console.log('FloraFold → http://127.0.0.1:' + port),
  )
