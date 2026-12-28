// Real PNGs and recipes from the application. Reject different cameras,
// layouts or accidental network use. Both trees must be built before capture.
const { chromium } = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const [version, ...filter] = process.argv.slice(2)
assert(['before', 'after', 'repeat'].includes(version))
const url = pathToFileURL(
  version === 'before' ? 'dist/before/studio.html' : 'docs/studio.html',
)
const root = 'dist/plates/'
const out = root + version + '/'
fs.mkdirSync(out, { recursive: true })
;(async () => {
  const { gallery } = await import('../studio/src/gallery.js')
  const { shots } = await import('./light-cases.mjs')
  assert(!filter.some((k) => !shots.includes(k)))
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    args: [
      '--disable-background-networking',
      '--disable-sync',
      '--use-gl=angle',
      '--use-angle=vulkan',
      '--enable-gpu',
      '--use-vulkan=native',
      '--enable-features=Vulkan',
      '--disable-software-rasterizer',
    ],
  })
  try {
    const all = filter.length ? filter : shots
    for (const k of all) {
      const page = await b.newPage({
        locale: 'zh-CN',
        viewport: { width: 1380, height: 920 },
        acceptDownloads: true,
      })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (e) => {
        if (e.type() === 'error') errors.push(e.text().slice(0, 1000))
      })
      await page.route(/^https?:/, (r) => {
        errors.push(r.request().url())
        return r.abort()
      })
      page.setDefaultTimeout(45000)
      try {
        await page.goto(url.href + '#' + k)
        await page.waitForFunction(
          () =>
            !document.querySelector('#boot,#stage[aria-busy=true]') &&
            document.querySelector('#lighting')?.dataset.state === 'ready',
        )
        const card = gallery.find((g) => String(g.key) === k)
        const act = (k) =>
          page
            .locator('[data-act="' + k + '"]:visible')
            .first()
            .click()
        const save = page.waitForEvent('download')
        await act('save')
        const doc = JSON.parse(fs.readFileSync(await (await save).path()))
        assert.equal(doc.stems.length, card ? card.stems : 1)
        if (!card) assert.equal(doc.stems[0].type, Number(k.split('-')[1]))
        if (version !== 'before')
          assert.deepEqual(
            doc,
            JSON.parse(fs.readFileSync(root + 'before/' + k + '.json')),
            k,
          )
        const start = Date.now()
        await act('export')
        const raw = await page
          .locator('#modal img')
          .first()
          .evaluate(async (el) => {
            await el.decode()
            if (
              ![1200, 1600].includes(el.naturalWidth) ||
              el.naturalHeight !== 1600
            )
              throw Error('Invalid photo')
            return el.src.split(',')[1]
          })
        const png = Buffer.from(raw, 'base64')
        assert.equal(png.readUInt32BE(16), doc.scene ? 1200 : 1600)
        assert(png.length > 120000)
        assert.deepEqual(errors, [])
        if (version === 'repeat')
          assert(png.equals(fs.readFileSync(root + 'after/' + k + '.png')))
        fs.writeFileSync(out + k + '.json', JSON.stringify(doc))
        fs.writeFileSync(out + k + '.png', png)
        console.log(
          'PASS',
          version,
          k,
          doc.stems.length,
          png.length,
          Date.now() - start,
          await page.textContent('#renderer'),
        )
      } catch (e) {
        console.error(k, errors)
        throw e
      } finally {
        await page.close()
      }
    }
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 1800))
  process.exitCode = 1
})
