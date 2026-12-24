// Replay the same pointer paths in two standalone, offline builds. Keep the
// original bundle in dist/drag-v1.html before rebuilding the current version.
// Run with --old, then --new and --guard. No application globals or external services.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const folder = 'dist/drag'
const variant = process.argv[2]?.slice(2)
assert.ok(
  ['old', 'new', 'guard'].includes(variant),
  'Use --old, --new or --guard',
)
const file = variant === 'old' ? 'dist/drag-v1.html' : 'dist/FloraFold.html'
const viewport = { width: 1440, height: 940 }
const fixtures = [
  { scene: 4, name: '米白绣球', id: 1, from: [615, 456], to: [675, 485] },
  { scene: 1, name: '淡蓝飞燕草', id: 13, from: [597, 392], to: [642, 412] },
  { scene: 5, name: '紫罗兰', id: 11, from: [831, 485], to: [786, 473] },
  { scene: 'blank', name: '浅紫绣球', id: 3, from: [616, 328], to: [681, 348] },
]
const report = { variant, viewport, runs: [], errors: [], complete: false }
const saveReport = () =>
  fs.writeFileSync(
    path.join(folder, variant + '.json'),
    JSON.stringify(report, null, 2),
  )
const click = (p, act) =>
  p
    .locator('[data-act="' + act + '"]:visible')
    .first()
    .click()
async function ready(p) {
  await p.waitForFunction(
    () =>
      !document.querySelector('#boot') &&
      document.querySelector('#lighting')?.dataset.state === 'ready',
  )
  await p.waitForTimeout(160)
}
async function download(p, act, filename) {
  const incoming = p.waitForEvent('download')
  await click(p, act)
  const data = fs.readFileSync(await (await incoming).path())
  if (filename) fs.writeFileSync(filename, data)
  return data
}
const state = async (p, file) => JSON.parse(await download(p, 'save', file))

// The range outputs are written by render() after submitting each branch
// draw. The lighting controller separately reports the first full pass and
// the subsequent completion. Neither signal measures monitor scanout.
function observe() {
  const out = (window.motionLog = { frames: [] })
  const events = new AbortController()
  const first = (event, key) =>
    document.querySelector('canvas').addEventListener(
      event,
      (e) => {
        if (event !== 'pointermove' || e.buttons) out[key] ??= e.timeStamp
      },
      { capture: true, signal: events.signal },
    )
  first('pointerdown', 'start')
  first('pointermove', 'move')
  first('pointerup', 'up')
  const draws = new MutationObserver((changes) => {
    if (
      out.move &&
      !out.up &&
      changes.some((c) => c.target.tagName === 'OUTPUT')
    )
      out.frames.push(performance.now())
  })
  draws.observe(document.querySelector('#inspector'), {
    subtree: true,
    childList: true,
  })
  const lamp = document.querySelector('#lighting')
  const lights = new MutationObserver(() => {
    if (!out.up) return
    if (lamp.dataset.state === 'pending') out.full ??= performance.now()
    if (lamp.dataset.state === 'ready') {
      out.ready = performance.now()
      lights.disconnect()
      draws.disconnect()
      events.abort()
    }
  })
  lights.observe(lamp, { attributes: true, attributeFilter: ['data-state'] })
}
const round = (n) => +n.toFixed(1)
async function drag(p, { from, to, id }) {
  await p.mouse.move(...from)
  await p.evaluate(observe)
  await p.mouse.down()
  await p.mouse.move(...to, { steps: 52 })
  await p.mouse.up()
  await p.waitForFunction(() => window.motionLog.ready)
  const { frames, start, move, up, ready, full } = await p.evaluate(
    () => window.motionLog,
  )
  assert.equal(await p.locator('#inspector .count').textContent(), '#' + id)
  // The brake deliberately holds the same pose. The renderer sleeps at
  // rest, so OUTPUT mutations no longer measure frame cadence on this pass.
  if (variant === 'guard') {
    const held = await p.locator('#warn').textContent()
    assert.ok(
      frames.length > 8 || held.includes('挤压限位'),
      'Unexpected stalled drag',
    )
    return { frames: frames.length, held }
  }
  assert.ok(frames.length > 8, 'Too few frames')
  const gaps = frames.slice(1).map((t, i) => round(t - frames[i]))
  const ordered = gaps.slice().sort((a, b) => a - b)
  return {
    frames: frames.length,
    downToFirstMs: round(frames[0] - start),
    moveToFirstMs: round(frames[0] - move),
    p50Ms: ordered[Math.ceil(gaps.length * 0.5) - 1],
    p95Ms: ordered[Math.ceil(gaps.length * 0.95) - 1],
    fullPassMs: full ? round(full - up) : null,
    lightingReadyMs: round(ready - up),
    gaps,
  }
}

async function review(p, fixture) {
  const { scene, name, id, from, to } = fixture
  const tag = path.join(folder, scene + '-' + variant)
  if (scene === 'blank') {
    await click(p, 'new')
    await click(p, 'blank')
    await click(p, 'spacing:warn')
    for (const t of [12, 21, 33, 38]) await click(p, 'add:' + t)
  } else await click(p, 'sample:' + scene)
  await ready(p)
  await click(p, 'spacing:auto')
  assert.equal(
    await p.locator('#spacing [aria-pressed=true]').textContent(),
    '自动轻微避让',
  )
  if (variant !== 'old') {
    const toggle = p.locator('#spacingGuard')
    if (
      (await toggle.getAttribute('aria-pressed')) !==
      String(variant === 'guard')
    )
      await toggle.click()
    assert.equal(
      await toggle.getAttribute('aria-pressed'),
      String(variant === 'guard'),
    )
  }
  const before = await state(p, tag + '-before.flower.json')
  if (variant !== 'old')
    assert.deepEqual(
      before,
      JSON.parse(
        fs.readFileSync(path.join(folder, scene + '-old-before.flower.json')),
      ),
      'Different starting bouquet',
    )
  const metrics = await drag(p, fixture)
  await ready(p)
  const note = await p
    .locator('#warn')
    .evaluate((el) => (el.hidden ? '' : el.textContent))
  await p.screenshot({ path: tag + '.png' })
  await click(p, 'export')
  await p.waitForFunction(
    () => document.querySelector('#modal img')?.naturalHeight === 1600,
  )
  const png = await download(p, 'png', tag + '-photo.png')
  assert.equal(png.readUInt32BE(16), before.scene ? 1200 : 1600)
  assert.equal(png.readUInt32BE(20), 1600)
  const after = await state(p, tag + '.flower.json')
  const index = before.stems.findIndex((s) => s.id === id)
  assert.notDeepEqual(
    after.stems[index],
    before.stems[index],
    'Expected an actual move',
  )
  const restored = structuredClone(after)
  restored.stems[index] = before.stems[index]
  assert.deepEqual(restored, before, 'Camera, wrapping or neighbours moved')
  await click(p, 'undo')
  await ready(p)
  assert.deepEqual(
    await state(p),
    before,
    'One undo must restore the entire scene',
  )
  await p.mouse.move(...from)
  await p.mouse.down()
  await p.mouse.move(...to, { steps: 8 })
  await p.keyboard.press('Escape')
  await p.mouse.up()
  await ready(p)
  assert.deepEqual(await state(p), before, 'Esc must cancel the edit')
  report.runs.push({ scene, name, id, from, to, metrics, note })
  console.log(scene, name, { ...metrics, gaps: undefined }, note)
  saveReport()
}

;(async () => {
  fs.mkdirSync(folder, { recursive: true })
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
  try {
    report.chrome = browser.version()
    const p = await browser.newPage({
      viewport,
      acceptDownloads: true,
      locale: 'zh-CN',
    })
    p.on('pageerror', (e) => report.errors.push(e.message.slice(0, 180)))
    p.on('console', (e) => {
      if (e.type() === 'error') report.errors.push(e.text().slice(0, 180))
    })
    p.on('dialog', (d) => d.accept())
    await p.route(/^https?:/, (r) => r.abort())
    await p.goto(pathToFileURL(path.resolve(file)).href + '#4')
    await ready(p)
    report.renderer = await p.locator('#renderer').textContent()
    console.log(report.chrome, report.renderer)
    for (const fixture of fixtures) await review(p, fixture)
    assert.deepEqual(report.errors, [])
    report.complete = true
  } finally {
    saveReport()
    await browser.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 1400))
  process.exitCode = 1
})
