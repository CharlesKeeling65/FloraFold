// Exercise the room with an isolated browser. No saved works are needed.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const base = process.argv[2] || pathToFileURL('docs/index.html').href
const root = new URL(base)
assert(root.protocol === 'file:' || root.hostname === '127.0.0.1')
const output = 'dist/windows/'
fs.mkdirSync(output, { recursive: true })
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    args: ['--disable-background-networking'],
  })
  try {
    for (const [key, width, height] of [
      ['desk', 1320, 940],
      ['phone', 390, 844],
      ['tiny', 320, 640],
      ['pad', 820, 1060],
      ['wide', 844, 390],
    ]) {
      const mobile = key !== 'desk'
      const p = await browser.newPage({
        locale: 'zh-CN',
        hasTouch: true,
        isMobile: mobile,
        viewport: { width, height },
        deviceScaleFactor: 1,
        serviceWorkers: 'block',
      })
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('response', (r) => {
        if (r.status() >= 400)
          errors.push(r.status() + ' ' + r.url().slice(0, 140))
      })
      await p.route(/^https?:/, (r) =>
        new URL(r.request().url()).origin === root.origin
          ? r.continue()
          : r.abort(),
      )
      p.setDefaultTimeout(7000)
      const tap = (t) => p.locator(t).first().tap()
      await p.goto(base + '#room')
      await p.waitForSelector('#roomName')
      await tap('#windowToggle')
      const original = await p
        .locator('#pieces img')
        .evaluateAll((imgs) => imgs.map((img) => img.src))
      async function choose(season, style, light) {
        await tap('button[data-season=' + season + ']')
        await tap('button[data-interior=' + style + ']')
        await tap('button[data-room-light=' + light + ']')
        await p.waitForFunction(
          ([s, st, l]) => {
            const d = document.querySelector('#roomStage').dataset
            return d.season === s && d.interior === st && d.light === l
          },
          [season, style, light],
        )
        await p.evaluate(async () => {
          await document.fonts.ready
          const sky = document.querySelector('.outside')
          const path = sky.style.backgroundImage.slice(5, -2)
          if (path) {
            const img = new Image()
            img.src = path
            await img.decode()
          }
        })
        await p.waitForTimeout(490)
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        )
        assert.deepEqual(
          await p
            .locator('#pieces img')
            .evaluateAll((imgs) => imgs.map((img) => img.src)),
          original,
        )
        assert.equal(await p.locator('canvas').count(), 0)
        assert.equal(await p.locator('#roomAlbum').count(), 1)
        await p.evaluate(() => scrollTo(0, 0))
        if (key === 'desk')
          await p
            .locator('#roomStage')
            .screenshot({
              path: output + 'window-' + season + '-' + style + '.png',
              scale: 'css',
              animations: 'disabled',
            })
        await p.screenshot({
          path: output + key + '-' + season + '-' + style + '.png',
          scale: 'css',
          animations: 'disabled',
        })
      }
      const cases = [
        ['spring', 'veil', 'day'],
        ['summer', 'arches', 'day'],
        ['autumn', 'cedar', 'dusk'],
        ['winter', 'cedar', 'night'],
        ['winter', 'veil', 'day'],
        ['winter', 'plaster', 'dusk'],
      ]
      for (const args of cases) await choose(...args)
      await tap('button[data-season=auto]')
      await tap('#windowDone')
      await p.reload()
      await p
        .locator('#roomStage[data-interior=veil][data-light=dusk]')
        .waitFor()
      await tap('#windowToggle')
      assert.equal(
        await p
          .locator('button[data-season=auto]')
          .getAttribute('aria-pressed'),
        'true',
      )
      assert.deepEqual(errors, [])
      console.log(
        'PASS',
        key,
        width,
        '×',
        height,
        'four seasons, four interiors, original placements, reload and automatic season',
      )
      await p.close()
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
