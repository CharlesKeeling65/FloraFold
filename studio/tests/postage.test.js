import test from 'node:test'
import assert from 'node:assert/strict'
import {
  mountStamp,
  normalizeStamp,
  pendingStamp,
  stampOrigin,
  stampRetry,
} from '../src/postage.js'
import { linkPanel } from '../src/gift-links.js'

function mockGlobal(t, name, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, name)
  Object.defineProperty(globalThis, name, { configurable: true, value })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, name, previous)
    else delete globalThis[name]
  })
}

const code = 'ABC23'.repeat(4)
test('accepts grouped invitation codes and rejects incomplete or ambiguous input', () => {
  assert.equal(normalizeStamp(' ａｂｃ２３-abc23 abc23-abc23 '), code)
  for (const value of [
    code + 'A',
    code.slice(1),
    null,
    ...'IO10'.split('').map((c) => c + code.slice(1)),
  ])
    assert.equal(normalizeStamp(value), '')
})

test('only a bare HTTPS origin enables the public sender, local configuration takes precedence', (t) => {
  const gateway = 'https://post.example'
  for (const origin of [
    'http://post.example',
    gateway + '/post',
    'https://user@post.example',
    gateway + '?stamp',
  ])
    assert.equal(stampOrigin(origin), '')
  const meta = {}
  mockGlobal(t, 'document', { querySelector: (s) => meta[s] })
  assert.doesNotMatch(linkPanel(), /id="publish"/)
  meta['meta[name="gift-stamps"]'] = { content: gateway }
  assert.match(linkPanel(), /id="stamp"/)
  assert.match(linkPanel(), /href="\.\/sent.html"/)
  meta['meta[name="gift-server"]'] = { content: 'http://127.0.0.1:4186' }
  assert.doesNotMatch(linkPanel(), /id="stamp"/)
  assert.match(linkPanel(), /本机试用/)
})

test('scanned stamps and retry credentials are cleared together on delivery', async (t) => {
  const session = new Map([[pendingStamp, code]])
  mockGlobal(t, 'sessionStorage', {
    getItem: (key) => session.get(key) ?? null,
    setItem: (key, value) => session.set(key, value),
    removeItem: (key) => session.delete(key),
  })
  const fields = {
    '#stamp': { blur() {}, focus() {} },
    '#replace-stamp': {},
    '#stamp-tip': {},
  }
  const stamp = mountStamp({ querySelector: (s) => fields[s] })
  assert.equal(stamp.code(), code)
  assert.ok(fields['#stamp'].hidden)
  const first = await stampRetry(stamp.code())
  assert.match(first.nonce, /^[a-f0-9]{32}$/)
  assert.equal((await stampRetry(code)).nonce, first.nonce)
  const second = await stampRetry('Z' + code.slice(1))
  assert.notEqual(second.nonce, first.nonce)
  assert.equal((await stampRetry(code)).nonce, first.nonce)
  first.clear()
  stamp.clear()
  assert.equal(stamp.code(), '')
  assert.equal(session.size, 1)
  assert.ok(!JSON.stringify([...session]).includes(code))
  second.clear()
  assert.equal(session.size, 0)
})

test('retry remains possible in this page when storage is unavailable', async (t) => {
  mockGlobal(t, 'sessionStorage', undefined)
  const attempt = await stampRetry(code)
  assert.equal((await stampRetry(code)).nonce, attempt.nonce)
  attempt.clear()
  const next = await stampRetry(code)
  assert.notEqual(next.nonce, attempt.nonce)
  next.clear()
})
