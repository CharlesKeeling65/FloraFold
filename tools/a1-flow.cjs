// Local interaction regression. Use a disposable profile with no network.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const batch =
  ['c1', 'b2', 'b1'].find((k) => process.argv.includes('--' + k)) || 'a1'
const out = batch === 'a1' ? 'dist/a1-flow/' : 'dist/' + batch + '-mixed/'
const source = { c1: '14', b2: '13', b1: '12', a1: '10' }[batch]
const branches = {
  c1: [
    [83, 'main', '海芋', 28.5, 0],
    [84, 'main', '天堂鸟', 19.5, 0],
  ],
  b2: [
    [81, 'main', '康乃馨', 28.5, 4],
    [82, 'filler', '洋桔梗', 19.5, 6],
  ],
  b1: [
    [79, 'main', '向日葵', 28.5, 3],
    [80, 'filler', '风铃草', 19.5, 4],
  ],
  a1: [
    [75, 'leaf', '常春藤', 28.5, 12],
    [76, 'filler', '满天星', 19.5, 3],
  ],
}[batch]
const types = branches.map(([type]) => type)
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
    headless: true,
    chromiumSandbox: true,
    args,
  })
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    acceptDownloads: true,
    locale: 'zh-CN',
    hasTouch: true,
  })
  page.setDefaultTimeout(16000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('dialog', (d) => d.accept())
  await page.route(/^https?:/, (r) => {
    errors.push('External request')
    return r.abort()
  })
  const action = (k) => page.locator('[data-act="' + k + '"]:visible').first()
  const click = (k) => action(k).click()
  const ready = () =>
    page.waitForFunction(
      () =>
        !document.querySelector('#boot,#stage[aria-busy=true]') &&
        document.querySelector('#lighting')?.dataset.state === 'ready',
    )
  const slide = async (k, value) => {
    await page.locator('[data-range="' + k + '"]').evaluate((el, n) => {
      el.value = n
      for (const type of ['input', 'change'])
        el.dispatchEvent(new Event(type, { bubbles: true }))
    }, value)
    await ready()
  }
  const save = async () => {
    await ready()
    const next = page.waitForEvent('download')
    await click('save')
    return JSON.parse(fs.readFileSync(await (await next).path(), 'utf8'))
  }
  const photo = async (width = 1600) => {
    await ready()
    await click('export')
    const data = await page
      .locator('#modal img')
      .first()
      .evaluate(async (i) => {
        await i.decode()
        return [i.naturalWidth, i.naturalHeight, i.src.split(',')[1]]
      })
    assert.deepEqual(data.slice(0, 2), [width, 1600])
    await click('close')
    return Buffer.from(data[2], 'base64')
  }
  try {
    await page.goto(pathToFileURL('docs/studio.html').href + '#blank')
    await ready()
    assert.equal(await page.textContent('#tabs b'), '0')
    await page.selectOption('#sourceFilter', source)
    assert.equal(await page.locator('#cards .card').count(), 2)
    for (const [type, role, name, tilt, leaves] of branches) {
      await click('role:' + role)
      const card = action('add:' + type)
      assert.match(await card.textContent(), new RegExp(name))
      await card.locator('img').evaluate((i) => i.decode())
      await card.click()
      await slide('tilt', tilt)
      await click('trim')
      assert.equal(await page.locator('[data-act^="leaf:"]').count(), leaves)
      await slide('cut', 1.5)
      if (leaves) await click('leaf:0')
      const trimmed = await save()
      const stem = trimmed.stems.at(-1)
      assert.equal(stem.type, type)
      assert.equal(stem.tilt, tilt)
      assert.equal(stem.cut, 1.5)
      assert.deepEqual(stem.removed, leaves ? [0] : [])
      await click('undo')
      const restored = (await save()).stems.at(-1)
      assert.deepEqual(restored.removed, [])
      if (!leaves) assert.equal(restored.cut, 0)
      await click('redo')
      assert.deepEqual(await save(), trimmed)
      await click('adjust')
      await click('copy')
      const copy = (await save()).stems.at(-1)
      assert.notEqual(copy.id, stem.id)
      assert.equal(copy.type, type)
      assert.deepEqual(copy.removed, stem.removed)
      await click('delete')
      assert.deepEqual(await save(), trimmed)
      console.log(
        'B' + type,
        'filtered, tilted, trimmed, undo/redo, copied, deleted',
      )
    }
    await click('list')
    await click('pick:2')
    if (batch === 'c1') {
      assert.equal(await page.locator('[data-range="bloom"]').count(), 0)
    } else
      for (const amount of [0, 1.3, 0.73]) {
        await slide('bloom', amount)
        assert.equal((await save()).stems[1].bloom, amount)
      }
    await click('basket')
    await click('vessel:small')
    assert.equal((await save()).vessel, 'small')
    await click('bouquet')
    await click('vessel:bouquet')
    await click('wrap')
    await click('shape:1')
    await slide('spread', 1.29)
    await click('photo')
    await click('afMode:track')
    const tracked = await save()
    assert.equal(tracked.hand, true)
    assert.equal(tracked.wrapShape, 'roll')
    assert.equal(tracked.spread, 1.29)
    assert.equal(tracked.camera.focusMode, 'track')
    assert.equal(tracked.camera.target.type, types[1])
    assert.match(await page.textContent('#afSubject'), /追焦/)
    await click('afMode:group')
    const work = await save()
    assert.equal(work.camera.focusMode, 'group')
    assert.equal(work.camera.target, null)
    assert.match(await page.textContent('#afSubject'), /测距点/)
    console.log('Basket, paper, tracking and whole-bouquet focus')
    const before = await photo()
    fs.writeFileSync(out + 'portable.png', before)
    await click('new')
    await click('blank')
    await ready()
    assert.equal(await page.textContent('#tabs b'), '0')
    await page.locator('#file').setInputFiles({
      name: 'mixed.flower.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(work)),
    })
    await page.waitForFunction(
      () => document.querySelector('#tabs b').textContent === '2',
    )
    assert.deepEqual(await save(), work)
    assert.ok(before.equals(await photo()), 'Reopened export differs')
    await page.setViewportSize({ width: 390, height: 844 })
    await action('mobile:lib').tap()
    await page.selectOption('#sourceFilter', source)
    for (const type of types) {
      await page.locator('#cards .card[data-act="add:' + type + '"]').tap()
      await ready()
      await action('mobile:lib').tap()
    }
    assert.deepEqual(
      (await save()).stems.map((b) => b.type),
      [...types, ...types],
    )
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    // The imported bouquets keep a different axis, grip and paper collar.
    await page.setViewportSize({ width: 1440, height: 940 })
    for (const n of [1, 4, 5]) {
      await page.goto(
        pathToFileURL('docs/studio.html').href + '?test=' + n + '#' + n,
      )
      const old = await save()
      assert.equal(old.scene, n)
      await page.selectOption('#sourceFilter', source)
      for (const type of types) {
        await click('add:' + type)
        await ready()
      }
      const mixed = await save()
      assert.deepEqual(mixed.stems.slice(0, -2), old.stems)
      assert.deepEqual(
        mixed.stems.slice(-2).map((b) => b.type),
        types,
      )
      assert.deepEqual(mixed.camera, old.camera)
      assert.equal(mixed.originalWrap, old.originalWrap)
      fs.writeFileSync(out + 'mixed-' + n + '.png', await photo(1200))
      await click('undo')
      await click('undo')
      assert.deepEqual(await save(), old)
      console.log('original + both additions + undo', n)
    }
    assert.deepEqual(errors, [])
    console.log(
      'PASS JSON + PNG roundtrip, 390px touch additions,',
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
  console.error(e.stack.slice(0, 700))
  process.exitCode = 1
})
