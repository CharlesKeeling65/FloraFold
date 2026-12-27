const { chromium } = require('playwright'),
  fs = require('node:fs'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('node:url')
// Run a fixed sequence of mobile-size edits on the same page for three minutes.
// Optionally compare a previous release with a local HTML path and a label.
const v = process.argv[3] || 'current'
assert(/^[a-z0-9_-]+$/i.test(v))
const folder = 'dist/endurance/' + v + '/',
  url = pathToFileURL(process.argv[2] || 'docs/studio.html').href
fs.mkdirSync(folder, { recursive: true })
const out = { v, errors: [], snap: [], actions: 0, rounds: [] }
const save = () =>
  fs.writeFileSync(folder + 'memory.json', JSON.stringify(out, null, 2))
const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(ms, 0)))
const MiB = (b) => +(b / 1048576).toFixed(1)
async function main() {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
    chromiumSandbox: true,
    args: process.env.VK_ICD_FILENAMES
      ? [
          '--enable-gpu',
          '--use-gl=angle',
          '--use-angle=vulkan',
          '--enable-features=Vulkan',
          '--use-vulkan=native',
          '--disable-software-rasterizer',
          '--disable-background-networking',
          '--disable-sync',
          '--enable-precise-memory-info',
        ]
      : ['--enable-precise-memory-info'],
  })
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 3,
    })
    const cd = await p.context().newCDPSession(p),
      browser = await b.newBrowserCDPSession()
    await cd.send('Emulation.setHardwareConcurrencyOverride', {
      hardwareConcurrency: 6,
    })
    await p.route(/^https?:/, (r) => r.abort())
    p.on('dialog', (d) => d.accept())
    p.on('pageerror', (e) => out.errors.push(e.message.slice(0, 130)))
    p.on('crash', () => out.errors.push('page crashed'))
    await p.addInitScript(() => {
      window.glCounts = {}
      window.contextLost = 0
      addEventListener('webglcontextlost', () => window.contextLost++, true)
      for (const k of [
        'Buffer',
        'Texture',
        'Program',
        'Framebuffer',
        'Renderbuffer',
        'VertexArray',
      ]) {
        const proto = WebGL2RenderingContext.prototype
        window.glCounts[k] = 0
        for (const [verb, dir] of [
          ['create', 1],
          ['delete', -1],
        ]) {
          const key = verb + k,
            orig = proto[key]
          if (orig)
            proto[key] = function (...args) {
              const res = orig.apply(this, args)
              if (dir > 0 ? res : args[0]) window.glCounts[k] += dir
              return res
            }
        }
      }
    })
    const ready = async () => {
      await p.waitForFunction(
        () =>
          !document.querySelector('#boot,#stage[aria-busy="true"]') &&
          document.querySelector('#lighting')?.dataset.state === 'ready' &&
          document.querySelector('#stage canvas').dataset.elasticActive !== '1',
        null,
        { timeout: 25000 },
      )
    }
    const click = async (act) => {
      await p.evaluate((k) => {
        const e =
          document.querySelector('dialog[open] [data-act="' + k + '"]') ||
          document.querySelector('[data-act="' + k + '"]')
        if (!e || e.disabled) throw Error('missing ' + k)
        e.click()
      }, act)
      out.actions++
    }
    const scene = async (n) => {
      await click('new')
      await click(n === 'blank' ? 'blank' : 'sample:' + n)
      await p.waitForFunction(() => !document.querySelector('dialog[open]'))
      await ready()
      const count = await p.locator('#tabs b').textContent()
      assert.equal(
        Number(count),
        n === 'blank' ? 0 : [0, 22, 25, 10, 7, 15, 25, 17][+n],
      )
    }
    const snap = async (label, gc = false) => {
      if (gc) {
        await cd.send('HeapProfiler.collectGarbage')
        await sleep(180)
      }
      const heap = await cd.send('Runtime.getHeapUsage')
      const dom = await cd.send('Memory.getDOMCounters')
      // Linux PSS covers the test browser’s renderer processes, including native buffers.
      // It is not the JavaScript heap or device GPU memory. Omit if unavailable.
      const processes = await browser.send('SystemInfo.getProcessInfo')
      const values = {}
      for (const proc of processes.processInfo.filter(
        (o) => o.type === 'renderer' || o.type === 'GPU',
      )) {
        try {
          const txt = fs.readFileSync(
            '/proc/' + proc.id + '/smaps_rollup',
            'utf8',
          )
          const pss = parseInt(txt.match(/^Pss:\s+(\d+)/m)[1])
          values[proc.type] = (values[proc.type] || 0) + pss
        } catch {}
      }
      const row = {
        label,
        ms: Date.now() - start,
        gc,
        actions: out.actions,
        pssMiB: values.renderer ? MiB(values.renderer * 1024) : null,
        heapMiB: MiB(heap.usedSize),
        workers: p.workers().length,
        ...dom,
        ...(await p.evaluate(() => ({
          gl: window.glCounts,
          lost: window.contextLost,
          previews: document.querySelectorAll('#modal img').length,
          stems: document.querySelector('#tabs b').textContent,
        }))),
      }
      out.snap.push(row)
      save()
      console.log(
        label,
        row.actions,
        row.pssMiB,
        row.heapMiB,
        row.gl.Buffer,
        row.gl.Texture,
        row.nodes,
        row.lost,
      )
    }
    const photo = async (name) => {
      await click('export')
      await p.waitForFunction(
        () => document.querySelector('#modal img')?.naturalHeight >= 1200,
      )
      if (name) {
        const src = await p.locator('#modal img').getAttribute('src')
        fs.writeFileSync(
          folder + name + '.png',
          Buffer.from(src.split(',')[1], 'base64'),
        )
      }
      await click('close')
      await sleep(75)
    }
    await p.goto(url + '?spacing=warn#blank')
    await ready()
    const start = Date.now()
    out.device = await p.evaluate(() => [
      navigator.hardwareConcurrency,
      navigator.deviceMemory,
      document.querySelector('#renderer').textContent,
    ])
    const edit = async () => {
      await click('add:12')
      await ready()
      await click('copy')
      await ready()
      await click('delete')
      await ready()
      await click('undo')
      await ready()
      await click('redo')
      await ready()
    }
    for (const n of [1, 2, 3, 4, 5, 6, 7, 'blank']) await scene(n)
    await edit()
    await photo('warm')
    await sleep(600)
    await snap('warm', true)
    for (let round = 1; round <= 3; round++) {
      const tick = Date.now()
      for (const [i, n] of [1, 2, 3, 4, 5, 6, 7, 'blank'].entries()) {
        await scene(n)
        await edit()
        await photo(round === 3 ? 'end-' + n : '')
        await snap(round + '-' + n)
        await sleep(7500 * (i + 1) - (Date.now() - tick))
      }
      out.rounds.push(Date.now() - tick)
      await snap('end-' + round, true)
    }
    assert.equal(out.actions, 239)
    assert.equal(out.snap.length, 28)
    assert(!out.errors.length)
    assert(!out.snap.some((t) => t.lost))
    out.complete = true
    save()
  } catch (e) {
    out.errors.push(e.message.slice(0, 250))
    save()
    throw e
  } finally {
    await b.close()
  }
}
main().catch((e) => {
  console.error(e.stack.slice(0, 550))
  process.exitCode = 1
})
