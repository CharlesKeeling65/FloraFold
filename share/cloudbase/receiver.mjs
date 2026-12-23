import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { makeService } from '../service.mjs'
import { secureViewer } from '../viewer.mjs'
import { envelope, staticOrigin, readObject } from './envelope.mjs'

// Only this read-only handler runs in CloudBase. The publishing CLI and
// revocation ledger stay on the creator's computer.
export function receiver({ secret, storage, html, request = fetch, now }) {
  const objects = envelope(secret)
  const origin = staticOrigin(storage)
  const store = {
    async get(id) {
      const object = await readObject(origin, objects.name(id), request)
      return object ? objects.open(id, object) : null
    },
    // Expiry is enforced in makeService before any bytes are returned.
    // The local publisher removes expired ciphertext when it next runs.
    async remove() {},
  }
  const handle = makeService({
    viewer: secureViewer(html),
    storeFor: () => store,
    now,
  })
  return async (req, res) => {
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
    const route = /^\/(?:g\/)?(data\/)?([0-9a-f]{32})\/?$/.exec(
      req.url.split('?')[0],
    )
    if (!route) return res.writeHead(404).end()
    req.url = (route[1] ? '/api/gifts/' : '/g/') + route[2]
    await handle(req, res)
  }
}

export function startReceiver() {
  const handler = receiver({
    secret: process.env.FF_DELIVERY_KEY,
    storage: process.env.FF_STORAGE,
    html: readFileSync('reader.html', 'utf8'),
  })
  createServer(handler).listen(9000, '0.0.0.0')
}
