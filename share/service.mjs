import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import {
  dimensions,
  maxBytes,
  readHeader,
  transparent,
} from '../studio/src/gift-wire.js'
import { checkLayer } from './images.mjs'

const day = 86400000
const type = 'application/octet-stream'
const digest = (value) => createHash('sha256').update(value).digest()
const fail = (status) => {
  throw Object.assign(new Error('Gift request rejected'), { status })
}
const matchId = /^\/api\/gifts\/([0-9a-f]{32})$/
const letter = /^\/g\/[0-9a-f]{32}\/?$/

export async function readCard(req, limit = maxBytes) {
  if (req.headers['content-type'] !== type || req.headers['content-encoding'])
    fail(415)
  if (Number(req.headers['content-length']) > limit) fail(413)
  let n = 0
  const chunks = []
  for await (const chunk of req) {
    n += chunk.length
    if (n > limit) fail(413)
    chunks.push(chunk)
  }
  const packet = Buffer.concat(chunks)
  try {
    const { meta, layers, total } = readHeader(packet)
    if (total !== packet.length) fail(400)
    for (const { name, offset, end } of layers) {
      const [w, h] = dimensions(name)
      checkLayer(
        packet.subarray(offset, end),
        w,
        meta.codec === 'jpeg' && transparent(name) ? h * 2 : h,
        meta.codec,
      )
    }
  } catch {
    fail(400)
  }
  return packet
}

// Per-instance ceilings contain accidental loops. Set external concurrency
// and spending alerts as well: a fleet of cold starts cannot share counters.
function limiter(now) {
  let window = -1,
    counters = new Map()
  return (key, limit) => {
    const minute = Math.floor(now() / 60000)
    if (minute !== window) {
      window = minute
      counters = new Map()
    }
    const count = (counters.get(key) || 0) + 1
    if (count > limit) fail(429)
    counters.set(key, count)
  }
}

export function makeService({
  viewer,
  storeFor,
  studioOrigin,
  publicOrigin,
  code = '',
  open = false,
  now = Date.now,
}) {
  const limit = limiter(now)
  const writers = new Set([studioOrigin, publicOrigin].filter(Boolean))
  let active = 0
  return async (req, res) => {
    const { method, headers } = req
    const path = req.url.split('?')[0]
    const match = matchId.exec(path)
    const publish = path === '/api/gifts'
    if (!publish && !match && !letter.test(path)) return false
    const send = (status, body = '', mime = 'text/plain; charset=utf-8') => {
      res.writeHead(status, {
        'Content-Type': mime,
        'Content-Length': Buffer.byteLength(body),
      })
      res.end(method === 'HEAD' ? undefined : body)
      return true
    }
    res.setHeader('Cache-Control', 'private, no-store, max-age=0')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    const reading = method === 'GET' || method === 'HEAD'
    try {
      if (letter.test(path)) {
        if (!reading) fail(405)
        res.setHeader('Content-Security-Policy', viewer.csp)
        return send(200, viewer.html, 'text/html; charset=utf-8')
      }
      if (!reading) {
        if (!writers.has(headers.origin)) fail(403)
        res.setHeader('Vary', 'Origin')
        res.setHeader('Access-Control-Allow-Origin', headers.origin)
        if (method === 'OPTIONS') {
          res.setHeader(
            'Access-Control-Allow-Methods',
            publish ? 'POST' : 'DELETE',
          )
          res.setHeader(
            'Access-Control-Allow-Headers',
            'Content-Type, Authorization, X-Gift-Days, X-Gift-Code',
          )
          res.setHeader('Access-Control-Max-Age', '600')
          return send(204)
        }
      }
      if (active >= 8) fail(429)
      active++
      try {
        const client = req.socket.remoteAddress
        if (publish) {
          if (method !== 'POST') fail(405)
          limit('uploads', 30)
          limit('write:' + client, 10)
          if (
            code &&
            !timingSafeEqual(digest(code), digest(headers['x-gift-code'] || ''))
          )
            fail(401)
          if (!open && !code) fail(503)
          const days = headers['x-gift-days']
          if (!['7', '30'].includes(days)) fail(400)
          const packet = await readCard(req)
          const store = await storeFor(req)
          // One routing bit selects the COS expiry prefix without a lookup.
          // The remaining 127 bits identify this one gift.
          const random = randomBytes(16)
          random[0] = (random[0] & 127) | (days === '30' ? 128 : 0)
          const id = random.toString('hex')
          const key = randomBytes(32).toString('hex')
          const expires = now() + Number(days) * day
          // Secret material stays out of the downloadable portion.
          const prefix = Buffer.alloc(40)
          prefix.writeDoubleBE(expires)
          digest(key).copy(prefix, 8)
          await store.put(id, Buffer.concat([prefix, packet]))
          return send(
            201,
            JSON.stringify({ id, expires, key }),
            'application/json',
          )
        }
        const id = match[1]
        if (!reading && method !== 'DELETE') fail(405)
        limit('objects', 180)
        limit('read:' + client, 90)
        const auth = /^Bearer ([a-f0-9]{64})$/.exec(headers.authorization || '')
        if (!reading && !auth) fail(403)
        const store = await storeFor(req)
        const record = await store.get(id)
        if (!record) fail(404)
        if (
          record.length < (reading ? 44 : 40) ||
          !Number.isSafeInteger(record.readDoubleBE())
        )
          fail(503)
        if (!reading) {
          if (!timingSafeEqual(digest(auth[1]), record.subarray(8, 40)))
            fail(403)
          await store.remove(id)
          return send(204)
        }
        if (record.readDoubleBE() <= now()) {
          await store.remove(id)
          fail(410)
        }
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
        return send(200, record.subarray(40), type)
      } finally {
        active--
      }
    } catch (err) {
      if (err.status === 429) res.setHeader('Retry-After', '60')
      return send(
        [400, 401, 403, 404, 405, 409, 410, 413, 415, 429, 502].includes(
          err.status,
        )
          ? err.status
          : 503,
      )
    }
  }
}
