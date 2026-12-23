// Throttle the independent recipient web page, never the desktop editor.
// Uses only the three public sample files and a loopback test server.
const { chromium } = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const base = 'http://127.0.0.1:' + Number(process.env.PORT || 4186)
const folder = 'dist/link-check/'
fs.mkdirSync(folder, { recursive: true })
;(async () => {
  const { header, layout } = await import('../studio/src/gift-wire.js')
  const args = [
    '--no-first-run',
    '--disable-background-networking',
    '--disable-sync',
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
    headless: true,
    chromiumSandbox: true,
    executablePath: process.env.CHROME_BIN,
    args,
  })
  const stats = [],
    urls = {}
  try {
    for (const n of [1, 4, 5]) {
      const html = fs.readFileSync('docs/gifts/' + n + '.html', 'utf8')
      const data = JSON.parse(html.match(/id="gift">(.*?)<\/script>/s)[1])
      const { frontText, backText, desk, power } = data
      const images = layout(true).map((k) =>
        Buffer.from((data[k] || data.wrap[k]).split(',')[1], 'base64'),
      )
      const body = Buffer.concat([
        header({
          v: 1,
          codec: 'webp',
          wrap: true,
          frontText,
          backText,
          desk,
          power,
          sizes: images.map((b) => b.length),
        }),
        ...images,
      ])
      const res = await fetch(base + '/api/gifts', {
        method: 'POST',
        body,
        headers: {
          Origin: base,
          'X-Gift-Days': '7',
          'Content-Type': 'application/octet-stream',
        },
      })
      assert.equal(res.status, 201)
      const { id, key } = await res.json()
      try {
        for (const [mbps, latency] of [
          [10, 80],
          [2, 150],
        ]) {
          const p = await browser.newPage({
            viewport: { width: 390, height: 844 },
            hasTouch: true,
            isMobile: true,
            locale: 'zh-CN',
          })
          const session = await p.context().newCDPSession(p)
          await session.send('Network.enable')
          await session.send('Network.emulateNetworkConditions', {
            offline: false,
            latency,
            downloadThroughput: mbps * 125000,
            uploadThroughput: mbps * 125000,
          })
          await p.addInitScript(() => {
            const times = (window.frameTimes = {})
            function see() {
              if (
                !times.cover &&
                document.querySelector('#front')?.hidden === false
              )
                times.cover = Math.round(performance.now())
              if (document.querySelector('.fg-stage[data-mail]')) {
                requestAnimationFrame(
                  () => (times.ready = Math.round(performance.now())),
                )
              } else requestAnimationFrame(see)
            }
            requestAnimationFrame(see)
          })
          await p.goto(base + '/g/' + id, { waitUntil: 'domcontentloaded' })
          if (mbps === 2) {
            await p.locator('#front:visible').tap()
            await p.waitForSelector('#front[aria-pressed=true]')
            await p.waitForSelector('.fg-stage[data-mail=opening]')
          }
          await p.waitForFunction(() => !!window.frameTimes.ready)
          const times = await p.evaluate(() => window.frameTimes)
          const row = { n, mbps, latency, bytes: body.length, ...times }
          stats.push(row)
          console.log(row)
          await p.close()
        }
      } finally {
        if (process.argv.includes('--keep-demos')) urls[n] = base + '/g/' + id
        else
          await fetch(base + '/api/gifts/' + id, {
            method: 'DELETE',
            headers: { Origin: base, Authorization: 'Bearer ' + key },
          })
      }
    }
    fs.writeFileSync(folder + 'speed.json', JSON.stringify(stats, null, 2))
    if (process.argv.includes('--keep-demos'))
      fs.writeFileSync(folder + 'demos.json', JSON.stringify(urls, null, 2))
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.message.slice(0, 180))
  process.exitCode = 1
})
