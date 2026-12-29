// Render the application's own vector mark on an opaque iOS icon tile.
// No external art, photos or fonts. The resulting PNG is part of the project.
const { chromium } = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
;(async () => {
  const html = fs.readFileSync('studio/src/page.html', 'utf8')
  const mark = html.match(/<h1[^>]+>(<svg.*?<\/svg>)FloraFold<\/h1>/)[1]
  assert(mark.includes('viewBox="0 0 44 44"') && !mark.includes('href'))
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    args: ['--disable-background-networking', '--disable-sync'],
  })
  try {
    const p = await browser.newPage({ viewport: { width: 1024, height: 1024 } })
    await p.context().setOffline(true)
    await p.setContent(`<!doctype html><style>
 html{background:#0667e4}
 body{height:100vh;margin:0;display:grid;place-items:center;color:white;
 background:radial-gradient(110% 112% at 25% -25%,#5acaff 0%,#158af7 52%,#0668db 92%,#055bc0 128%)}
 svg{width:796px;height:796px;stroke-width:1.95;transform:translateY(-24px);stroke-linecap:round}
 </style>${mark}`)
    const folder = 'mobile/ios/Assets.xcassets/AppIcon.appiconset'
    fs.mkdirSync(folder, { recursive: true })
    const raw = await p.screenshot({ path: folder + '/FloraFold.png' })
    assert.equal(raw[25], 2, 'Icon must have opaque RGB pixels')
    assert.equal(raw.readUInt32BE(16), 1024)
    assert.equal(raw.readUInt32BE(20), 1024)
    for (const size of [192, 512]) {
      await p.setViewportSize({ width: size, height: size })
      await p.addStyleTag({
        content:
          'svg{width:77.734vw;height:77.734vw;transform:translateY(-2.34vw)}',
      })
      await p.screenshot({ path: 'mobile/icon-' + size + '.png' })
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
