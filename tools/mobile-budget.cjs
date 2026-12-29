// npm run build, then node tools/mobile-budget.cjs path/to/older/studio.html
// Count submitted work. Do not infer watts, physical memory or iOS latency.
const { chromium } = require('playwright')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const dir = 'dist/budget/'
fs.mkdirSync(dir, { recursive: true })

// Track allocations by logical WebGL object, without retaining the object.
function measure() {
  let next = 0
  const ids = new WeakMap(),
    layers = new Map()
  const metrics = (window.metrics = {
    draws: 0,
    reads: 0,
    mutations: 0,
    moves: 0,
  })
  const gl = WebGL2RenderingContext.prototype
  function observe(name, fn) {
    const base = gl[name]
    gl[name] = function (...args) {
      const value = base.apply(this, args)
      fn.call(this, ...args)
      return value
    }
  }
  for (const name of [
    'drawArrays',
    'drawElements',
    'drawArraysInstanced',
    'drawElementsInstanced',
  ])
    observe(name, () => ++metrics.draws)
  observe('readPixels', (x, y, w, h) => {
    metrics.reads += w * h
  })
  for (const name of ['deleteTexture', 'deleteRenderbuffer'])
    observe(name, (obj) => layers.delete(ids.get(obj)))
  function save(obj, fmt, w, h, n = 1) {
    if (!obj || w * h < 4096) return
    if (!ids.has(obj)) ids.set(obj, ++next)
    layers.set(ids.get(obj), { fmt, w, h, n })
  }
  observe('texStorage2D', function (t, l, fmt, w, h) {
    if (t === this.TEXTURE_2D && w * h >= 4096)
      save(this.getParameter(this.TEXTURE_BINDING_2D), fmt, w, h)
  })
  observe('texImage2D', function (t, l, fmt, w, h) {
    if (t === this.TEXTURE_2D && w * h >= 4096)
      save(this.getParameter(this.TEXTURE_BINDING_2D), fmt, w, h)
  })
  observe('renderbufferStorage', function (t, fmt, w, h) {
    save(this.getParameter(this.RENDERBUFFER_BINDING), fmt, w, h)
  })
  observe('renderbufferStorageMultisample', function (t, n, fmt, w, h) {
    save(this.getParameter(this.RENDERBUFFER_BINDING), fmt, w, h, n)
  })
  window.report = () => ({ ...metrics, layers: [...layers.values()] })
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') metrics.moves++
  })
  addEventListener('DOMContentLoaded', () =>
    new MutationObserver((records) => {
      for (const r of records)
        metrics.mutations += r.addedNodes.length + r.removedNodes.length
    }).observe(document.body, { childList: true, subtree: true }),
  )
}

async function check(b, version, file) {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 3,
  })
  const cd = await p.context().newCDPSession(p)
  await cd.send('Emulation.setHardwareConcurrencyOverride', {
    hardwareConcurrency: 6,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route(/^https?:/, (r) => r.abort())
  await p.addInitScript(measure)
  const ready = () =>
    p.waitForFunction(
      () =>
        !document.querySelector('#boot,#stage[aria-busy="true"]') &&
        document.querySelector('#lighting')?.dataset.state === 'ready' &&
        document.querySelector('#stage canvas').dataset.elasticActive !== '1',
    )
  const sleep = (ms) => p.waitForTimeout(ms)
  const report = () => p.evaluate(() => window.report())
  const delta = async (start) => {
    const end = await report()
    return Object.fromEntries(
      ['draws', 'reads', 'mutations', 'moves'].map((k) => [
        k,
        end[k] - start[k],
      ]),
    )
  }
  const act = (k) =>
    p
      .locator('[data-act="' + k + '"]:visible')
      .first()
      .tap()
  const photo = async (name) => {
    await act('export')
    await p.waitForFunction(
      () => document.querySelector('#modal img')?.naturalHeight >= 1200,
    )
    const url = await p.locator('#modal img').getAttribute('src')
    const image = Buffer.from(url.split(',')[1], 'base64')
    fs.writeFileSync(dir + version + '-' + name + '.png', image)
    await act('close')
    await p.waitForFunction(() => !document.querySelector('#modal img'))
    await sleep(240)
    return image
  }
  const touch = (type, ...spots) =>
    cd.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: spots.map(([x, y], i) => ({
        id: i + 1,
        x,
        y,
        radiusX: 3,
        radiusY: 3,
      })),
    })
  const hidden = (flag) =>
    p.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value })
      document.dispatchEvent(new Event('visibilitychange'))
    }, flag)
  await p.goto(pathToFileURL(file).href + '?spacing=warn#4')
  await ready()
  await sleep(2600)
  const stats = { initial: await report() }
  // Real foreground wait. Synthetic lifecycle, including a resize while parked.
  await sleep(13000)
  stats.rest = await report()
  await p.screenshot({ path: dir + version + '-rest.png', scale: 'css' })
  const reference = await photo('initial')
  const start = await report()
  for (let i = 0; i < 3; i++) assert((await photo('repeat')).equals(reference))
  stats.photos = await delta(start)
  await hidden(true)
  await sleep(150)
  stats.background = await report()
  await p.setViewportSize({ width: 844, height: 390 })
  await sleep(350)
  await p.setViewportSize({ width: 390, height: 844 })
  await sleep(450)
  stats.resizes = await delta(stats.background)
  await hidden(false)
  await ready()
  await sleep(800)
  assert((await photo('return')).equals(reference), 'Return changed photo')
  const origin = await report()
  for (const shift of [1, -1, 1, -1]) {
    const x = shift > 0 ? 24 : 52
    await touch('touchStart', [x, 178])
    for (let j = 1; j <= 4; j++)
      await touch('touchMove', [x + shift * j * 7, 178])
    await touch('touchEnd')
    await ready()
    await sleep(220)
  }
  stats.orbits = await delta(origin)
  assert(
    (await photo('orbit')).equals(reference),
    'Reversed orbit changed photo',
  )
  // Hit the same flower after cache reuse, then undo the committed move.
  await touch('touchStart', [135, 389])
  for (let i = 1; i <= 8; i++) {
    await touch('touchMove', [135 + 6 * i, 389 + 2 * i])
    await sleep(24)
  }
  await touch('touchEnd')
  await sleep(600)
  await ready()
  assert(!(await photo('moved')).equals(reference), 'No visible edit')
  await act('undo')
  await sleep(600)
  await ready()
  assert((await photo('undo')).equals(reference), 'Undo changed photo')
  assert.deepEqual(errors, [])
  await p.close()
  fs.writeFileSync(dir + version + '.json', JSON.stringify(stats, null, 2))
  console.log(version, stats.photos, stats.resizes, stats.orbits)
  return stats
}
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    args: process.env.VK_ICD_FILENAMES
      ? [
          '--enable-gpu',
          '--use-gl=angle',
          '--use-angle=vulkan',
          '--enable-features=Vulkan',
          '--use-vulkan=native',
          '--disable-software-rasterizer',
        ]
      : [],
  })
  try {
    const a = await check(b, 'before', process.argv[2])
    const c = await check(b, 'after', 'docs/studio.html')
    assert(c.rest.layers.length < c.initial.layers.length)
    assert.equal(c.rest.draws, c.initial.draws)
    assert.equal(c.resizes.draws, 0)
    assert(c.photos.draws < a.photos.draws && c.photos.reads < a.photos.reads)
    assert(c.orbits.mutations < a.orbits.mutations)
    for (const k of ['initial', 'return', 'orbit', 'moved', 'undo'])
      assert(
        fs
          .readFileSync(dir + 'before-' + k + '.png')
          .equals(fs.readFileSync(dir + 'after-' + k + '.png')),
        k,
      )
    console.log('PASS identical before and after for the phone editing path')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
