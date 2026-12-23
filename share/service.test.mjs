import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { diskStore } from './disk.mjs'
import { makeService } from './service.mjs'
import {
  header,
  layout,
  maxBytes,
  readHeader,
} from '../studio/src/gift-wire.js'

const api = '/api/gifts'
const origin = 'https://studio.example'
const publicOrigin = 'https://reader.example'
const day = 86400000
const start = 20000 * day
const viewer = {
  html: '<title>Flower letter</title>',
  csp: "default-src 'none'",
}

// Extract only the approved JSON sample. Never evaluate the page or its scripts.
const page = await readFile(
  new URL('../docs/gifts/1.html', import.meta.url),
  'utf8',
)
const sample = JSON.parse(
  page.match(/<script type="application\/json" id="gift">(.*?)<\/script>/s)[1],
)
function packet(wrap = true, changes = {}) {
  const layers = layout(wrap).map((k) =>
    Buffer.from((sample[k] ?? sample.wrap[k]).split(',')[1], 'base64'),
  )
  const { frontText, backText, power, desk } = sample
  const meta = {
    v: 1,
    wrap,
    codec: 'webp',
    frontText,
    backText,
    power,
    desk,
    sizes: layers.map((b) => b.length),
    ...changes,
  }
  return Buffer.concat([header(meta), ...layers])
}
const wrapped = packet()

async function setup(t, options = {}) {
  const folder = await mkdtemp(join(tmpdir(), 'flower-letter-test-'))
  t.after(() => rm(folder, { recursive: true, force: true }))
  const store = await diskStore(folder)
  let time = start
  const handle = makeService({
    viewer,
    studioOrigin: origin,
    publicOrigin,
    storeFor: () => store,
    open: true,
    now: () => time,
    ...options,
  })
  // Use the actual handler and disk storage. Split even the length prefix across chunks.
  async function request(
    method,
    url,
    headers = {},
    body,
    remoteAddress = '127.0.0.1',
  ) {
    const req = {
      method,
      url,
      headers,
      socket: { remoteAddress },
      async *[Symbol.asyncIterator]() {
        if (body) {
          yield body.subarray(0, 2)
          yield body.subarray(2)
        }
      },
    }
    const reply = {
      headers: new Headers(),
      setHeader(key, value) {
        this.headers.set(key, value)
      },
      writeHead(status, values) {
        this.status = status
        for (const [key, value] of Object.entries(values))
          this.setHeader(key, value)
      },
      end(value) {
        this.body = Buffer.from(value ?? '')
      },
    }
    assert.equal(await handle(req, reply), true)
    return reply
  }
  const post = (body = wrapped, extra = {}) =>
    request(
      'POST',
      api,
      {
        origin,
        'content-type': 'application/octet-stream',
        'x-gift-days': '7',
        ...extra,
      },
      body,
    )
  const publish = async (...args) => {
    const reply = await post(...args)
    assert.equal(reply.status, 201)
    assert.match(reply.headers.get('cache-control'), /no-store/)
    const data = JSON.parse(reply.body)
    assert.match(data.id, /^[a-f0-9]{32}$/)
    assert.match(data.key, /^[a-f0-9]{64}$/)
    return { ...data, path: api + '/' + data.id }
  }
  return {
    folder,
    store,
    request,
    post,
    publish,
    advance: (ms) => (time += ms),
  }
}

test('wrapped and bare letters open without studio assets or management data', async (t) => {
  const { publish, request, store } = await setup(t)
  for (const bytes of [wrapped, packet(false)]) {
    const { id, path, key } = await publish(bytes)
    const shell = await request('GET', '/g/' + id + '?from=singlemessage')
    assert.equal(shell.status, 200)
    assert.equal(shell.headers.get('content-security-policy'), viewer.csp)
    assert.equal(shell.body.toString(), viewer.html)
    const head = await request('HEAD', path)
    assert.equal(head.body.length, 0)
    assert.equal(Number(head.headers.get('content-length')), bytes.length)
    const result = await request('GET', path)
    assert.equal(result.status, 200)
    assert.ok(result.body.equals(bytes))
    assert.ok(!(await store.get(id)).includes(key))
    assert.equal(
      result.headers.get('cross-origin-resource-policy'),
      'same-origin',
    )
    assert.equal(result.headers.get('referrer-policy'), 'no-referrer')
    assert.match(result.headers.get('cache-control'), /no-store/)
    assert.equal(result.headers.get('access-control-allow-origin'), null)
  }
})

test('each sender can only revoke their own gift, using a separate bearer token', async (t) => {
  const { publish, request } = await setup(t)
  const a = await publish(),
    b = await publish()
  assert.notEqual(a.id, b.id)
  assert.notEqual(a.key, b.key)
  const revoke = (path, key) =>
    request('DELETE', path, { origin, authorization: 'Bearer ' + key })
  assert.equal((await request('DELETE', a.path, { origin })).status, 403)
  assert.equal((await revoke(a.path, b.key)).status, 403)
  assert.equal((await request('GET', a.path)).status, 200)
  assert.equal((await revoke(a.path, a.key)).status, 204)
  assert.equal((await request('GET', a.path)).status, 404)
  assert.equal((await request('GET', b.path)).status, 200)
})

test('expiry takes effect at the exact boundary and a sweep removes unread gifts', async (t) => {
  const { publish, request, advance, store } = await setup(t)
  const week = await publish(),
    month = await publish(wrapped, { 'x-gift-days': '30' })
  assert.equal(week.expires, start + 7 * day)
  assert.equal(month.expires, start + 30 * day)
  advance(7 * day - 1)
  assert.equal((await request('GET', week.path)).status, 200)
  advance(1)
  assert.equal((await request('GET', week.path)).status, 410)
  assert.equal(await store.get(week.id), null)
  await store.sweep(month.expires - 1)
  assert.equal((await request('GET', month.path)).status, 200)
  await store.sweep(month.expires)
  assert.equal(await store.get(month.id), null)
})

test('only configured origins may write, and publication requires explicit opt-in or a code', async (t) => {
  const locked = await setup(t, { open: false })
  assert.equal((await locked.post()).status, 503)
  const { request, post, publish } = await setup(t, {
    open: false,
    code: 'invite',
  })
  const { path } = await publish(wrapped, { 'x-gift-code': 'invite' })
  for (const [url, method] of [
    [api, 'POST'],
    [path, 'DELETE'],
  ]) {
    const allowed = await request('OPTIONS', url, { origin })
    assert.equal(allowed.status, 204)
    assert.equal(allowed.headers.get('access-control-allow-origin'), origin)
    assert.equal(allowed.headers.get('access-control-allow-methods'), method)
    for (const other of ['OPTIONS', method]) {
      const denied = await request(other, url, {
        origin: 'https://elsewhere.example',
      })
      assert.equal(denied.status, 403)
      assert.equal(denied.headers.get('access-control-allow-origin'), null)
    }
  }
  assert.equal((await post(wrapped, { origin: publicOrigin })).status, 401)
  assert.equal(
    (await post(wrapped, { 'x-gift-code': 'incorrect' })).status,
    401,
  )
})

test('oversize, malformed, wrong-media and unsupported packets never reach storage', async (t) => {
  const { post, folder } = await setup(t)
  const damaged = Buffer.from(wrapped)
  damaged[readHeader(wrapped).layers[0].offset] = 0
  for (const body of [
    damaged,
    wrapped.subarray(0, -1),
    wrapped.subarray(0, 3),
    Buffer.concat([wrapped, Buffer.of(0)]),
    packet(true, { unexpected: true }),
    packet(false, { sizes: [1] }),
  ]) {
    assert.equal((await post(body)).status, 400)
  }
  assert.equal((await post(wrapped, { 'x-gift-days': '60' })).status, 400)
  assert.equal(
    (await post(wrapped, { 'content-type': 'text/html' })).status,
    415,
  )
  assert.equal(
    (await post(wrapped, { 'content-length': String(maxBytes + 1) })).status,
    413,
  )
  assert.equal((await post(Buffer.alloc(maxBytes + 1))).status, 413)
  assert.deepEqual(await readdir(folder), [])
})

test('per-client upload limits return a retry delay and reset next minute', async (t) => {
  const { post, advance } = await setup(t, { code: 'invite' })
  for (let i = 0; i < 10; i++) assert.equal((await post()).status, 401)
  const blocked = await post()
  assert.equal(blocked.status, 429)
  assert.equal(blocked.headers.get('retry-after'), '60')
  advance(60000)
  assert.equal((await post(wrapped, { 'x-gift-code': 'invite' })).status, 201)
})

test('read quotas are separate per client and bounded across the instance', async (t) => {
  const { request } = await setup(t, { storeFor: () => ({ get: () => null }) })
  const path = api + '/' + '0'.repeat(32)
  function read(ip) {
    return request('GET', path, {}, undefined, ip)
  }
  for (let i = 0; i < 90; i++)
    assert.equal((await read('192.0.2.1')).status, 404)
  assert.equal((await read('192.0.2.1')).status, 429)
  // The denied request also counted towards the 180-request instance limit.
  for (let i = 0; i < 89; i++)
    assert.equal((await read('192.0.2.2')).status, 404)
  assert.equal((await read('192.0.2.3')).status, 429)
})

test('overloaded requests retry and failing stores never leak diagnostics', async (t) => {
  const { request } = await setup(t, {
    storeFor: async () => {
      throw Error('private storage error')
    },
  })
  const read = () => request('GET', api + '/' + '0'.repeat(32))
  const pending = Array.from({ length: 8 }, read)
  assert.equal((await read()).status, 429)
  for (const response of await Promise.all(pending)) {
    assert.equal(response.status, 503)
    assert.equal(response.body.length, 0)
  }
  assert.equal((await read()).status, 503)
})
