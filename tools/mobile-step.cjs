// Compare a single, identical touch displacement in two local builds.
// The synchronous canvas read records appearance, never frame timing.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const out = 'dist/step/'
fs.mkdirSync(out, { recursive: true })

async function press(browser, file, name) {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
  })
  await p.route(/^https?:/, (r) => r.abort())
  const cd = await p.context().newCDPSession(p)
  await cd.send('Emulation.setHardwareConcurrencyOverride', {
    hardwareConcurrency: 6,
  })
  const touch = (type, x, y) =>
    cd.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x == null ? [] : [{ id: 1, x, y, radiusX: 3, radiusY: 3 }],
    })
  const ready = () =>
    p.waitForFunction(
      () =>
        !document.querySelector('#boot,#stage[aria-busy=true]') &&
        document.querySelector('#lighting').dataset.state === 'ready',
    )
  await p.goto(pathToFileURL(file).href + '?spacing=warn#4')
  await ready()
  await p.waitForTimeout(1650)
  const image = async (k) => {
    const url = await p.evaluate(
      (key) =>
        key === 'first'
          ? window.step.frame
          : document.querySelector('#stage canvas').toDataURL(),
      k,
    )
    const data = Buffer.from(url.split(',')[1], 'base64')
    fs.writeFileSync(out + name + '-' + k + '.png', data)
    return data
  }
  await touch('touchStart', 135, 389)
  await p.waitForTimeout(150)
  const info = await p.evaluate(() => {
    const c = document.querySelector('#stage canvas')
    const { left, top, width, height } = c.getBoundingClientRect()
    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch')
          window.step = { x: e.clientX, y: e.clientY, frame: c.toDataURL() }
      },
      { once: true },
    )
    return { left, top, width, height }
  })
  const start = await image('start')
  await touch('touchMove', 195, 409)
  await p.waitForFunction(() => window.step?.frame)
  const first = await image('first')
  const end = await p.evaluate(() => [window.step.x, window.step.y])
  await p.waitForTimeout(720)
  const hold = await image('hold')
  await touch('touchEnd')
  await p.waitForTimeout(650)
  await ready()
  const released = await image('released')
  console.log(name, info, end)
  assert.deepEqual(end, [195, 409])
  assert(!first.equals(hold))
  await p.close()
  return { start, first, hold, released }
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
    const a = await press(b, process.argv[2], 'before')
    const c = await press(b, 'docs/studio.html', 'after')
    // Preview rasters are adaptive. After the hand lifts, require exact PNG
    // identity. Inspect the intermediate raster in the review, not as a timer.
    const p = await b.newPage()
    for (const k of ['first', 'hold']) {
      const delta = await p.evaluate(
        async (pair) => {
          const [a, b] = await Promise.all(
            pair.map(async (src) => {
              const i = new Image()
              i.src = 'data:image/png;base64,' + src
              await i.decode()
              const c = document.createElement('canvas')
              c.width = 390
              c.height = 730
              const ctx = c.getContext('2d')
              ctx.drawImage(i, 0, 0, 390, 730)
              return ctx.getImageData(0, 0, 390, 730).data
            }),
          )
          let sum = 0
          for (let i = 0; i < a.length; i++)
            if (i % 4 !== 3) sum += Math.abs(a[i] - b[i])
          return sum / (390 * 730 * 3)
        },
        [a[k], c[k]].map((x) => x.toString('base64')),
      )
      console.log(k, 'mean RGB difference at CSS size', delta)
      if (k === 'first') assert(delta > 0)
    }
    await p.close()
    for (const k of ['start', 'released']) assert(a[k].equals(c[k]), k)
    console.log('PASS distinct initial touch, equal resting pose')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
