import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { office, origin } from '../../share/postage/office.mjs'
import { header, layout } from '../src/gift-wire.js'

// Only the public example's JSON enters the test. Never run its scripts.
const page = await readFile(
  new URL('../../docs/gifts/1.html', import.meta.url),
  'utf8',
)
const sample = JSON.parse(
  page.match(/<script type="application\/json" id="gift">(.*?)<\/script>/s)[1],
)
const layers = layout(false).map((name) =>
  Buffer.from(sample[name].split(',')[1], 'base64'),
)
const packet = Buffer.concat([
  header({
    v: 1,
    wrap: false,
    codec: 'webp',
    frontText: 'Test',
    backText: 'Offline',
    power: 0.5,
    desk: '#ffffff',
    sizes: layers.map((b) => b.length),
  }),
  ...layers,
])
const day = 86400000
const stamp = 'A'.repeat(20)
const digest = (s) => createHash('sha256').update(s).digest('hex')
const upload = {
  origin,
  authorization: 'Bearer ' + stamp,
  'x-post-nonce': '1'.repeat(32),
  'x-gift-days': '7',
  'content-type': 'application/octet-stream',
}

function setup(rpc) {
  const calls = []
  const clock = { now: 0 }
  const handle = office({
    master: randomBytes(32).toString('hex'),
    tickets: [digest(stamp)],
    ends: 30 * day,
    now: () => clock.now,
    html: '<script>void 0</script>',
    execute(...args) {
      calls.push(args)
      return rpc?.(...args)
    },
  })
  async function request(method, url, headers = {}, chunks = []) {
    const reply = {
      headers: new Headers(),
      streamOpened: false,
      setHeader(k, v) {
        this.headers.set(k, v)
      },
      writeHead(status, fields) {
        this.status = status
        for (const [k, v] of Object.entries(fields)) this.setHeader(k, v)
      },
      end(value) {
        this.body = Buffer.from(value ?? '')
      },
    }
    await handle(
      {
        method,
        url,
        headers,
        async *[Symbol.asyncIterator]() {
          reply.streamOpened = true
          yield* chunks
        },
      },
      reply,
    )
    assert.match(reply.headers.get('cache-control'), /no-store/)
    return reply
  }
  const post = (extra, chunks = [packet]) =>
    request('POST', '/post', { ...upload, ...extra }, chunks)
  return { calls, clock, request, post }
}

test('only the studio origin can preflight the matching write method', async () => {
  const { calls, request } = setup()
  const options = (path, method, site = origin) =>
    request('OPTIONS', path, {
      origin: site,
      'access-control-request-method': method,
    })
  const foreign = await options('/post', 'POST', origin + '.example')
  assert.equal(foreign.status, 403)
  assert.equal(foreign.headers.has('access-control-allow-origin'), false)
  for (const [path, method] of [
    ['/post', 'POST'],
    ['/post/' + 'a'.repeat(32), 'DELETE'],
  ]) {
    const allowed = await options(path, method)
    assert.equal(allowed.status, 204)
    assert.equal(allowed.headers.get('access-control-allow-origin'), origin)
    assert.equal(allowed.headers.get('access-control-allow-methods'), method)
    assert.equal((await options(path, 'PUT')).status, 405)
  }
  assert.equal(calls.length, 0)
})

test('bad origin, missing or unknown stamp, malformed headers and expired batch never open the stream or call the database', async () => {
  const { post, calls, clock } = setup()
  for (const [extra, status] of [
    [{ origin: undefined }, 403],
    [{ origin: origin + '.example' }, 403],
    [{ authorization: undefined }, 401],
    [{ authorization: 'Bearer ' + 'Z'.repeat(20) }, 401],
    [{ 'x-post-nonce': 'short' }, 400],
    [{ 'x-gift-days': '365' }, 400],
    [{ 'content-type': 'text/html' }, 415],
  ]) {
    const reply = await post(extra)
    assert.equal(reply.status, status)
    assert.equal(reply.streamOpened, false)
  }
  clock.now = 30 * day
  const expired = await post()
  assert.equal(expired.status, 401)
  assert.equal(expired.streamOpened, false)
  assert.equal(calls.length, 0)
})

test('1.5 MiB applies to declared and streamed bytes, bad packets count toward the per-stamp throttle', async () => {
  const { post, calls, clock } = setup()
  const max = 1572864
  const tooLarge = await post({ 'content-length': String(max + 1) })
  assert.equal(tooLarge.status, 413)
  assert.equal(tooLarge.streamOpened, false)
  assert.equal(
    (await post({}, [Buffer.alloc(max), Buffer.alloc(1)])).status,
    413,
  )
  assert.equal((await post({}, [packet.subarray(0, -1)])).status, 400)
  const limited = await post()
  assert.equal(limited.status, 429)
  assert.equal(limited.headers.get('retry-after'), '60')
  assert.equal(limited.streamOpened, false)
  clock.now += 60000
  assert.equal((await post({ 'content-encoding': 'gzip' })).status, 415)
  assert.equal(calls.length, 0)
})

test('unissued IDs and untrusted revocation proofs never reach storage', async () => {
  const { request, calls } = setup()
  const id = '0'.repeat(32)
  for (const path of ['/post/g/' + id, '/post/data/' + id, '/post/data/bad']) {
    assert.equal((await request('GET', path)).status, 404)
  }
  assert.equal(
    (
      await request('DELETE', '/post/' + id, {
        origin,
        authorization: 'Bearer ' + '0'.repeat(64),
      })
    ).status,
    403,
  )
  assert.equal(calls.length, 0)
})

test('retries keep the receipt and initial expiry, readers only get the card, only the sender can revoke', async () => {
  // Emulate transactional responses in memory. No cloud configuration or network.
  let record
  const { post, calls, clock, request } = setup(
    (op, id, proof, body, expires) => {
      if (op === 'put') {
        record ??= { proof, body, expires }
        return record.proof === proof
          ? { code: 201, expires: record.expires }
          : { code: 409 }
      }
      if (op === 'get')
        return record ? { code: 200, body: record.body } : { code: 410 }
      if (op === 'delete' && proof === record.proof) {
        record = null
        return { code: 204 }
      }
    },
  )
  const sent = await post({}, [packet.subarray(0, 2), packet.subarray(2)])
  assert.equal(sent.status, 201)
  const receipt = JSON.parse(sent.body)
  const { id, key, expires } = receipt
  assert.match(id, /^[a-f0-9]{32}$/)
  assert.match(key, /^[a-f0-9]{64}$/)
  assert.equal(expires, 7 * day)
  assert.equal(record.proof, digest(key))
  assert.equal(Buffer.from(record.body, 'base64').includes(packet), false)
  clock.now += 5000
  assert.deepEqual(JSON.parse((await post()).body), receipt)
  assert.equal((await post({ 'x-post-nonce': '2'.repeat(32) })).status, 409)
  const shell = '/post/g/' + id + '?from=singlemessage'
  const data = '/post/data/' + id
  const revoke = (token, site = origin) =>
    request('DELETE', '/post/' + id, {
      origin: site,
      authorization: 'Bearer ' + token,
    })
  const preview = await request('HEAD', shell)
  assert.equal(preview.status, 200)
  assert.equal(preview.body.length, 0)
  assert.match(
    (await request('GET', shell)).headers.get('content-security-policy'),
    /connect-src 'self'/,
  )
  assert.equal((await request('HEAD', data)).status, 405)
  assert.equal(
    (await request('GET', data, { 'sec-fetch-site': 'cross-site' })).status,
    403,
  )
  assert.equal((await revoke(key, 'https://other.example')).status, 403)
  assert.equal((await revoke('f'.repeat(64))).status, 403)
  assert.equal(calls.length, 3)
  const read = await request('GET', data)
  assert.equal(read.status, 200)
  assert.deepEqual(read.body, packet)
  assert.equal(read.headers.get('cross-origin-resource-policy'), 'same-origin')
  assert.equal((await revoke(key)).status, 204)
  assert.equal(record, null)
  const afterRevoke = calls.length
  assert.equal((await request('GET', data)).status, 410)
  assert.equal(calls.length, afterRevoke)
})

test('a stale database cannot extend a 30-day letter, read bursts are capped, errors expose no details', async () => {
  let stored
  const { post, clock, request, calls } = setup(
    (op, id, proof, body, expires) => {
      if (op === 'put') {
        stored = body
        return { code: 201, expires }
      }
      if (!stored) throw Error('internal details')
      return { code: 200, body: stored }
    },
  )
  const { id, expires } = JSON.parse((await post({ 'x-gift-days': '30' })).body)
  assert.equal(expires, 30 * day)
  const read = () => request('GET', '/post/data/' + id)
  const original = stored
  stored = ''
  const error = await read()
  assert.equal(error.status, 503)
  assert.equal(error.body.length, 0)
  stored = original
  for (let i = 0; i < 5; i++) assert.equal((await read()).status, 200)
  assert.equal((await read()).status, 429)
  assert.equal(calls.length, 7)
  clock.now = expires
  assert.equal((await read()).status, 410)
})

test('four pending reads cap concurrent database calls, failures release all slots', async () => {
  let reject
  const waiting = new Promise((_, fail) => {
    reject = fail
  })
  const { calls, request, post } = setup((op, id, proof, body, expires) =>
    op === 'put' ? { code: 201, expires } : waiting,
  )
  const { id } = JSON.parse((await post()).body)
  const read = () => request('GET', '/post/data/' + id)
  const pending = Array.from({ length: 5 }, read)
  assert.equal(calls.length, 5)
  reject(Error('offline'))
  const results = await Promise.all(pending)
  assert.deepEqual(
    results.map((r) => r.status),
    [503, 503, 503, 503, 429],
  )
  assert.equal((await read()).status, 503)
  assert.equal(calls.length, 6)
})
