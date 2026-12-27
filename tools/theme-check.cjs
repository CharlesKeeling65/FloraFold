// Test the full editor or the legacy classic.html without a server.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const input = process.argv[2] || 'docs/studio.html'
const classic = path.basename(input) === 'classic.html'
const destination = process.argv[3]
if (destination) fs.mkdirSync(destination, { recursive: true })
async function run(browser) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    colorScheme: 'dark',
  })
  const errors = []
  page.on('pageerror', (err) => {
    console.error(err)
    errors.push(err.message)
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text().slice(0, 350))
      console.log(errors.at(-1))
    }
  })
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url())
  })
  const wait = async () => {
    await page.waitForSelector('#tabs b')
    await page.waitForFunction(
      () =>
        document.querySelector('#lighting').dataset.state === 'ready' &&
        !document.querySelector('#boot,#stage[aria-busy=true]') &&
        !document.body.inert,
    )
    await page.waitForTimeout(280)
  }
  // A free arrangement keeps the square crop exercised in both editors.
  const url = pathToFileURL(path.resolve(input))
  if (!classic) url.hash = '3'
  await page.goto(url.href)
  await wait()
  console.log(await page.locator('#renderer').getAttribute('title'))
  const theme = page.locator('#theme')
  const act = async (k) =>
    page
      .locator('[data-act="' + k + '"]:visible')
      .first()
      .click()
  const snapshot = async (name) => {
    if (destination)
      await page.screenshot({ path: path.join(destination, name + '.png') })
  }
  const mode = async (dark) => {
    await page.waitForTimeout(250)
    const data = await page.evaluate(() => {
      const rgb = (s) => s.match(/[\d.]+/g).map(Number)
      const L = (c) =>
        c.slice(0, 3).reduce((l, v, i) => {
          const a = v / 255
          return (
            l +
            [0.2126, 0.7152, 0.0722][i] *
              (a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4)
          )
        }, 0)
      const visible = (el) =>
        el.getClientRects().length &&
        getComputedStyle(el).visibility !== 'hidden'
      let min = 100,
        count = 0,
        worst
      for (const el of document.querySelectorAll(
        'header *,aside *,dialog *,footer *,#stage button',
      )) {
        if (!visible(el) || el.closest('svg,option,#appearance') || el.disabled)
          continue
        if (
          !Array.from(el.childNodes).some(
            (n) => n.nodeType === 3 && n.textContent.trim(),
          ) &&
          !el.matches('select,input[type="search"],input[type="text"]')
        )
          continue
        const fg = rgb(
          getComputedStyle(
            el,
            el.matches('input[type="search"]') ? '::placeholder' : null,
          ).color,
        )
        let bg,
          ancestor = el
        while (ancestor) {
          bg = rgb(getComputedStyle(ancestor).backgroundColor)
          if (bg.length === 3 || bg[3] > 0.9) break
          ancestor = ancestor.parentElement
        }
        const a = L(fg),
          b = L(bg),
          contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
        count++
        if (contrast < min) {
          min = contrast
          worst = [
            el.tagName,
            el.className,
            el.textContent.slice(0, 30),
            fg,
            bg,
          ]
        }
      }
      const paper = getComputedStyle(
        document.querySelector('header'),
      ).backgroundColor
      const rect = document.querySelector('.files').getBoundingClientRect()
      return {
        dark: L(rgb(paper)) < 0.2,
        min,
        count,
        worst,
        overflow: rect.right > innerWidth + 1,
      }
    })
    assert.equal(data.dark, dark, JSON.stringify(data))
    assert.ok(data.min >= 4.5, JSON.stringify(data))
    assert.ok(!data.overflow, JSON.stringify(data))
    return data.min
  }
  const exportPhoto = async () => {
    await act('export')
    const data = await page.locator('#modal img').getAttribute('src')
    await act('close')
    return data
  }
  const values = []
  assert.equal(await theme.inputValue(), 'system')
  values.push(await mode(true))
  await snapshot('dark')
  const darkPhoto = await exportPhoto()
  await page.emulateMedia({ colorScheme: 'light' })
  values.push(await mode(false))
  await snapshot('studio')
  const lightPhoto = await exportPhoto()
  assert.ok(darkPhoto === lightPhoto, 'Changing appearance changed the PNG')
  await theme.selectOption('dark')
  values.push(await mode(true))
  await page.reload()
  await wait()
  assert.equal(await theme.inputValue(), 'dark')
  await page.setViewportSize({ width: 904, height: 856 })
  values.push(await mode(true))
  await snapshot('compact-dark')
  await page.setViewportSize({ width: 1440, height: 900 })
  await act('list')
  await act('pick:2')
  await act('lib')
  await page.mouse.move(1, 1)
  values.push(await mode(true))
  await snapshot('selected')
  await act('trim')
  values.push(await mode(true))
  await act('photo')
  values.push(await mode(true))
  await page.mouse.move(1, 1)
  await snapshot('camera')
  const frame = await page.locator('#crop').boundingBox()
  const top = await page.locator('.switch:visible').boundingBox()
  const bottom = await page.locator('.toolbar').boundingBox()
  assert.equal(frame.width, frame.height)
  assert.ok(frame.y >= top.y + top.height && frame.y + frame.height <= bottom.y)
  assert.equal(await exportPhoto(), lightPhoto, 'Framing changed the export')
  await theme.selectOption('light')
  values.push(await mode(false))
  await act('new')
  assert.equal(await page.locator('#modal .sample').count(), classic ? 3 : 7)
  await act('sample:2')
  await wait()
  assert.equal(
    await page.locator('#tabs b').textContent(),
    classic ? '12' : '25',
  )
  await act('wrap')
  await wait()
  await page.mouse.move(1, 1)
  values.push(await mode(false))
  await snapshot('wrapping')
  await theme.selectOption('dark')
  values.push(await mode(true))
  await act('new')
  values.push(await mode(true))
  await snapshot('gallery')
  await act('close')
  await act('adjust')
  await page.emulateMedia({ colorScheme: 'dark' })
  await theme.selectOption('system')
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await act('mobile:lib')
    values.push(await mode(true))
    await act('mobile:adjust')
    values.push(await mode(true))
    await snapshot('mobile-' + width)
    await act('mobile:adjust')
  }
  assert.deepEqual(errors, [])
  console.log(
    'Verified',
    values.length,
    'views. Minimum contrast',
    Math.min(...values).toFixed(2),
    'PNG unchanged',
  )
}
;(async () => {
  const args = [
    '--disable-background-networking',
    '--no-first-run',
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
    executablePath: process.env.CHROME_BIN,
    headless: true,
    chromiumSandbox: true,
    args,
  })
  try {
    await run(browser)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
