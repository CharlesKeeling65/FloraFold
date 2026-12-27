// Run from the repo root on the built offline studio. Emulates touch, not iOS.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
module.exports = async function run(batch, test) {
  const out = 'dist/' + batch + '-flow/'
  fs.mkdirSync(out, { recursive: true })

  const args = ['--disable-background-networking', '--disable-sync']
  if (process.env.VK_ICD_FILENAMES)
    args.push(
      '--use-gl=angle',
      '--use-angle=vulkan',
      '--enable-gpu',
      '--use-vulkan=native',
      '--enable-features=Vulkan',
      '--disable-software-rasterizer',
    )
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    args,
  })
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: 'zh-CN',
    acceptDownloads: true,
  })
  page.setDefaultTimeout(18000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('dialog', (d) => d.accept())
  await page.route(/^https?:/, (r) => {
    errors.push('External request')
    return r.abort()
  })
  const action = (k) => page.locator('[data-act="' + k + '"]:visible').first()
  const tap = (k) => action(k).tap()
  const ready = () =>
    page.waitForFunction(
      () =>
        !document.querySelector('#boot,#stage[aria-busy=true]') &&
        document.querySelector('#lighting')?.dataset.state === 'ready',
    )
  const open = async (name, hash = name) => {
    // Distinct query strings avoid hash-only navigation reusing the scene.
    await page.goto(
      pathToFileURL('docs/studio.html').href + '?' + name + '#' + hash,
    )
    await ready()
  }
  const reopen = async (scene, file) => {
    await open(scene, 'blank')
    await page.locator('#file').setInputFiles({
      name: batch + '.flower.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(file)),
    })
    await page.waitForFunction(
      (n) => document.querySelector('#tabs b').textContent === n,
      String(file.stems.length),
    )
    await ready()
  }
  const slide = async (k, value) => {
    await page.locator('[data-range="' + k + '"]').evaluate((el, n) => {
      el.value = n
      for (const type of ['input', 'change'])
        el.dispatchEvent(new Event(type, { bubbles: true }))
    }, value)
    await ready()
  }
  const shot = async (name) => {
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    await page.screenshot({ path: out + name + '.png' })
  }
  const save = async () => {
    await ready()
    const next = page.waitForEvent('download')
    await tap('save')
    return JSON.parse(fs.readFileSync(await (await next).path(), 'utf8'))
  }
  const photo = async () => {
    await ready()
    await tap('export')
    const [width, height, encoded] = await page
      .locator('#modal img')
      .first()
      .evaluate(async (img) => {
        await img.decode()
        return [img.naturalWidth, img.naturalHeight, img.src.split(',')[1]]
      })
    assert.deepEqual([width, height], [1600, 1600])
    await tap('close')
    return Buffer.from(encoded, 'base64')
  }
  try {
    await test({
      page,
      action,
      tap,
      ready,
      open,
      reopen,
      shot,
      save,
      photo,
      slide,
      out,
    })
    assert.deepEqual(errors, [])
    console.log(
      'PASS 390×844 touch',
      batch,
      await page.textContent('#renderer'),
    )
  } catch (error) {
    await page.screenshot({ path: out + 'failed.png' }).catch(() => {})
    throw error
  } finally {
    await browser.close()
  }
}
