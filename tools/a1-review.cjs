// Capture real editor photographs in a disposable, network-blocked profile.
const { chromium } = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const batch =
  ['c1', 'b2', 'b1', 'a2'].find((k) => process.argv.includes('--' + k)) || 'a1'
const out = 'dist/' + batch + '-review/'
fs.mkdirSync(out, { recursive: true })
const args = process.argv.slice(2).filter((arg) => arg !== '--' + batch)
// Macro pick coordinates (fraction of the frame), gift-camera zoom and alternate-view zoom.
const settings = {
  ivy: [[0.45, 0.25], '3.2'],
  star: [[0.535, 0.608], '4.9'],
  monstera: [[0.5, 0.38], '2.2'],
  round: [[0.5, 0.38], '2.8'],
  lance: [[0.5, 0.38], '2.8'],
  sun: [[0.5, 0.48], '2.1', 1.85],
  bell: [[0.54, 0.63], '2.65', 1.5],
  carnation: [[0.52, 0.45], '2.2', 1.95],
  lisianthus: [[0.41, 0.64], '2.45', 1.6],
  calla: [[0.45, 0.635], '2.45', 1.92],
  bird: [[0.50, 0.445], '1.85', 1.42],
}
const a2 = batch === 'a2'
const stems = {
  c1: ['calla', 'bird'],
  b1: ['sun', 'bell'],
  b2: ['carnation', 'lisianthus'],
}[batch]
const views =
  batch === 'c1'
    ? ['vase', 'study', 'side', 'top', 'back']
    : ['trio', 'study', 'side', 'top', 'back', 'bud', 'open']
const scenes = stems
  ? stems.flatMap((k) => views.map((s) => k + '-' + s))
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
    const design = (await import('../studio/src/' + batch + '-designs.js'))[
      batch + 'Design'
    ]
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
        /^(ivy|star|monstera|round|lance|sun|bell|carnation|lisianthus|calla|bird)-(top|side|back|bud|open)$/,
      )
      const doc = design(pose ? pose[1] + '-study' : key)
      await p.goto(
        pathToFileURL('docs/studio.html').href + '#' + (pose ? 'blank' : key),
      )
      if (pose) {
        await p.waitForSelector('#boot', { state: 'detached' })
        const ivy = pose[1] === 'ivy',
          side = pose[2] === 'side'
        if (stems) {
          if (['bud', 'open'].includes(pose[2]))
            doc.stems[0].bloom = pose[2] === 'bud' ? 0 : 1.3
          else
            Object.assign(doc.camera, {
              pitch: pose[2] === 'top' ? (batch === 'c1' ? 40 : 83) : 8,
              yaw: side ? 72 : pose[2] === 'back' ? 175 : 0,
              zoom: settings[pose[1]][2],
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
        if (!stems) doc.title += ' · ' + (side ? '侧面' : '俯视')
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
        const [pos, zoom] = settings[prefix]
        const box = await p.locator('.picker').boundingBox()
        await p.evaluate(() => {
          window.detail = null
        })
        await p.mouse.click(
          box.x + box.width * pos[0],
          box.y + box.height * pos[1],
        )
        await p.locator('dialog.gift input#zoom').evaluate((e, z) => {
          e.value = z
          e.dispatchEvent(new Event('input', { bubbles: true }))
        }, zoom)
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
