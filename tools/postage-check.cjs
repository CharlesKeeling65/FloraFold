const { chromium } = require('playwright')
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict')
// Test Pages with a fake stamp and with all outbound traffic intercepted.
const root = 'https://charleskeeling65.github.io/FloraFold/'
const sample = 'X'.repeat(20)
;(async () => {
  const args = [
    '--no-first-run',
    '--disable-background-networking',
    '--disable-sync',
    '--enable-gpu',
  ]
  if (process.env.VK_ICD_FILENAMES)
    args.push(
      '--use-gl=angle',
      '--use-angle=vulkan',
      '--enable-features=Vulkan',
      '--use-vulkan=native',
      '--disable-software-rasterizer',
    )
  const browser = await chromium.launch({
    headless: true,
    chromiumSandbox: true,
    executablePath: process.env.CHROME_BIN,
    args,
  })
  try {
    const p = await browser.newPage({
      locale: 'zh-CN',
      viewport: { width: 375, height: 803 },
      hasTouch: true,
      isMobile: true,
    })
    const errors = []
    p.setDefaultTimeout(12000)
    p.on('pageerror', (err) => errors.push(err.message))
    await p.route('**/*', async (r) => {
      const address = r.request().url()
      const file =
        new URL(address).pathname.slice('/FloraFold/'.length) || 'index.html'
      if (
        !address.startsWith(root) ||
        address.includes(sample) ||
        r.request().headers().referer?.includes(sample) ||
        !/^((card|sent|index|studio|gifts\/[145])\.html|flowers\.js|stems\/1-13\.js)$/.test(
          file,
        )
      ) {
        errors.push('unexpected request')
        return r.abort()
      }
      await r.fulfill({ path: path.resolve('docs', file) })
    })
    await p.goto(root + '#stamp-' + sample, { waitUntil: 'domcontentloaded' })
    await p.waitForURL(root + 'studio.html#blank')
    assert.equal(p.url(), root + 'studio.html#blank')
    assert.ok(
      await p.evaluate(
        (s) => sessionStorage.getItem('florafold/postage') === s,
        sample,
      ),
    )
    await p.waitForSelector('#boot', { state: 'detached', timeout: 60000 })
    await p.locator('[data-act="mobile:lib"]').tap()
    await p.locator('[data-act="starter"]').tap()
    await p.waitForFunction(
      () => document.querySelector('#lighting').dataset.state === 'ready',
    )
    await p.locator('header [data-act=export]').tap()
    await p.locator('#modal [data-act=gift]').tap()
    await p.waitForSelector('.fg-layout[data-ready=true]')
    const get = (s) => p.locator('.fg-layout ' + s)
    await get('#share').tap()
    assert.ok((await get('#stamp').inputValue()) === sample)
    await get('#replace-stamp').tap()
    assert.equal(
      await p.evaluate(() => sessionStorage.getItem('florafold/postage')),
      null,
    )
    await get('#publish').tap()
    assert.match(await get('#delivery').innerText(), /20 位/)
    for (const id of [1, 4, 5]) {
      await p.goto(root + 'sent.html#postcards')
      await p.locator('[data-card="' + id + '"]').tap()
      const note = { 1: '今天有花 🌷', 4: '', 5: '花'.repeat(36) }[id]
      await p.fill('#postcard-note', note)
      await p.locator('#postcard-make').tap()
      assert.ok(await p.locator('#postcard-qr').isVisible())
      const url = await p.getAttribute('#postcard-open', 'href')
      assert.equal(
        url,
        root +
          'card.html#' +
          id +
          '.' +
          Buffer.from(note).toString('base64url'),
      )
      await p.goto(url)
      await p.waitForSelector('.fg-stage[data-mail=sealed]')
      await p.locator('.fg-stage').tap()
      await p.waitForSelector('.fg-stage:not([data-mail])')
      await p.locator('.fg-stage').tap()
      await p.waitForSelector('body[data-side=back]')
      const back = await p.getAttribute('.fg-stage', 'aria-label')
      assert.ok(back.includes(note || '送你一束花'))
      await p.waitForTimeout(800)
      fs.mkdirSync('dist/postcards', { recursive: true })
      await p.screenshot({ path: 'dist/postcards/' + id + '.png' })
      console.log('static template', id)
    }
    await p.goto(root + 'card.html#9.bad')
    await p.waitForFunction(() =>
      document.getElementById('loading')?.textContent.includes('未能打开'),
    )
    assert.deepEqual(errors, [])
    console.log('postage entry, templates, invalid link, no external requests')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
