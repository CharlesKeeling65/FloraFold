const { chromium } = require('playwright'),
  fs = require('node:fs'),
  assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const folder = 'dist/collection-qa/'
fs.mkdirSync(folder, { recursive: true })
const file = pathToFileURL('dist/FloraFold.html').href
async function test() {
  const { groups } = await import('../studio/src/custom.js')
  const { shelfTypes } = await import('../studio/src/shelf.js')
  const types = shelfTypes(0, 0, 'all', '')
  const familyCount = groups(types).size
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    headless: true,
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
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    acceptDownloads: true,
  })
  page.on('pageerror', (e) => {
    console.log(e.stack.slice(0, 380))
    errors.push(e.message)
  })
  page.on('dialog', (d) => d.accept())
  page.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text().slice(0, 450))
  })
  await page.route(/^https?:/, (r) => {
    errors.push('Unexpected request')
    return r.abort()
  })
  const click = (a) =>
    page
      .locator('[data-act="' + a + '"]:visible')
      .first()
      .click({ timeout: 5000 })
  const ready = async () => {
    await page.waitForFunction(
      () =>
        !document.querySelector('#boot') &&
        document.querySelector('#lighting').dataset.state === 'ready' &&
        document.querySelector('#stage canvas').dataset.elasticActive !== '1',
    )
    await page.waitForTimeout(200)
  }
  const shot = (name) => page.screenshot({ path: folder + name + '.png' })
  const count = async () => Number(await page.locator('#tabs b').textContent())
  const save = async () => {
    const done = page.waitForEvent('download')
    await click('save')
    return JSON.parse(fs.readFileSync(await (await done).path(), 'utf8'))
  }
  const slide = async (key, value) => {
    await page.locator('[data-range="' + key + '"]').evaluate((el, v) => {
      el.value = v
      for (const e of ['input', 'change'])
        el.dispatchEvent(new Event(e, { bubbles: true }))
    }, value)
    await ready()
  }
  try {
    const samples = { 2: 25, 3: 10, 6: 25, 7: 17 }
    if (process.argv.includes('--local')) samples[8] = 27
    const covers = {}
    let first = true
    for (const [n, expected] of Object.entries(samples)) {
      if (first) {
        await page.goto(file + '?spacing=auto&guard=1#' + n)
        first = false
      } else {
        await click('new')
        await click('sample:' + n)
      }
      await ready()
      console.log(
        n,
        await count(),
        await page.locator('#renderer').textContent(),
      )
      assert.equal(await count(), expected)
      if (n === '8') {
        const source = JSON.parse(fs.readFileSync('dist/guest.json', 'utf8')),
          restored = await save()
        assert.deepEqual(restored.stems, source.stems)
        for (const [k, v] of Object.entries(source.camera))
          assert.deepEqual(restored.camera[k], v, k)
      }
      await shot('studio-' + n)
      await click('export')
      await page.waitForFunction(
        () => document.querySelector('#modal img')?.naturalWidth === 1600,
      )
      const [src, thumb] = await page.locator('#modal img').evaluate((img) => {
        const c = document.createElement('canvas')
        c.width = c.height = 240
        c.getContext('2d').drawImage(img, 0, 0, 240, 240)
        return [img.src, c.toDataURL('image/jpeg', 0.87)]
      })
      fs.writeFileSync(
        folder + 'photo-' + n + '.png',
        Buffer.from(src.split(',')[1], 'base64'),
      )
      if (n === '8')
        fs.writeFileSync(
          'dist/guest.jpg',
          Buffer.from(thumb.split(',')[1], 'base64'),
        )
      else covers[n] = thumb
      await click('close')
    }
    if (process.argv.includes('--covers'))
      fs.writeFileSync('media/arrangements.json', JSON.stringify(covers) + '\n')
    await click('new')
    assert.equal(
      await page.locator('#modal [data-act^="sample:"]').count(),
      Object.keys(samples).length + 3,
    )
    await shot('presets')
    await click('blank')
    await ready()
    assert.equal(await count(), 0)
    assert.equal(
      await page.locator('#shelfCount').textContent(),
      familyCount + ' 组 · ' + types.length + ' 款',
    )
    assert.equal(await page.locator('#cards .species').count(), familyCount)
    await shot('blank')
    await click('forms:12')
    await shot('forms')
    await click('chooseAdd:55')
    await ready()
    await slide('depth', 1)
    for (const [value, name] of [
      [0, 'bud'],
      [1, 'natural'],
      [1.3, 'open'],
    ]) {
      await slide('bloom', value)
      await shot(name)
      assert.equal((await save()).stems[0].bloom, value)
    }
    await slide('bloom', 0.43)
    const before = await save()
    await click('variant')
    await click('change:12')
    await ready()
    const now = await save()
    for (const f of [
      'depth',
      'spin',
      'cut',
      'x',
      'z',
      'tilt',
      'az',
      'bloom',
      'id',
    ])
      assert.equal(now.stems[0][f], before.stems[0][f])
    await click('undo')
    await ready()
    assert.deepEqual((await save()).stems, before.stems)
    await slide('depth', 24)
    await click('forward')
    await click('inspect')
    await click('close')
    await click('role:leaf')
    await click('add:68')
    await ready()
    await click('vase')
    await click('vessel:wide')
    await ready()
    const wide = await save()
    assert.equal(wide.vessel, 'wide')
    await click('basket')
    await click('vessel:small')
    await ready()
    await shot('small')
    assert.equal((await save()).vessel, 'small')
    await click('undo')
    await ready()
    assert.deepEqual(await save(), wide)
    await click('redo')
    await ready()
    await click('bouquet')
    await click('vessel:mini')
    await click('wrap')
    await slide('spread', 1.32)
    await click('fitPaper')
    await ready()
    await shot('mini')
    const edited = await save()
    assert.equal(edited.vessel, 'mini')
    assert(edited.spread >= 1)
    await click('new')
    await click('sample:4')
    await ready()
    await click('forms:12')
    await click('chooseAdd:13')
    await ready()
    assert.equal(await count(), 8)
    await click('list')
    await click('pick:1')
    await click('variant')
    await click('change:73')
    await ready()
    await shot('swap')
    const mixed = await save()
    assert.equal(mixed.stems[0].type, 73)
    await page.locator('#file').setInputFiles({
      name: 'roundtrip.flower.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(mixed)),
    })
    await ready()
    assert.deepEqual(mixed, await save())
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ colorScheme: 'dark' })
    await click('new')
    await click('sample:6')
    await ready()
    await click('mobile:lib')
    await shot('mobile')
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    assert.deepEqual(errors, [])
    console.log('complete')
  } catch (e) {
    await shot('failure')
    throw e
  } finally {
    await browser.close()
  }
}
test().catch((e) => {
  console.error(e.stack.slice(0, 750))
  process.exitCode = 1
})
