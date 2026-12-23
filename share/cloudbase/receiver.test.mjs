import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { makeService } from '../service.mjs'
import { envelope, maxObjectBytes, readObject } from './envelope.mjs'
import { receiver } from './receiver.mjs'
import { cloudStore } from './sender.mjs'

const secret = randomBytes(32).toString('hex')
const storage = 'https://offline-test.tcloudbaseapp.com'
const studioOrigin = 'https://studio.example'
const html = '<script>void 0</script>'
const id = '1'.repeat(32)
const second = 'c'.repeat(32)
const key = randomBytes(32).toString('hex')
const week = 7 * 86400000
const month = 30 * 86400000

// The sender receives an already validated packet. Use opaque synthetic bytes
// in place of a person's text and images. The real decoder is tested separately.
const packet = Buffer.alloc(64, 0xa5)
function record(expiry) {
  const prefix = Buffer.alloc(40)
  prefix.writeDoubleBE(expiry)
  createHash('sha256').update(key).digest().copy(prefix, 8)
  return Buffer.concat([prefix, packet])
}

async function invoke(handler, method, url, headers = {}) {
  const reply = {
    headers: new Headers(),
    setHeader(name, value) {
      this.headers.set(name, value)
    },
    writeHead(status, fields = {}) {
      this.status = status
      for (const [k, v] of Object.entries(fields)) this.setHeader(k, v)
      return this
    },
    end(value) {
      this.body = Buffer.from(value ?? '')
    },
  }
  await handler(
    { method, url, headers, socket: { remoteAddress: '::1' } },
    reply,
  )
  return reply
}

// Run the actual file staging and ledger code. Only the hosting CLI and the
// receiver's upstream fetch are replaced. No server, credentials or DNS needed.
async function setup(t) {
  const folder = await mkdtemp(join(tmpdir(), 'florafold-ledger-test-'))
  t.after(() => rm(folder, { recursive: true, force: true }))
  const objects = new Map()
  const state = { now: 0, trial: true, verified: true, keep: false, reads: 0 }
  const client = {
    async checkTrial() {
      if (!state.trial) throw Error('Trial unavailable')
    },
    async run([group, action, target, ...args]) {
      assert.equal(group, 'hosting')
      if (action === 'delete') {
        assert.deepEqual(args, ['--yes'])
        if (!state.keep) objects.delete(target)
        return
      }
      assert.equal(action, 'deploy')
      assert.ok(args.includes('--verify'))
      const files = await readdir(target)
      assert.equal(files.length, 1)
      const name = files[0]
      assert.match(name, /^letter-[a-f0-9]{64}\.bin$/)
      objects.set(name, await readFile(join(target, name)))
      return { verified: state.verified, successCount: 1, failedCount: 0 }
    },
  }
  const request = async (url, options) => {
    state.reads++
    assert.equal(new URL(url).origin, storage)
    assert.equal(options.redirect, 'error')
    assert.equal(options.cache, 'no-store')
    const bytes = objects.get(new URL(url).pathname.slice(1))
    return bytes ? new Response(bytes) : new Response(null, { status: 404 })
  }
  const now = () => state.now
  const store = await cloudStore({ secret, storage }, folder, client, request)
  const sender = makeService({
    studioOrigin,
    storeFor: () => store,
    now,
    open: true,
  })
  const reader = receiver({ secret, storage, html, now, request })
  const read = (path, method = 'GET') => invoke(reader, method, path)
  const revoke = (origin = studioOrigin, bearer = key) =>
    invoke(sender, 'DELETE', '/api/gifts/' + id, {
      origin,
      authorization: 'Bearer ' + bearer,
    })
  return { state, store, objects, folder, read, revoke }
}

test('envelopes bind the receipt and reject changed or invalid data', () => {
  const box = envelope(secret)
  const plain = record(week)
  const sealed = box.seal(id, plain)
  assert.deepEqual(box.open(id, sealed), plain)
  assert.notDeepEqual(box.seal(id, plain), sealed)
  assert.throws(() => box.open(second, sealed))
  for (const i of [0, 1, 15, sealed.length - 1]) {
    const changed = Buffer.from(sealed)
    changed[i] ^= 1
    assert.throws(() => box.open(id, changed))
  }
  assert.throws(() => box.open(id, sealed.subarray(0, 32)))
  assert.throws(() => box.seal(id, Buffer.alloc(43)))
  assert.throws(() => box.seal(id, Buffer.alloc(maxObjectBytes)))
  assert.throws(() => box.name('../receipt'))
  assert.throws(() => envelope(''))
})

test('invalid storage origins fail before any upstream request', async () => {
  let calls = 0
  for (const origin of [
    'http://offline-test.tcloudbaseapp.com',
    storage + '.example',
    storage + '/path',
    storage + '?query=1',
  ]) {
    await assert.rejects(
      readObject(origin, 'letter.bin', () => calls++),
      /domain/,
    )
  }
  assert.equal(calls, 0)
})

test('storage failures and oversized bodies are distinct from missing objects', async () => {
  const load = (status, body = null, headers) =>
    readObject(
      storage,
      'letter.bin',
      async () => new Response(body, { status, headers }),
    )
  for (const status of [404, 410]) assert.equal(await load(status), null)
  await assert.rejects(load(503), /Storage response failed/)
  await assert.rejects(
    load(200, null, { 'content-length': maxObjectBytes + 1 }),
  )
  await assert.rejects(load(200, Buffer.alloc(maxObjectBytes + 1)), /Oversized/)
})

test('public routes serve only the viewer and read-only letter data', async (t) => {
  const { read, state } = await setup(t)
  for (const prefix of ['/', '/g/']) {
    const page = await read(prefix + id + '?from=singlemessage')
    assert.equal(page.status, 200)
    assert.equal(page.body.toString(), html)
    assert.match(
      page.headers.get('content-security-policy'),
      /connect-src 'self'/,
    )
  }
  for (const method of ['POST', 'DELETE', 'PUT', 'OPTIONS']) {
    assert.equal((await read('/g/data/' + id, method)).status, 405)
  }
  for (const path of [
    '/api/gifts',
    '/api/gifts/' + id,
    '/data/invalid',
    '/' + id + '/other',
  ]) {
    assert.equal((await read(path)).status, 404)
  }
  assert.equal(state.reads, 0)
})

test('only ciphertext leaves the publisher, only the packet reaches readers', async (t) => {
  const { store, objects, read } = await setup(t)
  const plain = record(week)
  await store.put(id, plain)
  assert.deepEqual(await store.get(id), plain.subarray(0, 40))
  const bytes = objects.get(envelope(secret).name(id))
  assert.ok(!bytes.includes(packet))
  const head = await read('/data/' + id, 'HEAD')
  assert.equal(head.status, 200)
  assert.equal(head.body.length, 0)
  assert.equal(Number(head.headers.get('content-length')), packet.length)
  const result = await read('/g/data/' + id + '/?from=timeline')
  assert.equal(result.status, 200)
  assert.deepEqual(result.body, packet)
  assert.match(result.headers.get('cache-control'), /no-store/)
  bytes[15] ^= 1
  const corrupt = await read('/data/' + id)
  assert.equal(corrupt.status, 503)
  assert.equal(corrupt.body.length, 0)
})

test('expiry blocks reading before local cleanup, leaving longer gifts intact', async (t) => {
  const { state, store, objects, read } = await setup(t)
  await store.put(id, record(week))
  await store.put(second, record(month))
  state.now = week - 1
  assert.equal(await store.sweep(state.now), 0)
  assert.equal((await read('/data/' + id)).status, 200)
  state.now++
  const expired = await read('/data/' + id)
  assert.equal(expired.status, 410)
  assert.equal(expired.body.length, 0)
  assert.equal(objects.size, 2)
  assert.equal(await store.sweep(state.now), 1)
  assert.equal(await store.get(id), null)
  assert.equal((await read('/data/' + id)).status, 404)
  assert.equal((await read('/data/' + second)).status, 200)
  assert.equal(await store.sweep(month), 1)
  assert.equal(objects.size, 0)
})

test('revocation requires the publishing origin and bearer, then confirmed deletion', async (t) => {
  const { store, state, revoke, read } = await setup(t)
  await store.put(id, record(week))
  assert.equal((await revoke('https://other.example')).status, 403)
  assert.equal((await revoke(studioOrigin, '0'.repeat(64))).status, 403)
  assert.equal(state.reads, 0)
  state.keep = true
  assert.equal((await revoke()).status, 503)
  assert.ok(await store.get(id))
  state.keep = false
  assert.equal((await revoke()).status, 204)
  assert.equal(await store.get(id), null)
  assert.equal((await read('/data/' + id)).status, 404)
})

test('failed free tier checks prevent upload, deletion and cleanup', async (t) => {
  const { state, store, objects, folder } = await setup(t)
  state.trial = false
  await assert.rejects(store.put(id, record(week)), /Trial unavailable/)
  assert.deepEqual(await readdir(folder), [])
  assert.equal(objects.size, 0)
  state.trial = true
  await store.put(id, record(week))
  state.trial = false
  await assert.rejects(store.remove(id), /Trial unavailable/)
  await assert.rejects(store.sweep(week), /Trial unavailable/)
  assert.ok(await store.get(id))
  assert.equal(objects.size, 1)
})

test('an unverified upload is never acknowledged and remains eligible for cleanup', async (t) => {
  const { state, store, objects } = await setup(t)
  state.verified = false
  await assert.rejects(store.put(id, record(week)), /Upload not verified/)
  assert.equal(await store.sweep(week), 1)
  assert.equal(objects.size, 0)
})
