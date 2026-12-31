// A real origin is required to test service worker scope, CacheStorage and
// IndexedDB. Network is loopback only unless explicitly pointed at public Pages.
const { chromium, webkit } = require('playwright')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const { createHash } = require('node:crypto')
const catalog = JSON.parse(fs.readFileSync('docs/offline.json', 'utf8'))
const allowed = new Set([
  ...Object.keys(catalog.files),
  'sw.js',
  'offline.json',
])
const mime = {
  js: 'text/javascript',
  webmanifest: 'application/manifest+json',
  html: 'text/html',
  json: 'application/json',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  png: 'image/png',
}
const live = process.argv.includes('--pages')
const useWebKit = process.argv.includes('--webkit')
assert(!live || !useWebKit, 'Use the loopback server for WebKit shutdown tests')
let flaky = 0
let broken = false,
  count = 0
const server = http.createServer((r, s) => {
  const pathname = r.url.split('?')[0]
  const name = pathname.slice('/FloraFold/'.length) || 'index.html'
  if (!pathname.startsWith('/FloraFold/') || !allowed.has(name))
    return s.writeHead(404).end()
  let data = fs.readFileSync('docs/' + name)
  if (r.url.includes('?offline-file=')) {
    count++
    if (name === 'flowers.js' && flaky > 0) {
      flaky--
      return s.writeHead(503).end()
    }
  }
  if (broken && name === 'offline.json') {
    const changed = {
      ...catalog,
      id: '0'.repeat(20),
      files: { ...catalog.files, 'index.html': '0'.repeat(64) },
    }
    data = Buffer.from(JSON.stringify(changed))
  }
  s.writeHead(200, {
    'Content-Type': mime[name.split('.').pop()],
    'Cache-Control': 'no-store',
  })
  s.end(data)
})
async function run() {
  for (const [path, digest] of Object.entries(catalog.files))
    assert.equal(
      createHash('sha256')
        .update(fs.readFileSync('docs/' + path))
        .digest('hex'),
      digest,
    )
  if (!live)
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = live
    ? 'https://charleskeeling65.github.io/FloraFold/'
    : 'http://127.0.0.1:' + server.address().port + '/FloraFold/'
  const mobile = {
    locale: 'zh-CN',
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  }
  const temp = useWebKit
    ? fs.mkdtempSync(join(tmpdir(), 'florafold-webkit-'))
    : null
  let browser = useWebKit
    ? await webkit.launchPersistentContext(temp, mobile)
    : await chromium.launch({
        executablePath: process.env.CHROME_BIN,
        chromiumSandbox: true,
        args: process.env.VK_ICD_FILENAMES
          ? [
              '--disable-background-networking',
              '--use-gl=angle',
              '--use-angle=vulkan',
              '--enable-gpu',
              '--use-vulkan=native',
              '--enable-features=Vulkan',
              '--disable-software-rasterizer',
            ]
          : ['--enable-unsafe-swiftshader'],
      })
  const errors = []
  const ctx = useWebKit ? browser : await browser.newContext(mobile)
  async function tab(context) {
    const page = await context.newPage()
    page.setDefaultTimeout(live ? 150000 : 45000)
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('response', (r) => {
      if (!r.ok() && r.status() >= 400)
        console.log('HTTP', r.status(), r.url().slice(0, 100))
    })
    return page
  }
  let page = await tab(ctx)
  async function launchOffline() {
    if (useWebKit) {
      await browser.close()
      browser = await webkit.launchPersistentContext(temp, mobile)
      page = await tab(browser)
      assert(!server.listening)
      console.log('WebKit restarted with test origin closed')
    }
    await page.goto(install + '?app', { waitUntil: 'commit' })
  }
  const tap = (q) => page.locator(q).first().tap()
  const act = (a) => tap('[data-act=' + a + ']:visible')
  const room = () =>
    page.waitForFunction(() => document.querySelector('#roomEdit'))
  const ready = () =>
    page.waitForFunction(
      () =>
        !document.querySelector('#boot,#stage[aria-busy=true]') &&
        document.querySelector('#lighting')?.dataset.state === 'ready',
    )
  const install = base + 'install.html'
  try {
    await page.goto(base + '?v=' + catalog.version + '#room')
    await room()
    assert.equal(count, 0)
    await tap('.installation')
    await page.locator('#download').waitFor()
    await page.screenshot({
      path: 'dist/install.png',
      scale: 'css',
      fullPage: true,
    })
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    if (!live) {
      await tap('#download')
      await tap('#stop')
      await page.locator('#download').waitFor()
      assert.match(await page.locator('#status').innerText(), /取消/)
      assert.equal(
        await page.evaluate(async () => (await caches.keys()).length),
        0,
      )
    }
    if (!live) {
      // Simulate an engine that resolves a cache write but loses the entry.
      await page.evaluate(() => {
        const put = Cache.prototype.put
        Cache.prototype.put = function (key, body) {
          if (String(key).includes('botany/')) {
            Cache.prototype.put = put
            return Promise.resolve()
          }
          return put.call(this, key, body)
        }
      })
      await tap('#download')
      await page.locator('#download').waitFor()
      assert.match(await page.locator('#status').innerText(), /无法读回/)
      assert(await page.locator('#enter').isHidden())
      assert.equal(
        await page.evaluate(async () => (await caches.keys()).length),
        0,
      )
      console.log('PASS rejected a successful but unreadable cache write')
      flaky = 2
    }
    await tap('#download')
    await page.waitForFunction(
      () =>
        !document.querySelector('#enter').hidden ||
        !document.querySelector('#download').hidden,
    )
    assert.match(await page.locator('#status').innerText(), /已就绪/)
    const entries = await page.evaluate(async () => {
      const cachesHere = (await caches.keys()).filter((c) => c.includes('@'))
      return Promise.all(
        cachesHere.map(
          async (c) => (await (await caches.open(c)).keys()).length,
        ),
      )
    })
    assert.deepEqual(entries, [Object.keys(catalog.files).length])
    console.log('PASS explicit install', entries)
    if (!live) {
      assert.equal(flaky, 0)
      console.log('PASS per-file recovery after 2 temporary network failures')
      broken = true
      await tap('#check')
      await tap('#download')
      await page.waitForFunction(() =>
        document.querySelector('#status').innerText.includes('校验失败'),
      )
      assert(await page.locator('#enter').isVisible())
      broken = false
      console.log('PASS atomic update rollback and cancellation')
    }
    if (live) await ctx.setOffline(true)
    else {
      await new Promise((resolve) => {
        server.close(resolve)
        server.closeAllConnections()
      })
      assert(!server.listening)
      console.log('PASS local test origin closed')
    }
    await launchOffline()
    await room()
    await tap('[data-place="1"]')
    await tap('#roomEdit[data-start=lotus]')
    await ready()
    await act('store')
    await page.locator('#storeName').fill('断网荷风')
    await page.waitForSelector('#storePreview img')
    await act('write')
    await act('exhibit')
    await tap('[data-spot="2"]')
    const saved = () =>
      page.waitForFunction(
        () => document.querySelector('#roomName')?.textContent === '断网荷风',
      )
    await saved()
    if (useWebKit) await launchOffline()
    else await page.reload()
    await saved()
    if (catalog.files['transfer.js']) {
      await tap('nav a[href="#works"]')
      await tap('[data-transfer]')
      await tap('[data-move=send]')
      const password = '断网试用 · 荷叶与花'
      for (const id of ['newPassword', 'repeatPassword'])
        await page.fill('#' + id, password)
      await tap('[data-move=create]')
      await page.waitForSelector('#saveLibrary')
      // Feed the produced Blob back through the standard file input, still
      // with no network or local server. Never transfer the password by URL.
      await page.evaluate(async () => {
        const link = document.querySelector('#saveLibrary')
        const file = new File(
          [await (await fetch(link.href)).blob()],
          link.download,
        )
        const data = new DataTransfer()
        data.items.add(file)
        globalThis.testFiles = data.files
      })
      await tap('[data-move=done]')
      await page.waitForSelector('[data-move=load]')
      await page.evaluate(() => {
        const input = document.querySelector('#libraryFile')
        input.files = globalThis.testFiles
        delete globalThis.testFiles
        input.dispatchEvent(new Event('change'))
      })
      await page.fill('#unlock', password)
      await tap('[data-move=open]')
      await tap('[data-move=noop]')
      await tap('nav a[href="#room"]')
      await tap('[data-place="2"]')
      await saved()
      console.log(
        'PASS offline encrypted library export, reopen and deduplicate',
      )
    }
    await tap('#roomEdit')
    await ready()
    await act('export')
    await page.waitForFunction(
      () => document.querySelector('#modal img')?.naturalWidth > 500,
    )
    console.log('PASS offline launch, arrange, save, reload and photograph')
    await page.goto(install)
    await page.locator('#remove').waitFor()
    if (live) await ctx.setOffline(false)
    else
      await new Promise((resolve) =>
        server.listen(Number(new URL(base).port), '127.0.0.1', resolve),
      )
    page.once('dialog', (d) => d.accept())
    await tap('#remove')
    await page.locator('#download').waitFor()
    assert.equal(
      await page.evaluate(async () => (await caches.keys()).length),
      0,
    )
    await page.goto(base + '#room')
    await saved()
    assert.deepEqual(errors, [])
    console.log('PASS clearing resources preserves saved works and room')
  } catch (error) {
    console.log(
      'AT',
      page.url(),
      (
        await page
          .locator('body')
          .innerText({ timeout: 1500 })
          .catch(() => '')
      ).slice(0, 270),
      errors,
    )
    await page
      .screenshot({ path: 'dist/offline-error.png', scale: 'css' })
      .catch(() => {})
    throw error
  } finally {
    await browser.close()
    if (temp) fs.rmSync(temp, { recursive: true, force: true })
  }
}
run()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => server.close())
