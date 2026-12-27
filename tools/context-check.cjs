// Preserve the user's last committed edit if the WebGL surface is interrupted.
// Exercise an actual WebGL loss and a second loss mid-touch, not just a DOM event.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
const assert = require('node:assert/strict')

async function run() {
  const b = await chromium.launch({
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
  const dir = 'dist/context/'
  fs.mkdirSync(dir, { recursive: true })
  try {
    for (const scene of ['blank', '4']) {
      const p = await b.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 3,
        acceptDownloads: true,
      })
      p.setDefaultTimeout(15000)
      const errors = []
      p.on('pageerror', (e) => {
        console.error(e.message.slice(0, 200))
        errors.push(e.message)
      })
      p.on('dialog', (d) => d.accept())
      await p.route(/^https?:/, (r) => r.abort())
      const ready = () =>
        p.waitForFunction(
          () =>
            !document.querySelector('#boot,#stage[aria-busy="true"]') &&
            document.querySelector('#lighting')?.dataset.state === 'ready' &&
            document.querySelector('#stage canvas').dataset.elasticActive !==
              '1',
        )
      const act = (k) =>
        p
          .locator('[data-act="' + k + '"]:visible')
          .first()
          .tap()
      const save = async () => {
        const pending = p.waitForEvent('download')
        await act('save')
        return JSON.parse(fs.readFileSync(await (await pending).path(), 'utf8'))
      }
      const photo = async (label) => {
        await act('export')
        await p.waitForFunction(
          () => document.querySelector('#modal img')?.naturalHeight >= 1200,
        )
        const src = await p.locator('#modal img').getAttribute('src')
        const image = Buffer.from(src.split(',')[1], 'base64')
        fs.writeFileSync(dir + scene + '-' + label + '.png', image)
        await act('close')
        await p.waitForFunction(() => !document.querySelector('#modal img'))
        return image
      }
      await p.goto(
        pathToFileURL('docs/studio.html').href +
          '?spacing=auto&elastic=1&guard=1#' +
          scene,
      )
      await ready()
      if (scene === 'blank') {
        await act('mobile:lib')
        await act('starter')
        await ready()
      }
      const original = await save()
      const before = await photo('before')
      const cd = await p.context().newCDPSession(p)
      const touch = (type, x, y) =>
        cd.send('Input.dispatchTouchEvent', {
          type,
          touchPoints:
            x == null ? [] : [{ x, y, id: 1, radiusX: 3, radiusY: 3 }],
        })
      const [x, y] = scene === 'blank' ? [198, 353] : [135, 389]
      for (let i = 1; i <= 2; i++) {
        if (i === 2) {
          await touch('touchStart', x, y)
          await touch('touchMove', x + 45, y + 16)
          await p.waitForFunction(
            () =>
              document.querySelector('#lighting').dataset.state === 'pending',
          )
        }
        await p.evaluate(() => {
          const g = document.querySelector('#stage canvas').getContext('webgl2')
          const e = (window.loss = g.getExtension('WEBGL_lose_context'))
          if (!e) throw Error('WEBGL_lose_context is unavailable')
          e.loseContext()
        })
        await p.waitForFunction(
          () =>
            document.querySelector('#stage canvas').dataset.context === 'lost',
        )
        if (i === 2) await touch('touchCancel')
        assert.deepEqual(await save(), original)
        await p.evaluate(() => window.loss.restoreContext())
        await p.waitForFunction(
          () =>
            document.querySelector('#stage canvas').dataset.context === 'ready',
        )
        await ready()
        assert.deepEqual(await save(), original)
        assert(
          (await photo(i)).equals(before),
          'Restored photo changed on ' + scene + ' #' + i,
        )
      }
      await p.touchscreen.tap(x, y)
      await p.waitForFunction(
        () => document.querySelector('#inspector .count')?.textContent === '#1',
      )
      assert.deepEqual(errors, [])
      console.log(
        scene,
        'PASS two context losses, preserved pose and photos, picking resumed',
      )
      await p.close()
    }
  } finally {
    await b.close()
  }
}
run().catch((e) => {
  console.error(e.stack.slice(0, 530))
  process.exitCode = 1
})
