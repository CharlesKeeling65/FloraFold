// Run from the repo root on the built offline studio. Emulates touch, not iOS.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const out = 'dist/a2-flow/'
fs.mkdirSync(out, { recursive: true })

async function run() {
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
      name: 'a2.flower.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(file)),
    })
    await page.waitForFunction(
      () => document.querySelector('#tabs b').textContent === '2',
    )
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
    await open('starter')
    const original = await save()
    assert.equal(original.stems.find((s) => s.id === 3).type, 5)
    await tap('mobile:list')
    assert.match(await action('pick:3').textContent(), /尤加利/)
    await tap('pick:3')
    await tap('variant')
    assert.match(await action('change:5').textContent(), /圆叶/)
    assert.match(await action('change:77').textContent(), /尖叶/)
    await shot('forms')
    await tap('change:77')
    const pointed = structuredClone(original)
    pointed.stems.find((s) => s.id === 3).type = 77
    assert.deepEqual(await save(), pointed)
    await tap('undo')
    assert.deepEqual(await save(), original)
    await tap('redo')
    assert.deepEqual(await save(), pointed)
    await tap('variant')
    await tap('change:5')
    assert.deepEqual(await save(), original)
    console.log(
      'PASS starter B05 → B77, undo, redo, B05. All settings retained.',
    )

    await open('blank')
    assert.equal(await page.textContent('#tabs b'), '0')
    for (const [type, name] of [
      [77, /尖叶/],
      [78, /龟背芋/],
    ]) {
      await tap('mobile:lib')
      if (type === 77) {
        await tap('role:leaf')
        await page.selectOption('#sourceFilter', '11')
        await shot('shelf')
      }
      assert.equal(await page.locator('#cards .card').count(), 2)
      const card = page.locator('#cards .card[data-act="add:' + type + '"]')
      assert.match(await card.textContent(), name)
      await card.locator('img').evaluate((img) => img.decode())
      await card.tap()
      await ready()
    }
    const work = await save()
    assert.deepEqual(
      work.stems.map((s) => s.type),
      [77, 78],
    )
    await shot('vase')
    const before = await photo()
    fs.writeFileSync(out + 'portable.png', before)
    await reopen('reopen', work)
    assert.deepEqual(await save(), work)
    assert(before.equals(await photo()), 'Reopened export differs')
    // A white spathe behind the split leaf makes its perforations easy to see.
    const layers = structuredClone(work)
    Object.assign(layers.camera, { zoom: 1.8, lift: 10, pitch: 8 })
    Object.assign(layers.stems[0], {
      type: 71,
      tilt: 0,
      az: 0,
      spin: 0,
      z: -2,
      x: -2,
      depth: 9,
    })
    Object.assign(layers.stems[1], {
      tilt: 0,
      az: 0,
      spin: 0,
      z: 2,
      x: 0,
      depth: 9,
    })
    await reopen('pick', layers)
    await shot('layers')
    // At this fixed viewport the first point is inside the large upper-right
    // opening; the second is on the lamina between that hole and the midrib.
    for (const [x, name] of [
      [224, '白花烛'],
      [207, '龟背芋'],
    ]) {
      await page.touchscreen.tap(x, 360)
      await page.locator('#inspector .summary:visible').waitFor()
      assert.equal(await page.textContent('#inspector .summary h3'), name)
      await tap('mobile:adjust')
      await ready()
    }
    console.log(
      'PASS B78 through-hole tap selected B71, adjacent tap selected B78.',
    )
    await open('round-study')
    for (const act of ['mobile:list', 'pick:1', 'mobile:photo', 'afMode:track'])
      await tap(act)
    for (const [i, type] of [5, 77, 5].entries()) {
      const current = await save()
      assert.equal(current.camera.focusMode, 'track')
      assert.equal(current.camera.target.id, 1)
      assert.equal(current.camera.target.type, type)
      if (i === 2) break
      if (type === 5) await tap('mobile:adjust')
      await tap('variant')
      await tap('change:' + (type === 5 ? 77 : 5))
    }
    console.log('PASS autofocus on eucalyptus leaf swaps.')
    assert.deepEqual(errors, [])
    console.log(
      'PASS 390×844 touch, A2 leaves, JSON and PNG roundtrip',
      await page.textContent('#renderer'),
    )
  } catch (error) {
    await page.screenshot({ path: out + 'failed.png' }).catch(() => {})
    throw error
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e.stack.slice(0, 1000))
  process.exitCode = 1
})
