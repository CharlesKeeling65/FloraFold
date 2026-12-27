// Capture real editor photographs in a disposable, network-blocked profile.
const { chromium } = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const b2 = process.argv.includes('--b2')
const b1 = process.argv.includes('--b1')
const a2 = process.argv.includes('--a2')
const out = b2
  ? 'dist/b2-review/'
  : b1
    ? 'dist/b1-review/'
    : a2
      ? 'dist/a2-review/'
      : 'dist/a1-review/'
fs.mkdirSync(out, { recursive: true })
const args = process.argv
  .slice(2)
  .filter((arg) => arg !== '--b2' && arg !== '--a2' && arg !== '--b1')
const scenes =
  b1 || b2
    ? (b2 ? ['carnation', 'lisianthus'] : ['sun', 'bell']).flatMap((k) =>
        ['trio', 'study', 'side', 'top', 'back', 'bud', 'open'].map(
          (s) => k + '-' + s,
        ),
      )
    : a2
      ? [
          'round-trio',
          'lance-trio',
          'round-blue',
          'lance-blue',
          'white-before',
          'white-monstera',
          'anthurium-before',
          'anthurium-leaf',
          ...['round', 'lance', 'monstera'].flatMap((k) =>
            ['study', 'side', 'top'].map((s) => k + '-' + s),
          ),
        ]
      : [
          'ivy-top',
          'star-top',
          'ivy-side',
          'star-side',
          'ivy-basket',
          'star-bouquet',
          'ivy-study',
          'star-study',
          'ivy-before',
          'star-before',
        ]
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    args: process.env.VK_ICD_FILENAMES
      ? [
          '--use-gl=angle',
          '--use-angle=vulkan',
          '--enable-gpu',
          '--use-vulkan=native',
          '--enable-features=Vulkan',
          '--disable-background-networking',
          '--disable-software-rasterizer',
        ]
      : [],
  })
  try {
    const errors = []
    const design = b2
      ? (await import('../studio/src/b2-designs.js')).b2Design
      : b1
        ? (await import('../studio/src/b1-designs.js')).b1Design
        : a2
          ? (await import('../studio/src/a2-designs.js')).a2Design
          : (await import('../studio/src/a1-designs.js')).a1Design
    for (const key of args.length ? args : scenes) {
      assert(scenes.includes(key))
      const p = await browser.newPage({
        locale: 'zh-CN',
        viewport: { width: 1380, height: 920 },
        acceptDownloads: true,
      })
      p.setDefaultTimeout(35000)
      p.on('pageerror', (e) => {
        console.error(e.message.slice(0, 145))
        errors.push(e.message)
      })
      await p.route(/^https?:/, (r) => r.abort())
      const pose = key.match(
        /^(ivy|star|monstera|round|lance|sun|bell|carnation|lisianthus)-(top|side|back|bud|open)$/,
      )
      const doc = design(pose ? pose[1] + '-study' : key)
      await p.goto(
        pathToFileURL('docs/studio.html').href + '#' + (pose ? 'blank' : key),
      )
      if (pose) {
        await p.waitForSelector('#boot', { state: 'detached' })
        const ivy = pose[1] === 'ivy',
          side = pose[2] === 'side'
        if (b1 || b2) {
          if (['bud', 'open'].includes(pose[2]))
            doc.stems[0].bloom = pose[2] === 'bud' ? 0 : 1.3
          else
            Object.assign(doc.camera, {
              pitch: pose[2] === 'top' ? 83 : 8,
              yaw: side ? 72 : pose[2] === 'back' ? 175 : 0,
              zoom: b2
                ? pose[1] === 'carnation'
                  ? 1.95
                  : 1.6
                : pose[1] === 'sun'
                  ? 1.85
                  : 1.5,
            })
          doc.title +=
            ' · ' +
            {
              side: '侧面',
              top: '俯视',
              back: '背面',
              bud: '收拢',
              open: '舒展',
            }[pose[2]]
        } else
          Object.assign(doc.camera, {
            pitch: side ? 0 : 89,
            yaw: side ? (a2 ? 75 : 90) : 0,
            zoom: a2 ? (side ? 1.25 : 1.45) : ivy ? (side ? 1.22 : 1.2) : 1.9,
          })
        if (!b1 && !b2) doc.title += ' · ' + (side ? '侧面' : '俯视')
        await p.locator('#file').setInputFiles({
          name: key + '.flower.json',
          mimeType: 'application/json',
          buffer: Buffer.from(JSON.stringify(doc)),
        })
        await p.waitForFunction(
          (t) => document.querySelector('#title span').textContent === t,
          doc.title,
        )
      }
      await p.waitForFunction(
        () =>
          !document.querySelector('#boot') &&
          document.querySelector('#lighting')?.dataset.state === 'ready',
      )
      const click = (k) =>
        p
          .locator('[data-act="' + k + '"]:visible')
          .first()
          .click()
      assert.equal(
        Number(await p.locator('#tabs b').textContent()),
        doc.stems.length,
      )
      const backup = p.waitForEvent('download')
      await click('save')
      const saved = JSON.parse(fs.readFileSync(await (await backup).path()))
      assert.deepEqual(saved, doc)
      fs.writeFileSync(out + key + '.flower.json', JSON.stringify(doc))
      await click('export')
      const image = p.locator('#modal img').first()
      await image.waitFor()
      const [full, preview] = await image.evaluate(async (i) => {
        await i.decode()
        if (i.naturalWidth !== 1600 || i.naturalHeight !== 1600)
          throw Error('Unexpected export size')
        const c = document.createElement('canvas')
        c.width = 640
        c.height = 640
        const ctx = c.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(i, 0, 0, 640, 640)
        return [i.src, c.toDataURL('image/jpeg', 0.94)]
      })
      for (const [ext, url] of [
        ['.png', full],
        ['.jpg', preview],
      ])
        fs.writeFileSync(
          out + key + ext,
          Buffer.from(url.split(',')[1], 'base64'),
        )
      console.log(
        key,
        doc.stems.length,
        await p.locator('#renderer').textContent(),
        full.length,
      )
      // The JPEG comes from the built-in 1400 px gift camera before card typography.
      if (key.endsWith('-study')) {
        await p.evaluate(() => {
          const encode = HTMLCanvasElement.prototype.toBlob
          HTMLCanvasElement.prototype.toBlob = function (
            callback,
            type,
            ...options
          ) {
            const detail =
              type === 'image/jpeg' &&
              this.width === 1400 &&
              this.height === 1400
            return encode.call(
              this,
              (b) => {
                if (detail && b) window.detail = b
                callback(b)
              },
              type,
              ...options,
            )
          }
        })
        await p.locator('#modal [data-act=gift]').click()
        await p.locator('.picker img[src]').evaluate((i) => i.decode())
        const prefix = key.split('-')[0]
        await p.locator('[data-tab=macro]').click()
        const pos = b2
          ? prefix === 'carnation'
            ? [0.52, 0.45]
            : [0.41, 0.64]
          : b1
            ? prefix === 'sun'
              ? [0.5, 0.48]
              : [0.54, 0.63]
            : a2
              ? [0.5, 0.38]
              : prefix === 'ivy'
                ? [0.45, 0.25]
                : [0.535, 0.608]
        const box = await p.locator('.picker').boundingBox()
        await p.evaluate(() => {
          window.detail = null
        })
        await p.mouse.click(
          box.x + box.width * pos[0],
          box.y + box.height * pos[1],
        )
        await p.locator('dialog.gift input#zoom').evaluate(
          (e, z) => {
            e.value = z
            e.dispatchEvent(new Event('input', { bubbles: true }))
          },
          b2
            ? prefix === 'carnation'
              ? '2.2'
              : '2.45'
            : b1
              ? prefix === 'sun'
                ? '2.1'
                : '2.65'
              : a2
                ? prefix === 'monstera'
                  ? '2.2'
                  : '2.8'
                : prefix === 'ivy'
                  ? '3.2'
                  : '4.9',
        )
        await p.waitForFunction(() => window.detail)
        const [photo, thumb] = await p.evaluate(async () => {
          const i = await createImageBitmap(window.detail)
          const c = document.createElement('canvas')
          c.width = 640
          c.height = 640
          c.getContext('2d').drawImage(i, 0, 0, 640, 640)
          const r = new FileReader()
          const source = await new Promise((ok) => {
            r.onload = () => ok(r.result)
            r.readAsDataURL(window.detail)
          })
          return [source, c.toDataURL('image/jpeg', 0.92)]
        })
        for (const [ext, url] of [
          ['-macro.jpg', photo],
          ['-thumb.jpg', thumb],
        ])
          fs.writeFileSync(
            out + prefix + ext,
            Buffer.from(url.split(',')[1], 'base64'),
          )
      }

      await p.close()
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 470))
  process.exitCode = 1
})
