const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const input =
  process.argv[2] || pathToFileURL('dist/light-review/index.html').href
const origin = new URL(input)
assert(origin.protocol === 'file:' || origin.hostname === '127.0.0.1')
const dir = 'dist/comparison/'
fs.mkdirSync(dir, { recursive: true })
;(async () => {
  const { shots } = await import('./light-cases.mjs')
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
  })
  try {
    for (const [width, height] of [
      [1440, 920],
      [390, 844],
      [320, 670],
      [844, 420],
    ]) {
      const p = await browser.newPage({
        locale: 'zh-CN',
        viewport: { width, height },
        hasTouch: width < 800,
        colorScheme: width === 390 ? 'dark' : 'light',
      })
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('requestfailed', (r) => errors.push(r.url()))
      await p.route(/^https?:/, (route) =>
        new URL(route.request().url()).origin === origin.origin
          ? route.continue()
          : route.abort(),
      )
      await p.goto(input + '#coral-vase')
      const snap = (key) =>
        p.screenshot({ path: dir + key + '-' + width + '.png', fullPage: true })
      const ready = async (key) => {
        await p.waitForFunction(
          (s) =>
            [...document.images].length === 2 &&
            [...document.images].every(
              (i) =>
                i.src.endsWith('/' + s + '.png') &&
                i.complete &&
                i.naturalWidth > 0,
            ),
          key,
        )
        const stats = await p.evaluate(async () => {
          await Promise.all([...document.images].map((i) => i.decode()))
          return {
            overflow: document.documentElement.scrollWidth - innerWidth,
            transform: [...document.images].map((i) => i.style.transform),
            status: document.querySelector('#status').textContent,
          }
        })
        assert(stats.overflow <= 0, JSON.stringify([width, key, stats]))
        assert.equal(stats.transform[0], stats.transform[1])
        assert.equal(stats.status, '')
      }
      await ready('coral-vase')
      await snap('coral-vase')
      assert.equal(await p.locator('select option').count(), shots.length)
      const tap = (s) =>
        width < 800 ? p.locator(s).tap() : p.locator(s).click()
      await tap('#next')
      await ready('ember-vase')
      await tap('#prev')
      await ready('coral-vase')
      await tap('[data-mode=wipe]')
      const slider = p.locator('#slider')
      const b = await slider.boundingBox()
      await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
      await p.mouse.down()
      await p.mouse.move(b.x + b.width / 2 + 65, b.y + b.height / 2)
      await p.mouse.up()
      assert(Number(await slider.getAttribute('aria-valuenow')) > 50)
      await tap('[data-mode=pair]')
      await tap('#regions button:first-child')
      await snap('full')
      await tap('#regions button:nth-child(2)')
      for (const key of width === 1440 || width === 320
        ? shots
        : [
            'lotus',
            'study-196',
            'study-215',
            'study-167',
            'freckle-vase',
            '4',
          ]) {
        await p.selectOption('select', key)
        await ready(key)
        assert.equal(
          await p.getAttribute('#trial', 'href'),
          'after/studio.html#' + key,
        )
        if (
          [
            'study-196',
            'study-167',
            'study-215',
            'freckle-vase',
            '4',
            'lotus',
          ].includes(key)
        )
          await snap(key)
      }
      const first = p.locator('figure').first()
      const prev = await first.locator('img').evaluate((i) => i.style.transform)
      await first.scrollIntoViewIfNeeded()
      const a = await first.boundingBox()
      await p.mouse.move(a.x + 72, a.y + 78)
      await p.mouse.down()
      await p.mouse.move(a.x + 40, a.y + 45)
      await p.mouse.up()
      const current = await p
        .locator('img')
        .evaluateAll((list) => list.map((i) => i.style.transform))
      assert.equal(current[0], current[1])
      assert.notEqual(current[0], prev)
      assert.deepEqual(errors, [])
      console.log('PASS gallery + slider + synchronized crop', width)
      await p.close()
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
