// Exercise the generated comparison and request a photograph in the exact
// event loop turn that starts elastic contact. Requires a local build only.
const { readFileSync } = require('node:fs')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    headless: true,
    chromiumSandbox: true,
    executablePath: process.env.CHROME_BIN,
    args: [
      '--no-first-run',
      '--disable-background-networking',
      '--disable-sync',
      '--enable-gpu',
      ...(process.env.VK_ICD_FILENAMES
        ? [
            '--use-gl=angle',
            '--use-angle=vulkan',
            '--enable-features=Vulkan',
            '--use-vulkan=native',
            '--disable-software-rasterizer',
          ]
        : []),
    ],
  })
  try {
    const page = await browser.newPage({
      viewport: { width: 1270, height: 855 },
      reducedMotion: 'reduce',
    })
    const directory = 'dist/hydrangea-gallery/'
    const root = pathToFileURL(directory).href
    const fail = []
    page.on('pageerror', (e) => {
      console.log('ERR', e.message.slice(0, 130))
      fail.push(e.message)
    })
    page.on('console', (e) => {
      if (e.type() === 'error') console.log(e.text().slice(0, 300))
    })
    await page.route('**/*', (r) =>
      r.request().url().startsWith(root) ||
      /^(blob|data):/.test(r.request().url())
        ? r.continue()
        : r.abort(),
    )
    const shot = async (name) =>
      page.screenshot({ path: directory + name + '.png' })
    await page.goto(root + 'index.html')
    for (const s of ['4', 'blank']) {
      await page.selectOption('#scene', s)
      for (const mode of ['guard', 'away', 'new']) {
        await page.click('[data-mode="' + mode + '"]')
        await page.waitForFunction(() =>
          [...document.images].every((m) => m.complete && m.naturalWidth > 0),
        )
      }
      await shot(s + '-对比')
    }
    await page.setViewportSize({ width: 390, height: 844 })
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    await shot('手机')
    await page.setViewportSize({ width: 1270, height: 855 })
    await page.goto(root + 'replay.html#4')
    await page.waitForSelector('#play:enabled')
    for (const s of ['4', 'blank']) {
      await page.selectOption('#scene', s)
      for (const mode of ['rigid', 'guard', 'new']) {
        await page.click('[data-mode="' + mode + '"]')
        await page.click('#press')
        await page.waitForTimeout(730)
        const mm = Number(
          await page.locator('canvas').getAttribute('data-elastic-mm'),
        )
        console.log('replay', s, mode, mm)
        assert(mode === 'rigid' ? mm === 0 : mm > 0)
      }
      await shot(s + '-形变')
      await page.click('#release')
      await page.waitForTimeout(2550)
      assert.equal(
        Number(await page.locator('canvas').getAttribute('data-elastic-mm')),
        0,
      )
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(380)
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    await shot('手机回放')
    await page.setViewportSize({ width: 1440, height: 940 })
    for (const s of ['4', 'blank']) {
      await page.goto(
        root +
          'FloraFold.html?spacing=auto&elastic=1&guard=1&sample=' +
          s +
          '-guard#' +
          s,
      )
      await page.waitForFunction(
        (n) =>
          !document.querySelector('#boot') &&
          document.querySelector('#tabs b')?.textContent == n &&
          Number(document.querySelector('canvas').dataset.elasticMm) > 0 &&
          document.querySelector('#lighting')?.dataset.state === 'ready',
        s === '4' ? 7 : 4,
      )
      console.log(
        'editor',
        s,
        await page.locator('#renderer').textContent(),
        await page.locator('canvas').first().getAttribute('data-elastic-mm'),
      )
      await shot(s + '-编辑')
      const busy = await page.evaluate(() => {
        const elastic = document.querySelector('#elasticToggle')
        elastic.click()
        elastic.click()
        const active = document.querySelector('canvas').dataset.elasticActive
        document.querySelector('[data-act="export"]').click()
        return [active, !!document.querySelector('#exposing')]
      })
      assert.deepEqual(busy, ['1', true])
      await page.waitForFunction(
        () => document.querySelector('#modal img')?.naturalHeight === 1600,
      )
      const url = await page.locator('#modal img').getAttribute('src')
      assert.equal(
        await page
          .locator('canvas')
          .first()
          .getAttribute('data-elastic-active'),
        '0',
      )
      const png = Buffer.from(url.split(',')[1], 'base64')
      assert(
        png.equals(readFileSync(directory + s + '-guard-photo.png')),
        'Export during recovery differs from settled photograph',
      )
      console.log('immediate export matches', s)
    }
    assert.equal(fail.length, 0)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(String(e).slice(0, 500))
  process.exitCode = 1
})
