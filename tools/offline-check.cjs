// A real origin is required to test service worker scope, CacheStorage and
// IndexedDB. Network is loopback only unless explicitly pointed at public Pages.
const { chromium } = require('playwright')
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
  const browser = await chromium.launch({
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
  const ctx = await browser.newContext({
    locale: 'zh-CN',
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  })
  const page = await ctx.newPage()
  page.setDefaultTimeout(live ? 150000 : 32000)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('response', (r) => {
    if (!r.ok() && r.status() >= 400)
      console.log('HTTP', r.status(), r.url().slice(0, 100))
  })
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
    if (!live) flaky = 2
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
    await ctx.setOffline(true)
    await page.goto(install + '?app')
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
    await page.reload()
    await saved()
    await tap('#roomEdit')
    await ready()
    await act('export')
    await page.waitForFunction(
      () => document.querySelector('#modal img')?.naturalWidth > 500,
    )
    console.log('PASS offline launch, arrange, save, reload and photograph')
    await page.goto(install)
    await page.locator('#remove').waitFor()
    await ctx.setOffline(false)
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
  }
}
run()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => server.close())
