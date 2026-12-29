// Offline regression for the saved cover. Does not touch the local work library.
// node tools/room-portraits.cjs [path to studio.html]
// To render new 1024px samples use an isolated build with snapshot(1024, true)
// in coverImage and run with --samples. Review the output before copying to media.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const args = process.argv.slice(2)
const samples = args.includes('--samples')
const page = args.find((a) => !a.startsWith('--')) || 'docs/studio.html'
const dest = 'dist/room-portraits/'
const arrangements = ['coral-vase', 'lotus', 'freckle-vase']
fs.mkdirSync(dest, { recursive: true })

async function verify(browser, key, fallback = '') {
  const p = await browser.newPage({ viewport: { width: 1380, height: 920 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route(/^https?:/, (r) => r.abort())
  const click = (id) =>
    p
      .locator('[data-act="' + id + '"]:visible')
      .first()
      .click()
  const close = async () => {
    await click('close')
    await p.waitForFunction(() => !document.querySelector('dialog[open]'))
  }
  const photo = async () => {
    await click('export')
    const url = await p.locator('#modal img').getAttribute('src')
    await close()
    assert(url.startsWith('data:image/png;base64,'))
    return Buffer.from(url.split(',')[1], 'base64')
  }
  try {
    await p.goto(pathToFileURL(page).href + '#' + key)
    await p.waitForFunction(
      () =>
        !document.querySelector('#boot,#stage[aria-busy=true]') &&
        document.querySelector('#lighting')?.dataset.state === 'ready',
    )
    const original = !samples && (await photo())
    // Simulate WebKit falling back to PNG and a PNG exceeding the IDB limit.
    await p.evaluate((force) => {
      const stage = document.querySelector('#stage canvas')
      const encode = stage.toDataURL.bind(stage)
      window.reads = 0
      stage.toDataURL = (mime, quality) => {
        if (mime !== 'image/webp') return encode(mime, quality)
        ++window.reads
        if (!force) return encode(mime, quality)
        const png = encode('image/png')
        // Whitespace in a base64 data URL counts towards the storage limit
        // and is ignored on decode, leaving the underlying PNG unmodified.
        return force === 'large'
          ? png.replace(';base64,', ';base64,' + '\n'.repeat(500000))
          : png
      }
    }, fallback)
    await click('store')
    const portrait = await p
      .locator('#storePreview img')
      .evaluate(async (img) => {
        await img.decode()
        const c = document.createElement('canvas')
        const w = (c.width = img.naturalWidth)
        const h = (c.height = img.naturalHeight)
        const g = c.getContext('2d')
        g.drawImage(img, 0, 0)
        const rgba = g.getImageData(0, 0, w, h).data
        let left = w,
          top = h,
          right = -1,
          bottom = -1,
          count = 0
        for (let j = 0; j < w * h; j++) {
          if (!rgba[j * 4 + 3]) continue
          count++
          const x = j % w,
            y = Math.floor(j / w)
          left = Math.min(x, left)
          top = Math.min(y, top)
          right = Math.max(x, right)
          bottom = Math.max(y, bottom)
        }
        return {
          url: img.src,
          w,
          h,
          left,
          top,
          right,
          bottom,
          count,
          reads: window.reads,
        }
      })
    const { url, w, h, left, top, right, bottom, count, reads } = portrait
    assert.equal(reads, 1)
    assert(url.length < 500000)
    assert(
      url.startsWith('data:image/' + (fallback ? 'png' : 'webp') + ';base64,'),
    )
    assert.equal(h, samples ? 1024 : fallback === 'large' ? 256 : 512)
    assert.equal(w, key === '4' ? h * 0.75 : h)
    assert(count > 0.05 * w * h && count < 0.85 * w * h)
    if (key !== '4')
      assert(left > 0 && top > 0 && right < w - 1 && bottom < h - 1)
    if (samples) {
      fs.writeFileSync(
        dest + 'window-' + key.split('-')[0] + '.webp',
        Buffer.from(url.split(',')[1], 'base64'),
      )
    } else {
      await close()
      const again = await photo()
      assert(again.equals(original), 'saving a cover changed the full photo')
      fs.writeFileSync(dest + key + '.png', again)
    }
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      key,
      fallback || 'webp',
      w,
      h,
      [left, top, right, bottom],
      url.length,
    )
  } finally {
    await p.close()
  }
}

;(async () => {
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
  try {
    for (const key of arrangements) await verify(browser, key)
    if (!samples) {
      await verify(browser, '4')
      await verify(browser, 'lotus', 'png')
      await verify(browser, 'coral-vase', 'large')
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
