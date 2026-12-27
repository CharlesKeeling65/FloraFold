// After npm run build. Local browser touch emulation, not a physical iOS test.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')

async function check() {
  const folder = 'dist/mobile-qa/'
  fs.mkdirSync(folder, { recursive: true })
  const browser = await chromium.launch({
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
  const errors = []
  try {
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
      acceptDownloads: true,
    })
    await p.route(/^https?:/, (r) => r.abort())
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('dialog', (d) => d.accept())
    p.setDefaultTimeout(20000)
    const action = (k) => p.locator('[data-act="' + k + '"]:visible').first()
    const tap = (k) => action(k).tap()
    const ready = () =>
      p.waitForFunction(
        () =>
          !document.querySelector('#boot') &&
          document.querySelector('#lighting')?.dataset.state === 'ready' &&
          !document.querySelector('[aria-busy=true]#stage'),
      )
    const shot = (name) => p.screenshot({ path: folder + name + '.png' })
    const bounds = async () => {
      const problems = await p.evaluate(() => {
        const results = []
        const selector =
          'header button, #appearance, #mobile button, #stage button, .species .quick'
        for (const el of document.querySelectorAll(selector)) {
          const { width, height, left, right } = el.getBoundingClientRect()
          if (!width && !height) continue
          if (
            width < 44 ||
            height < 44 ||
            left < -0.1 ||
            right > innerWidth + 0.1
          )
            results.push([el.dataset.act || el.id, width, height, left, right])
        }
        for (const el of document.querySelectorAll('html,header,aside'))
          if (el.scrollWidth > el.clientWidth + 1)
            results.push([el.tagName, el.id, el.scrollWidth, el.clientWidth])
        const bottom = document
          .querySelector('#mobile')
          .getBoundingClientRect().bottom
        if (Math.abs(bottom - innerHeight) > 1)
          results.push(['footer', bottom, innerHeight])
        return results
      })
      assert.deepEqual(problems, [])
    }
    await p.goto(pathToFileURL('docs/studio.html').href + '#2')
    await ready()
    await bounds()
    await tap('title')
    await p.locator('#rename').fill('夜色里的鸢尾')
    await tap('rename')
    const save = p.waitForEvent('download')
    await tap('save')
    const saved = JSON.parse(fs.readFileSync(await (await save).path()))
    assert.equal(saved.title, '夜色里的鸢尾')
    await tap('mobile:photo')
    await tap('mobile:photo')
    await ready()
    assert.equal(
      await action('mobile:photo').getAttribute('aria-pressed'),
      'true',
    )
    assert.equal(
      await action('mobile:photo').getAttribute('aria-expanded'),
      'false',
    )
    assert(await p.locator('canvas.shooting').isVisible())
    assert(await action('endPhoto').isVisible())
    await bounds()
    await shot('collapsed')
    await tap('endPhoto')
    assert.equal(await p.locator('canvas.shooting').count(), 0)
    await tap('mobile:photo')
    await tap('full')
    assert(await action('endPhoto').isVisible())
    await tap('mobile:lib')
    assert.equal(await p.locator('canvas.shooting').count(), 0)
    await bounds()
    await shot('library')
    await p.locator('button[data-act^="forms:"]').first().tap()
    assert(await p.locator('#modal .forms').isVisible())
    await tap('close')
    assert.equal(
      Number(await p.locator('#tabs b').textContent()),
      saved.stems.length,
    )
    await p.locator('.species .quick').first().tap()
    await ready()
    assert.equal(
      Number(await p.locator('#tabs b').textContent()),
      saved.stems.length + 1,
    )
    await p.emulateMedia({ colorScheme: 'dark' })
    await tap('mobile:photo')
    for (const [width, height] of [
      [320, 568],
      [844, 390],
      [932, 430],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height })
      await p.waitForFunction(
        () => document.querySelector('#mobile').offsetHeight > 0,
      )
      await bounds()
      await shot('photo-' + width)
    }
    await tap('endPhoto')
    await tap('mobile:wrap')
    await tap('basket')
    assert.equal(await action('basket').getAttribute('aria-expanded'), 'true')
    assert.equal(await action('vessel:large').getAttribute('aria-pressed'), 'true')
    await tap('vessel:small')
    await ready()
    await tap('vase')
    await ready()
    for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
      await p.setViewportSize({ width, height })
      await bounds()
      const picker = await p.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect()
        const bar = box('#vesselSwitch')
        const menu = box('#vesselList')
        const list = document.querySelector('#vesselList')
        const theme = box('#appearance')
        return (
          menu.height > 0 &&
          bar.bottom < menu.top &&
          menu.bottom <= box('#stage').bottom &&
          list.scrollWidth <= list.clientWidth &&
          list.scrollHeight <= list.clientHeight &&
          (theme.bottom < bar.top || theme.right < bar.left) &&
          bar.right < box('.float').left
        )
      })
      assert.ok(picker, 'vessel picker must fit ' + width)
      await shot('vessels-' + width)
    }
    await tap('vessel:slim')
    await ready()
    await tap('undo')
    await ready()
    await tap('basket')
    assert.equal(await action('vessel:small').getAttribute('aria-pressed'), 'true')
    await tap('basket')
    assert.equal(await action('basket').getAttribute('aria-expanded'), 'false')
    assert.deepEqual(errors, [])
    console.log(
      'PASS mobile emulation: rename/save, photo mode, card taps, 320/390/844/932 layouts',
    )
  } finally {
    await browser.close()
  }
}
check().catch((e) => {
  console.error(e.stack.slice(0, 1200))
  process.exitCode = 1
})
