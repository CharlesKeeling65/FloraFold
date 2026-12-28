const fs = require('node:fs')
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    headless: true,
    args: [
      '--enable-gpu',
      '--use-gl=angle',
      '--use-angle=vulkan',
      '--enable-features=Vulkan',
      '--use-vulkan=native',
      '--disable-software-rasterizer',
      '--disable-background-networking',
      '--disable-sync',
    ],
  })
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 940 } })
    await p.route(/^https?:/, (r) => r.abort())
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(12000)
    const included = []
    p.on('request', (req) => {
      if (/\/botany\/\w+\.js\?v=/.test(req.url()))
        included.push(new URL(req.url()).pathname.split('/').pop())
    })
    await p.goto(pathToFileURL('docs/studio.html').href + '#blank')
    const ready = () =>
      p.waitForFunction(
        () =>
          !document.querySelector('#boot') &&
          document.querySelector('#lighting').dataset.state === 'ready' &&
          !document.querySelector('#stage[aria-busy=true]'),
      )
    const click = async (name) => {
      await p
        .locator('[data-act="' + name + '"]:visible')
        .first()
        .click()
      await ready()
    }
    await ready()
    await click('starter')
    const count = async () => Number(await p.locator('#tabs b').innerText())
    assert.equal(await count(), 3)
    let rejects = 0
    p.on('dialog', async (d) => {
      if (d.message().includes('未能载入')) {
        rejects++
        await d.dismiss()
      } else await d.accept()
    })
    await p.evaluate(() => {
      const orig = document.head.append.bind(document.head)
      document.head.append = (tag) => {
        if (tag.src?.includes('/stems/')) {
          tag.onerror()
          document.head.append = orig
        } else orig(tag)
      }
    })
    await click('add:33')
    assert.equal(rejects, 1)
    assert.equal(await count(), 3)
    await click('add:33')
    assert.equal(await count(), 4)
    await click('undo')
    assert.equal(await count(), 3)
    await click('redo')
    assert.equal(await count(), 4)
    assert.deepEqual(included, [])
    await p.evaluate(() => {
      const append = document.head.append.bind(document.head)
      document.head.append = (tag) => {
        if (tag.src?.includes('/botany/c2.js')) {
          document.head.append = append
          tag.onerror()
        } else append(tag)
      }
    })
    await click('add:85')
    assert.equal(rejects, 2)
    assert.equal(await count(), 4)
    await click('add:85')
    assert.equal(await count(), 5)
    await click('add:85')
    assert.equal(await count(), 6)
    assert.deepEqual(included, ['c2.js'])
    await click('undo')
    await click('undo')
    assert.equal(await count(), 4)
    await click('export')
    await p.waitForFunction(
      () => document.querySelector('#modal img')?.naturalWidth === 1600,
    )
    await p.evaluate(() => {
      window.prev = document.querySelector('#modal img').src
      window.encoded = 0
      const proto = HTMLCanvasElement.prototype,
        fn = proto.toDataURL
      proto.toDataURL = function (...args) {
        if (this.id === '' && this.parentElement?.id === 'stage') encoded++
        return fn.apply(this, args)
      }
    })
    await click('gift')
    await p.locator('.fg-layout[data-ready=true]').waitFor()
    const report = await p.evaluate(() => ({
      reused:
        document
          .querySelector('#modal>div')
          .shadowRoot.querySelector('.picker img').src === window.prev,
      encoded: window.encoded,
    }))
    console.log('failed load retry + undo/redo, preview reuse', report, errors)
    assert.deepEqual(report, { reused: true, encoded: 0 })
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 480))
  process.exitCode = 1
})
