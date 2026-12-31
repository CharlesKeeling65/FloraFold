// Exercise the actual packaged HTML, CSP, resource list and JS file bridge.
// The reply handler is a test double, not the OS document picker.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
module.exports = async ({ browser, wk, media, area, password, errors }) => {
  const dir = 'mobile/ios/Studio/'
  const { files } = JSON.parse(fs.readFileSync(dir + 'files.json', 'utf8'))
  const root = wk
    ? 'https://ios.invalid/'
    : 'https://appassets.androidplatform.net/'
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    locale: 'zh-CN',
    hasTouch: true,
    isMobile: true,
    serviceWorkers: 'block',
    timezoneId: 'Asia/Shanghai',
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(15000)
  const requests = []
  await p.route(/^https?:/, (r) => {
    const req = r.request()
    const file = new URL(req.url()).pathname.slice(1)
    if (
      req.method() !== 'GET' ||
      !req.url().startsWith(root) ||
      !Object.hasOwn(files, file)
    ) {
      errors.push('unbundled request')
      return r.abort()
    }
    requests.push(file)
    return r.fulfill({
      path: dir + file,
      contentType: media[file.split('.').pop()],
    })
  })
  await p.addInitScript((apple) => {
    const messages = []
    window.testMessages = messages
    window.refusePart = true
    const send = (text) => {
      const item = JSON.parse(text)
      messages.push(item)
      if (item.op === 'part' && window.refusePart) {
        window.refusePart = false
        return false
      }
      return true
    }
    if (apple)
      Object.defineProperty(globalThis, 'webkit', {
        value: {
          messageHandlers: {
            flora: { postMessage: async (text) => send(text) },
          },
        },
      })
    else
      window.FloraAndroid = {
        appearance() {},
        readRoom() {
          return window.testRoom || null
        },
        writeRoom(value) {
          window.testRoom = value
          return true
        },
        send,
      }
    document.addEventListener(
      'securitypolicyviolation',
      (e) => (window.testCSP = e.violatedDirective),
    )
  }, wk)
  const tap = (selector) => p.locator(selector).first().tap()
  const move = (op) => tap('[data-move="' + op + '"]')
  const file = path.resolve(area, 'test-only.florafold')
  await p.goto(root + 'index.html#works')
  await tap('[data-transfer]')
  await p.locator('#libraryFile').setInputFiles(file)
  await p.fill('#unlock', password)
  await move('open')
  await move('restore')
  await move('library')
  await p.waitForSelector('#matches article')
  await tap('[data-transfer]')
  await move('send')
  await p.fill('#newPassword', password)
  await p.fill('#repeatPassword', password)
  await move('create')
  await move('save')
  await p.waitForSelector('dialog [role=alert]:not(:empty)')
  assert.deepEqual(
    await p.evaluate(() => testMessages.splice(0).map((m) => m.op)),
    ['begin', 'part', 'cancel'],
  )
  await move('save')
  await p.waitForFunction(
    () =>
      document.querySelector('[data-move=save]')?.textContent ===
      '再次保存到文件',
  )
  const messages = await p.evaluate(() => testMessages)
  const begin = messages.shift()
  assert.equal(begin.op, 'begin')
  assert.equal(begin.format, 'florafold')
  assert.match(begin.title, /^FloraFold_[0-9]{8}_[a-f0-9]{6}$/)
  assert.deepEqual(messages.pop(), { op: 'finish' })
  assert(messages.length > 1)
  const buffers = []
  let size = 0
  for (const chunk of messages) {
    assert.equal(chunk.op, 'part')
    assert.equal(chunk.start, size)
    assert(chunk.data.length <= 196608)
    const bytes = Buffer.from(chunk.data, 'base64')
    buffers.push(bytes)
    size += bytes.length
  }
  assert.equal(size, begin.bytes)
  const { readArchive } = await import('../studio/src/transfer-data.js')
  const incoming = await readArchive(new Blob([fs.readFileSync(file)]), {
    password,
  })
  const outgoing = await readArchive(new Blob(buffers), { password })
  assert.deepEqual(incoming.layout, outgoing.layout)
  assert.deepEqual(incoming.items, outgoing.items)
  if (!wk)
    assert.deepEqual(
      await p.evaluate(() => JSON.parse(testRoom)),
      incoming.layout.room,
    )
  assert.deepEqual(errors, [])
  assert.equal(await p.evaluate(() => window.testCSP), undefined)
  assert(!requests.includes('flowers.js'))
  console.log(
    'PASS packaged resources, CSP, JS bridge, interrupted export, cancel & retry',
    wk ? 'WebKit' : 'Android-like Chrome',
    size,
    'bytes',
    messages.length,
    'chunks',
  )
}
