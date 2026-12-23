import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { readCard } from '../service.mjs'
import { secureViewer } from '../viewer.mjs'
import { envelope } from '../cloudbase/envelope.mjs'

export const origin = 'https://charleskeeling65.github.io'
const day = 86400000
const sha = (s) => createHash('sha256').update(s).digest('hex')
const fail = (status) => {
  throw Object.assign(new Error('Request denied'), { status })
}
const max = 1572864
export function rpcClient({ envId, key, rpc }) {
  if (!/^[a-z0-9-]+$/.test(envId) || !key || !rpc)
    throw Error('Check PostgREST settings')
  const url =
    'https://' +
    envId +
    '.api.tcloudbasegateway.com/v1/rdb/rest/rpc/ff_trial_letter'
  return async (op, id, proof = '', body = '', expires = 0) => {
    const res = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(18000),
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_secret: rpc,
        p_op: op,
        p_id: id,
        p_proof: proof,
        p_body: body,
        p_expires: expires,
      }),
    })
    if (!res.ok) {
      await res.body?.cancel()
      fail(503)
    }
    const data = await res.json()
    if (!Number.isInteger(data?.code)) fail(503)
    return data
  }
}
export function office({
  master,
  tickets,
  ends,
  html,
  execute,
  now = Date.now,
}) {
  const box = envelope(master)
  if (
    !tickets.length ||
    !tickets.every((t) => /^[a-f0-9]{64}$/.test(t)) ||
    !Number.isSafeInteger(ends)
  )
    throw Error('Missing trial batch')
  const derive = (label) =>
    createHmac('sha256', Buffer.from(master, 'hex')).update(label).digest('hex')
  const manifest = new Map(
    tickets.map((t) => [t, derive('id/' + t).slice(0, 32)]),
  )
  const ids = new Set(manifest.values())
  const view = secureViewer(html)
  // Front-load cheap rejections. Exact cross-instance quotas live in the transaction.
  let active = 0,
    minute = -1
  const counters = new Map()
  // Only remember permanent denials and short cooldowns. Never cache a
  // successful read, so revocation takes effect even across cold starts.
  const gone = new Set()
  const cool = new Map()
  const limit = (name, n) => {
    const current = Math.floor(now() / 60000)
    if (current !== minute) {
      minute = current
      counters.clear()
    }
    const count = (counters.get(name) || 0) + 1
    if (count > n) fail(429)
    counters.set(name, count)
  }
  const withdrawal = (id, nonce) =>
    nonce + derive('withdraw/' + id + '/' + nonce).slice(0, 32)
  return async (req, res) => {
    const send = (status, body = '', type = 'text/plain; charset=utf-8') => {
      if (status === 429) res.setHeader('Retry-After', '60')
      res.writeHead(status, {
        'Content-Type': type,
        'Content-Length': Buffer.byteLength(body),
      })
      res.end(req.method === 'HEAD' ? undefined : body)
    }
    res.setHeader('Cache-Control', 'private, no-store, max-age=0')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')
    res.setHeader('X-Frame-Options', 'DENY')
    const path = req.url.split('?')[0].replace(/\/$/, '')
    const page = /^\/post\/(g|data)\/([a-f0-9]{32})$/.exec(path)
    const remove = /^\/post\/([a-f0-9]{32})$/.exec(path)
    const headers = req.headers
    try {
      if (page) {
        if (req.method !== 'GET' && req.method !== 'HEAD') fail(405)
        if (!ids.has(page[2])) fail(404)
        limit('views', 100)
        if (page[1] === 'g') {
          res.setHeader('Content-Security-Policy', view.csp)
          return send(200, view.html, 'text/html; charset=utf-8')
        }
        // Do not issue a database call for link previews using HEAD.
        if (req.method === 'HEAD') fail(405)
        if (headers['sec-fetch-site'] === 'cross-site') fail(403)
        if (gone.has(page[2]) || now() > ends + 30 * day) fail(410)
        if (cool.get(page[2]) > now()) fail(429)
        limit('read/' + page[2], 6)
      } else {
        if (!remove && path !== '/post') fail(404)
        res.setHeader('Vary', 'Origin')
        if (headers.origin !== origin) fail(403)
        res.setHeader('Access-Control-Allow-Origin', origin)
        const wanted = remove ? 'DELETE' : 'POST'
        if (req.method === 'OPTIONS') {
          if (headers['access-control-request-method'] !== wanted) fail(405)
          res.setHeader('Access-Control-Allow-Methods', wanted)
          res.setHeader(
            'Access-Control-Allow-Headers',
            'Authorization,Content-Type,X-Gift-Days,X-Post-Nonce',
          )
          res.setHeader('Access-Control-Max-Age', '300')
          return send(204)
        }
        if (req.method !== wanted) fail(405)
      }
      if (active >= 4) fail(429)
      active++
      try {
        if (page) {
          const id = page[2]
          const result = await execute('get', id)
          if (result.code === 410) gone.add(id)
          if (result.code === 429) cool.set(id, now() + 60000)
          if (result.code !== 200) fail(result.code)
          const data = box.open(id, Buffer.from(result.body, 'base64'))
          if (
            !Number.isSafeInteger(data.readDoubleBE()) ||
            data.readDoubleBE() <= now()
          )
            fail(410)
          res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
          return send(200, data.subarray(40), 'application/octet-stream')
        }
        const auth = headers.authorization || ''
        if (remove) {
          const id = remove[1]
          const token = /^Bearer ([a-f0-9]{64})$/.exec(auth)?.[1]
          if (
            !ids.has(id) ||
            !token ||
            !timingSafeEqual(
              Buffer.from(token),
              Buffer.from(withdrawal(id, token.slice(0, 32))),
            )
          )
            fail(403)
          limit('revoke/' + id, 4)
          const result = await execute('delete', id, sha(token))
          if (result.code !== 204) fail(result.code)
          gone.add(id)
          return send(204)
        }
        const stamp = /^Bearer ([A-HJ-NP-Z2-9]{20})$/.exec(auth)?.[1]
        const id = stamp && manifest.get(sha(stamp))
        if (!id || now() >= ends) fail(401)
        if (gone.has(id)) fail(410)
        limit('submit/' + id, 3)
        const nonce = headers['x-post-nonce'],
          days = headers['x-gift-days']
        if (!/^[a-f0-9]{32}$/.test(nonce) || !['7', '30'].includes(days))
          fail(400)
        const packet = await readCard(req, max)
        const key = withdrawal(id, nonce),
          proof = sha(key)
        const expires = now() + Number(days) * day
        const header = Buffer.alloc(40)
        header.writeDoubleBE(expires)
        Buffer.from(proof, 'hex').copy(header, 8)
        const cipher = box.seal(id, Buffer.concat([header, packet]))
        const result = await execute(
          'put',
          id,
          proof,
          cipher.toString('base64'),
          expires,
        )
        if (result.code === 410) gone.add(id)
        if (result.code !== 201 || !Number.isSafeInteger(result.expires))
          fail(result.code)
        return send(
          201,
          JSON.stringify({ id, key, expires: result.expires }),
          'application/json',
        )
      } finally {
        active--
      }
    } catch (error) {
      const status = [
        400, 401, 403, 404, 405, 409, 410, 413, 415, 429,
      ].includes(error.status)
        ? error.status
        : 503
      return send(status)
    }
  }
}
