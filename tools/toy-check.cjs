// Exercise only the extracted Toy package. No SDK, login or third-party hosts.
// Run from the repository root after building dist/toy.
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const { chromium } = require('playwright')
const dir = path.resolve('dist/toy')
const out = path.resolve('dist/toy-review')
const prefix = '/creator/preview/flower/'
const report = { photos: [], errors: [], requests: [], complete: false }
const file = (name) => path.join(out, name)
const mime = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
}

function serverForBuild() {
  const files = new Map()
  function visit(folder) {
    for (const f of fs.readdirSync(folder, { withFileTypes: true })) {
      const absolute = path.join(folder, f.name)
      if (f.isDirectory()) visit(absolute)
      else if (f.isFile()) {
        const relative = path.relative(dir, absolute).split(path.sep).join('/')
        files.set(prefix + relative, absolute)
      }
    }
  }
  visit(dir)
  assert(
    files.has(prefix + 'index.html'),
    'Build or extract the Toy ZIP into dist/toy first',
  )
  return http.createServer((req, res) => {
    const key = new URL(req.url, 'http://127.0.0.1').pathname
    const name = files.get(key === prefix ? prefix + 'index.html' : key)
    if (req.method !== 'GET' || !name) return res.writeHead(404).end()
    const size = fs.statSync(name).size
    res.writeHead(200, {
      'Content-Type': mime[path.extname(name)] || 'application/octet-stream',
      'Content-Length': size,
    })
    fs.createReadStream(name)
      .on('error', () => res.destroy())
      .pipe(res)
  })
}

const action = (p, a) => p.locator('[data-act="' + a + '"]:visible').first()
const click = (p, a) => action(p, a).click()
const tap = (p, a) => action(p, a).tap()
const count = async (p, n) =>
  assert.equal(await p.locator('#tabs b').textContent(), String(n))
const shot = (p, name) => p.screenshot({ path: file(name + '.png') })
async function ready(p) {
  await p.waitForTimeout(100)
  await p.waitForFunction(
    () =>
      !document.querySelector('#boot, #switchProject[open]') &&
      document.querySelector('#lighting')?.dataset.state === 'ready' &&
      document.querySelector('#stage canvas')?.dataset.elasticActive !== '1',
  )
  await p.waitForTimeout(140)
}
async function boundary(p) {
  const unsafe = await p.evaluate(() => [
    ...Array.from(
      document.querySelectorAll('[data-act]'),
      (e) => e.dataset.act,
    ).filter((a) => ['open', 'save', 'title', 'rename', 'gift'].includes(a)),
    ...Array.from(
      document.querySelectorAll(
        'textarea, input:not([type]), input[type=text], input[type=search], input[type=file], [contenteditable=true], iframe, form',
      ),
      (e) => e.id || e.nodeName,
    ),
    ...Array.from(document.links)
      .filter(
        (a) =>
          !['blob:', 'data:'].includes(a.protocol) &&
          a.origin !== location.origin,
      )
      .map((a) => a.hostname),
  ])
  assert.deepEqual(
    unsafe,
    [],
    'Unexpected input, external link or full-edition control',
  )
}
async function launchPage(browser, root, mobile = false) {
  const p = await browser.newPage({
    acceptDownloads: true,
    locale: 'zh-CN',
    serviceWorkers: 'block',
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 940 },
    hasTouch: mobile,
    isMobile: mobile,
    colorScheme: mobile ? 'dark' : 'light',
  })
  p.on('pageerror', (e) => report.errors.push(e.message.slice(0, 240)))
  p.on('console', (e) => {
    if (e.type() === 'error') report.errors.push(e.text().slice(0, 240))
  })
  p.on('dialog', (d) => d.accept())
  p.on('response', (res) => {
    if (res.status() >= 400)
      report.errors.push(
        'HTTP ' + res.status() + ' ' + new URL(res.url()).pathname,
      )
  })
  await p.context().route('**/*', (route) => {
    const url = route.request().url()
    if (url.startsWith(root)) {
      report.requests.push(new URL(url).pathname)
      return route.continue()
    }
    if (/^(?:blob|data):/.test(url)) return route.continue()
    report.errors.push('Blocked ' + new URL(url).origin)
    return route.abort()
  })
  if (p.context().routeWebSocket)
    await p.context().routeWebSocket('**/*', (ws) => {
      report.errors.push('Blocked WebSocket')
      ws.close()
    })
  await p.goto(root + 'index.html' + (mobile ? '#blank' : ''))
  await ready(p)
  await boundary(p)
  const gl = await p.locator('#stage canvas').evaluate((canvas) => {
    const ctx = canvas.getContext('webgl2')
    if (!ctx || ctx.isContextLost()) return null
    return ctx.getParameter(ctx.VERSION)
  })
  assert.match(gl || '', /WebGL 2/)
  report[mobile ? 'touch' : 'desktop'] = {
    gl,
    renderer: await p.locator('#renderer').textContent(),
    emulated: mobile,
  }
  return p
}

async function photo(p, name, width) {
  await ready(p)
  await click(p, 'export')
  await p.waitForFunction(
    () => document.querySelector('#modal img')?.naturalHeight === 1600,
  )
  await boundary(p)
  const stats = await p.locator('#modal img').evaluate((img) => {
    const c = document.createElement('canvas')
    c.width = c.height = 48
    const ctx = c.getContext('2d')
    ctx.drawImage(img, 0, 0, 48, 48)
    const pixels = ctx.getImageData(0, 0, 48, 48).data
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      colors: new Set(new Uint32Array(pixels.buffer)).size,
    }
  })
  assert.equal(stats.width, width)
  assert(stats.colors > 125, 'An empty or flat preview was exported')
  const pending = p.waitForEvent('download')
  await click(p, 'png')
  const image = fs.readFileSync(await (await pending).path())
  assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(image.readUInt32BE(16), width)
  assert.equal(image.readUInt32BE(20), 1600)
  fs.writeFileSync(file(name + '.png'), image)
  if (await p.locator('dialog[open]').count()) await click(p, 'close')
  report.photos.push({
    name,
    ...stats,
    sha256: createHash('sha256').update(image).digest('hex'),
  })
  console.log(name, stats)
}

async function desktop(p) {
  for (const [scene, stems] of [
    [4, 7],
    [1, 22],
    [5, 15],
    [2, 25],
    [3, 10],
    [6, 25],
    [7, 17],
  ]) {
    if (scene === 1) {
      // A filtered asset may be returned as an empty script with HTTP 200.
      // Keep the previous work until the complete set is available.
      await p.route(
        '**/bloom-1-0.js',
        (r) =>
          r.fulfill({ status: 200, contentType: 'text/javascript', body: ' ' }),
        { times: 1 },
      )
      await click(p, 'sample:1')
      await p.getByRole('button', { name: '重试' }).waitFor()
      await count(p, 7)
      await p.locator('#acceptProject').click()
      report.retry = true
    } else if (scene !== 4) {
      await click(p, 'new')
      const samples = p.locator('#modal .sample')
      assert.equal(await samples.count(), 7)
      const sources = await samples.evaluateAll(async (buttons) =>
        Promise.all(
          buttons.map(async (btn) => {
            const img = btn.querySelector('img')
            await img.decode()
            return img.src
          }),
        ),
      )
      assert.equal(new Set(sources).size, 7)
      if (scene === 2) await shot(p, 'gallery')
      await p.locator('#modal [data-act="sample:' + scene + '"]').click()
    }
    await ready(p)
    await count(p, stems)
    if (scene === 4) assert(!report.requests.some((x) => /bloom-[15]-/.test(x)))
    await shot(p, 'studio-' + scene)
    await photo(p, 'photo-' + scene, [1, 4, 5].includes(scene) ? 1200 : 1600)
  }
  assert.equal(new Set(report.photos.map((f) => f.sha256)).size, 7)
  await click(p, 'new')
  await click(p, 'sample:4')
  await ready(p)
  await click(p, 'spacing:auto')
  for (const key of ['guard', 'elastic']) {
    for (const expected of ['false', 'true']) {
      if ((await action(p, key).getAttribute('aria-pressed')) !== expected)
        await click(p, key)
      assert.equal(await action(p, key).getAttribute('aria-pressed'), expected)
    }
  }
  await ready(p)
  const box = await p.locator('#stage canvas').boundingBox()
  // Reproduce the measured 1440 × 940 contact route relative to the canvas.
  const x = Math.round(box.x + box.width / 2 - 83),
    y = Math.round(box.y + box.height / 2 - 45)
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + 60, y + 29, { steps: 52 })
  await p.mouse.up()
  await ready(p)
  report.heldMm = Number(
    await p.locator('#stage canvas').getAttribute('data-elastic-mm'),
  )
  assert(
    report.heldMm > 0 && report.heldMm <= 12.5,
    'Expected hydrangea compression',
  )
  await shot(p, 'hydrangea')
  await click(p, 'undo')
  await ready(p)
  assert.equal(
    Number(await p.locator('#stage canvas').getAttribute('data-elastic-mm')),
    0,
  )
  await click(p, 'freeStart')
  await p.locator('#retainProject').click()
  await count(p, 7)
  await click(p, 'freeStart')
  await p.locator('#acceptProject').click()
  await ready(p)
  await count(p, 0)
  await boundary(p)
  assert.equal(await p.locator('#cards button.card').count(), 27)
  assert.equal(await p.locator('#shelfCount').textContent(), '27 组 · 75 款')
  await shot(p, 'library')
  await click(p, 'role:leaf')
  assert.equal(await p.locator('#cards button.card').count(), 7)
  await click(p, 'role:all')
  for (const t of [12, 21, 33, 38]) await click(p, 'add:' + t)
  await ready(p)
  await count(p, 4)
  await shot(p, 'vase')
  await click(p, 'forms:12')
  await shot(p, 'forms')
  await click(p, 'chooseAdd:55')
  await ready(p)
  await count(p, 5)
  const slide = async (key, value) => {
    await p.locator('[data-range="' + key + '"]').evaluate((el, n) => {
      el.value = n
      for (const type of ['input', 'change'])
        el.dispatchEvent(new Event(type, { bubbles: true }))
    }, value)
    await ready(p)
  }
  await slide('bloom', 0.24)
  await click(p, 'containers')
  await click(p, 'vessel:small')
  await ready(p)
  await shot(p, 'small')
  await click(p, 'containers')
  await click(p, 'vessel:mini')
  await click(p, 'wrap')
  await slide('spread', 1.3)
  await click(p, 'fitPaper')
  await ready(p)
  await shot(p, 'mini')
  await click(p, 'bouquet')
  await click(p, 'wrap')
  await click(p, 'shape:1')
  await ready(p)
  await shot(p, 'wrap')
  await click(p, 'photo')
  await click(p, 'afMode:group')
  await ready(p)
  await boundary(p)
  await shot(p, 'camera')
  await photo(p, 'photo-free', 1600)
}

async function coldMix(p, root) {
  // The initial catalogue does not contain the cutting geometry of other
  // bouquets. Try a new stem and then a replacement from the third source.
  await p.goto(root + 'index.html?mix=1#4')
  await ready(p)
  const shards = () =>
    p.evaluate(() =>
      Object.values(globalThis.FloraFoldPack.scenes)
        .filter((doc) => doc.chunks[0].bytes)
        .map((doc) => doc.num),
    )
  assert.deepEqual(await shards(), [4])
  await click(p, 'forms:12')
  await click(p, 'chooseAdd:12')
  await ready(p)
  await count(p, 8)
  assert.deepEqual(await shards(), [1, 4])
  await p.route(
    '**/bloom-5-0.js',
    (r) =>
      r.fulfill({ status: 200, contentType: 'text/javascript', body: ' ' }),
    { times: 1 },
  )
  await click(p, 'variant')
  await click(p, 'change:49')
  await p.getByRole('button', { name: '重试' }).waitFor()
  await count(p, 8)
  const label = () => p.locator('.summary h3').textContent()
  const before = await label()
  await p.locator('#acceptProject').click()
  await ready(p)
  assert.deepEqual(await shards(), [1, 4, 5])
  assert.notEqual(await label(), before)
  await click(p, 'undo')
  await ready(p)
  assert.equal(await label(), before)
  await count(p, 8)
  report.crossSource = true
  for (const [n, total] of [
    [2, 25],
    [3, 10],
    [6, 25],
    [7, 17],
  ]) {
    await p.goto(root + 'index.html?direct=' + n + '#' + n)
    await ready(p)
    await count(p, total)
    await boundary(p)
  }
  report.directLinks = true
}

async function mobile(p) {
  await count(p, 0)
  assert(
    await p.evaluate(
      () =>
        getComputedStyle(document.documentElement).colorScheme.includes(
          'dark',
        ) && document.documentElement.scrollWidth <= innerWidth,
    ),
  )
  await tap(p, 'mobile:lib')
  await shot(p, 'mobile-library')
  await tap(p, 'starter')
  await ready(p)
  await count(p, 3)
  const cdp = await p.context().newCDPSession(p)
  const rect = await p.locator('#stage canvas').boundingBox()
  const touch = (type, ...touchPoints) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const a = {
    x: rect.x + rect.width / 2 - 4,
    y: rect.y + rect.height / 2 - 56,
    id: 1,
  }
  await touch('touchStart', a)
  for (let i = 1; i <= 6; i++)
    await touch('touchMove', { ...a, x: a.x + 7 * i, y: a.y - 3 * i })
  await touch('touchEnd')
  await ready(p)
  await tap(p, 'undo')
  await ready(p)
  await count(p, 3) // Undo must revert a touch drag, not remove the starter trio.
  await tap(p, 'mobile:adjust')
  await shot(p, 'mobile-adjust')
  await tap(p, 'mobile:photo')
  await ready(p)
  await boundary(p)
  await shot(p, 'mobile-camera')
  await tap(p, 'export')
  await p.waitForFunction(
    () => document.querySelector('#modal img')?.naturalHeight === 1600,
  )
  await boundary(p)
  await shot(p, 'mobile-print')
  await tap(p, 'png')
  await p.locator('dialog.printLarge #print').waitFor()
  await shot(p, 'mobile-photo-full')
  await p.locator('#print').tap()
  assert.equal(await p.locator('dialog.printLarge').count(), 0)
  report.touch.dragUndo = true
  await tap(p, 'close')
  await p.setViewportSize({ width: 360, height: 740 })
  await tap(p, 'new')
  await tap(p, 'sample:4')
  await p.locator('#acceptProject').tap()
  await ready(p)
  await count(p, 7)
  await boundary(p)
  await shot(p, 'mobile-bouquet')
  await p.setViewportSize({ width: 844, height: 390 })
  await ready(p)
  await shot(p, 'mobile-landscape')
  const layout = await p.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    usable: document.querySelector('#stage canvas').getBoundingClientRect()
      .height,
  }))
  assert(layout.overflow <= 0 && layout.usable > 100)
  report.touch.landscape = layout
}

;(async () => {
  fs.mkdirSync(out, { recursive: true })
  const server = serverForBuild()
  let browser, page
  try {
    await new Promise((resolve, reject) =>
      server.once('error', reject).listen(0, '127.0.0.1', resolve),
    )
    const root = 'http://127.0.0.1:' + server.address().port + prefix
    const args = [
      '--no-first-run',
      '--disable-background-networking',
      '--disable-sync',
      '--enable-gpu',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    ]
    if (process.env.VK_ICD_FILENAMES)
      args.push(
        '--use-gl=angle',
        '--use-angle=vulkan',
        '--enable-features=Vulkan',
        '--use-vulkan=native',
        '--disable-software-rasterizer',
      )
    browser = await chromium.launch({
      headless: true,
      chromiumSandbox: true,
      executablePath: process.env.CHROME_BIN,
      args,
    })
    report.chrome = browser.version()
    page = await launchPage(browser, root)
    await desktop(page)
    await coldMix(page, root)
    await page.close()
    page = await launchPage(browser, root, true)
    await mobile(page)
    assert.deepEqual(report.errors, [])
    report.complete = true
    console.log(
      'Toy local desktop and emulated touch checks passed',
      report.desktop.renderer,
    )
  } catch (e) {
    if (page && !page.isClosed()) await shot(page, 'failure').catch(() => {})
    throw e
  } finally {
    await browser?.close()
    server.close()
    fs.writeFileSync(
      file('report.json'),
      JSON.stringify(report, null, 2) + '\n',
    )
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 900))
  process.exitCode = 1
})
