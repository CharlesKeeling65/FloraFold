// With npm run start:links running. Only local, synthetic examples are sent.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const dir = 'dist/link-check'
fs.mkdirSync(dir, { recursive: true })
const base = 'http://127.0.0.1:' + Number(process.env.PORT || 4186)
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
    const sender = await browser.newPage({
      locale: 'zh-CN',
      viewport: { width: 1440, height: 940 },
    })
    const reader = await browser.newPage({
      locale: 'zh-CN',
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      userAgent: 'Mobile MicroMessenger/8.0 (Browser simulation)',
    })
    const errors = [],
      requests = []
    let sent = 0
    for (const p of [sender, reader]) {
      p.on('pageerror', (e) => {
        errors.push(e.message)
        console.log(e.message.slice(0, 110))
      })
      p.on('dialog', (d) => d.accept())
      p.setDefaultTimeout(25000)
      await p.route('**/*', (r) => {
        const u = new URL(r.request().url())
        if (!['blob:', 'data:'].includes(u.protocol) && u.origin !== base) {
          errors.push('external')
          return r.abort()
        }
        if (p === reader && u.protocol === 'http:') requests.push(u.pathname)
        if (r.request().method() === 'POST') sent++
        return r.continue()
      })
    }
    const el = (s) => sender.locator('.fg-layout ' + s)
    const snap = async (p, name) => {
      await p.waitForTimeout(620)
      await p.screenshot({ path: dir + '/' + name + '.png' })
    }
    async function publish(n, plain, jpeg) {
      if (jpeg)
        await sender.addInitScript(() => {
          const native = HTMLCanvasElement.prototype.toDataURL
          HTMLCanvasElement.prototype.toDataURL = function (type, ...args) {
            return native.call(
              this,
              type === 'image/webp' ? 'image/png' : type,
              ...args,
            )
          }
        })
      const before = sent
      await sender.goto(base + '/studio.html#gift-' + n)
      await sender.reload()
      await sender.waitForSelector('.fg-layout[data-ready=true]')
      if (plain) await el('#envelope').uncheck()
      await el('#share').click()
      await el('#publish').waitFor()
      if (n === 1) await snap(sender, 'sender')
      assert.equal(before, sent)
      if (n === 4) await el('[data-days="30"]').click()
      const response = sender.waitForResponse(
        (r) => r.request().method() === 'POST',
      )
      await el('#publish').click()
      const res = await response
      assert.equal(res.status(), 201)
      const { key, id, expires } = await res.json()
      assert.equal(
        Math.round((expires - Date.now()) / 86400000),
        n === 4 ? 30 : 7,
      )
      await el('#receipt').waitFor()
      assert.equal(sent, before + 1)
      const url = await el('#url').inputValue()
      assert.equal(url, base + '/g/' + id)
      assert.ok(!url.includes(key))
      if (n === 1) await snap(sender, 'receipt')
      requests.length = 0
      await reader.goto(url + '?from=singlemessage&isappinstalled=0')
      await reader.waitForSelector(
        plain ? '.fg-stage:not([data-mail])' : '.fg-stage[data-mail=sealed]',
      )
      if (!plain) {
        await snap(reader, 'sealed-' + n)
        await reader.locator('.fg-stage').tap()
        await reader.waitForSelector('.fg-stage:not([data-mail])')
      }
      await snap(reader, 'open-' + n)
      await reader.locator('.fg-stage').tap()
      await reader.waitForSelector('body[data-side=back]')
      await snap(reader, 'back-' + n)
      assert.deepEqual(requests, ['/g/' + id, '/api/gifts/' + id])
      const result = await reader.evaluate(() => ({
        requests: performance
          .getEntriesByType('resource')
          .filter((r) => r.name.includes('/api/'))
          .map((r) => r.encodedBodySize),
        webgl: !document.querySelector('.fg-gl').hidden,
      }))
      console.log('demo', n, { plain, jpeg, ...result })
      if (n === 4) {
        await sender.reload()
        await sender.waitForSelector('.fg-layout[data-ready=true]')
        await el('#share').click()
        await el('#history summary').click()
        await el('#history button').first().click()
      } else await el('#withdraw').click()
      await sender.waitForFunction(() =>
        document
          .querySelector('#modal>div')
          ?.shadowRoot.querySelector('#delivery')
          ?.textContent.includes('已失效'),
      )
      await reader.reload()
      await reader.waitForSelector('#retry:visible')
      assert.match(await reader.locator('#status').textContent(), /失效/)
      if (n === 1) await snap(reader, 'expired')
    }
    await publish(1, false, false)
    await publish(4, true, false)
    await reader.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (t, ...args) {
        return t === 'webgl2' ? null : orig.call(this, t, ...args)
      }
      delete CanvasRenderingContext2D.prototype.roundRect
    })
    await publish(5, false, true)
    assert.deepEqual(errors, [])
    console.log('All sharing checks passed')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.stack?.slice(0, 440))
  process.exitCode = 1
})
