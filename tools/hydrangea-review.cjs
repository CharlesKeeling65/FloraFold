// Offline desktop replay. Run after npm run build. Optional --scene=4|blank
// and --variant=old|new|guard select individual trials for diagnosis.
// Both the pose and the image are exported through the public UI.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { parseArgs } = require('node:util')

const { values: filter } = parseArgs({
  options: { scene: { type: 'string' }, variant: { type: 'string' } },
})
const folder = 'dist/hydrangea'
const file = (name) => path.join(folder, name)
const json = (name, data) =>
  fs.writeFileSync(file(name + '.json'), JSON.stringify(data, null, 2) + '\n')
const viewport = { width: 1440, height: 940 }
const fixtures = [
  {
    scene: 4,
    name: '米白绣球',
    id: 1,
    from: [615, 456],
    to: [675, 485],
    away: [545, 428],
  },
  {
    scene: 'blank',
    name: '浅紫绣球',
    id: 3,
    from: [616, 328],
    to: [681, 348],
    away: [536, 305],
  },
].filter((f) => !filter.scene || String(f.scene) === filter.scene)
const variants = ['old', 'new', 'guard'].filter(
  (v) => !filter.variant || filter.variant === v,
)
assert(
  fixtures.length && variants.length,
  'Use --scene=4|blank or --variant=old|new|guard',
)
const report = { viewport, runs: [], errors: [], complete: false }
const round = (n) => +n.toFixed(2)
const click = (page, action) =>
  page
    .locator('[data-act="' + action + '"]:visible')
    .first()
    .click()
async function ready(page) {
  // Releasing the pointer may schedule another draw after this event loop.
  await page.waitForTimeout(100)
  await page.waitForFunction(
    () =>
      !document.querySelector('#boot') &&
      document.querySelector('#lighting')?.dataset.state === 'ready' &&
      document.querySelector('canvas')?.dataset.elasticActive !== '1',
  )
  await page.waitForTimeout(100)
}

async function toggle(page, id, value) {
  const el = page.locator(id)
  await el.waitFor({ state: 'visible' })
  if ((await el.getAttribute('aria-pressed')) !== String(value))
    await el.click()
  assert.equal(await el.getAttribute('aria-pressed'), String(value), id)
}
async function download(page, action, name) {
  const result = page.waitForEvent('download')
  await click(page, action)
  const bytes = fs.readFileSync(await (await result).path())
  if (name) fs.writeFileSync(file(name), bytes)
  return bytes
}
const state = async (page, tag) =>
  JSON.parse(await download(page, 'save', tag && tag + '.flower.json'))
function sameNeighbours(start, after, id) {
  const i = start.stems.findIndex((b) => b.id === id)
  assert.notDeepEqual(
    start.stems[i],
    after.stems[i],
    'No movement of target stem',
  )
  const restore = structuredClone(after)
  restore.stems[i] = start.stems[i]
  assert.deepEqual(restore, start, 'A neighbour, wrap or camera shifted')
}

// Compare actual exported PNG pixels with the same arrangement and camera.
// The temporary canvas exists only after all measurements have settled.
function comparePhoto(compare) {
  const img = document.querySelector('#modal img')
  const width = img.naturalWidth,
    height = img.naturalHeight
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0)
  const pixels = ctx.getImageData(0, 0, width, height).data
  if (!compare) {
    window.referencePixels = pixels
    return null
  }
  const ref = window.referencePixels
  if (ref.length !== pixels.length) throw Error('Different photo sizes')
  let max = 0,
    sum = 0,
    changed = 0,
    x = 0,
    y = 0
  for (let i = 0; i < pixels.length; i += 4) {
    const diff = Math.max(
      Math.abs(pixels[i] - ref[i]),
      Math.abs(pixels[i + 1] - ref[i + 1]),
      Math.abs(pixels[i + 2] - ref[i + 2]),
    )
    max = Math.max(max, diff)
    if (diff <= 8) continue
    changed++
    sum += diff
    x += ((i / 4) % width) * diff
    y += Math.floor(i / 4 / width) * diff
  }
  delete window.referencePixels
  return {
    width,
    height,
    changedOver8: changed,
    maxChannelDelta: max,
    centrePct: sum
      ? [(100 * x) / sum / width, (100 * y) / sum / height].map(
          (n) => +n.toFixed(2),
        )
      : null,
  }
}
async function photo(page, tag, scene, compare = false) {
  await click(page, 'export')
  await page.waitForFunction(
    () => document.querySelector('#modal img')?.naturalHeight === 1600,
  )
  assert.match(await page.locator('#modal').innerText(), /动态光照/)
  const diff = await page.evaluate(comparePhoto, compare)
  const bytes = await download(page, 'png', tag + '-photo.png')
  assert.equal(bytes.readUInt32BE(16), scene === 'blank' ? 1600 : 1200)
  assert.equal(bytes.readUInt32BE(20), 1600)
  return diff
}

// Track display updates only via DOM. The inspector changes after a branch
// draw. A stopped guard may legitimately suppress further draws. RAF tracks
// elastic motion separately, including the period after pointer release.
function observe() {
  const canvas = document.querySelector('canvas'),
    lamp = document.querySelector('#lighting')
  const log = (window.hydroTrace = {
    frames: [],
    loads: [],
    lamps: [],
    spring: [],
  })
  const controller = new AbortController()
  let from, raf
  for (const type of ['pointerdown', 'pointermove', 'pointerup']) {
    canvas.addEventListener(
      type,
      (e) => {
        if (type === 'pointerdown') {
          log.down = e.timeStamp
          from = [e.clientX, e.clientY]
        }
        if (type === 'pointerup') log.up = e.timeStamp
        if (
          type === 'pointermove' &&
          e.buttons &&
          Math.hypot(e.clientX - from[0], e.clientY - from[1]) >= 6
        )
          log.move ??= e.timeStamp
      },
      { capture: true, signal: controller.signal },
    )
  }
  const draws = new MutationObserver((records) => {
    if (
      log.move &&
      !log.up &&
      records.some((r) => r.target.tagName === 'OUTPUT')
    )
      log.frames.push(performance.now())
  })
  draws.observe(document.querySelector('#inspector'), {
    subtree: true,
    childList: true,
  })
  const lights = new MutationObserver(() => {
    log.lamps.push([performance.now(), lamp.dataset.state])
  })
  lights.observe(lamp, { attributes: true, attributeFilter: ['data-state'] })
  const active = new MutationObserver(() => {
    log.spring.push([performance.now(), canvas.dataset.elasticActive === '1'])
  })
  active.observe(canvas, {
    attributes: true,
    attributeFilter: ['data-elastic-active'],
  })
  function sample() {
    log.loads.push([
      performance.now(),
      Number(canvas.dataset.elasticMm || 0),
      canvas.dataset.elasticActive === '1',
    ])
    raf = requestAnimationFrame(sample)
  }
  sample()
  window.stopTrace = () => {
    cancelAnimationFrame(raf)
    controller.abort()
    draws.disconnect()
    lights.disconnect()
    active.disconnect()
    return log
  }
}
async function drag(page, fixture, release = false) {
  const { id, from, to, away } = fixture
  await page.mouse.move(...from)
  await page.evaluate(observe)
  await page.mouse.down()
  await page.mouse.move(...to, { steps: 52 })
  if (release) {
    // Keep exactly the same grip. A second click could select an occluding
    // floret. Move briskly out of the pocket and observe the passive return.
    await page.evaluate(() => (window.hydroTrace.hold = performance.now()))
    await page.waitForTimeout(420)
    await page.evaluate(() => (window.hydroTrace.retreat = performance.now()))
    await page.mouse.move(...away, { steps: 5 })
  }
  await page.mouse.up()
  await ready(page)
  const trace = await page.evaluate(() => window.stopTrace())
  const { frames, loads, lamps, move, up, hold, retreat, spring } = trace
  assert.ok(move && up && frames.length, 'Drag produced no frame')
  assert.equal(await page.locator('#inspector .count').textContent(), '#' + id)
  const note = await page
    .locator('#warn')
    .evaluate((el) => (el.hidden ? '' : el.textContent))
  // Never count the deliberate 420 ms hold as a dropped frame, nor the
  // intervals straddling the hold boundaries. Keep all other long frames.
  const gaps = frames
    .slice(1)
    .flatMap((v, i) =>
      release && frames[i] < retreat && v > hold ? [] : [round(v - frames[i])],
    )

  const sorted = [...gaps].sort((a, b) => a - b)
  const q = (p) => sorted[Math.ceil(p * sorted.length) - 1] ?? null
  const full = lamps.find(([t, s]) => t >= up && s === 'pending')?.[0]
  const readyAt = lamps.filter(([t, s]) => t >= up && s === 'ready').at(-1)?.[0]
  const lastMoving = loads.filter((a) => a[2]).at(-1)
  const settledAt = spring
    .filter(([t, moving]) => t >= up && !moving)
    .at(-1)?.[0]
  const sampleMs = loads.map(([t, mm, active]) => [round(t - up), mm, +active])
  // Once the stop engages the sliders may correctly remain still. Keep
  // the browser refresh cadence separate from visible pose changes.
  const raf = loads.filter(([t]) => t >= move && t <= up)
  const intervals = raf
    .slice(1)
    .flatMap(([t], i) =>
      release && raf[i][0] < retreat && t > hold ? [] : [round(t - raf[i][0])],
    )
    .sort((a, b) => a - b)
  const refresh = (p) => intervals[Math.ceil(p * intervals.length) - 1] ?? null
  const peakMm = Math.max(...loads.map((a) => a[1]))
  assert.ok(
    Number.isFinite(peakMm) && peakMm <= 12.51,
    'Out-of-range displacement',
  )
  const settledMm = loads.at(-1)[1]
  assert.equal(loads.at(-1)[2], false, 'Spring did not settle')
  const data = {
    note,
    frames: frames.length,
    rafP50Ms: refresh(0.5),
    rafP95Ms: refresh(0.95),
    firstMs: round(frames[0] - move),
    gaps,
    p50Ms: q(0.5),
    p95Ms: q(0.95),
    fullPassMs: full ? round(full - up) : null,
    lightingReadyMs: readyAt ? round(readyAt - up) : null,
    lastMovingMs: lastMoving ? round(lastMoving[0] - up) : null,
    springSettledMs: settledAt ? round(settledAt - up) : 0,
    // This is the delay from the final elastic rest to the ready signal.
    // Lighting can overlap the renderer; this is not GPU-only time.
    lightingTailMs: readyAt
      ? round(Math.max(0, readyAt - (settledAt ?? up)))
      : null,
    peakMm,
    settledMm,
    sampleMs,
  }
  if (release) {
    data.retreatMs = round(retreat - up)
    data.compressedMm = loads.filter((a) => a[0] <= retreat).at(-1)[1]
    data.releaseMm = loads.filter((a) => a[0] <= up).at(-1)[1]
    data.afterReleaseFrames = loads.filter(
      ([t, , active]) => t >= up && active,
    ).length
  }
  return data
}
async function verifyUndo(page, start) {
  await click(page, 'undo')
  await ready(page)
  assert.deepEqual(
    await state(page),
    start,
    'One undo must restore the whole document',
  )
}

async function run(page, fixture, variant, original) {
  const { scene, id } = fixture,
    tag = scene + '-' + variant,
    elastic = variant !== 'old',
    guard = variant === 'guard'
  console.log(tag, 'start')
  const url = pathToFileURL(path.resolve('dist/FloraFold.html'))
  url.search = new URLSearchParams({
    spacing: 'auto',
    guard: String(+guard),
    elastic: String(+elastic),
  }).toString()
  // A hash-only navigation from #4 to #blank leaves the edited document
  // mounted. Always enter the same gallery, then create the vase via UI.
  url.hash = '4'
  await page.goto(url.href)
  await ready(page)
  report.renderer = await page.locator('#renderer').textContent()
  if (scene === 'blank') {
    // Use literal positions for the common initial vase, then enable automatic
    // spacing before replaying the press. Only the chosen stem may move.
    await click(page, 'new')
    await click(page, 'blank')
    assert.equal(await page.locator('#tabs b').textContent(), '0')
    await click(page, 'spacing:warn')
    for (const t of [12, 21, 33, 38]) await click(page, 'add:' + t)
    await click(page, 'spacing:auto')
  }
  await toggle(page, '#spacingGuard', guard)
  await toggle(page, '#elasticToggle', elastic)
  await ready(page)
  const start = await state(page, original ? null : scene + '-start')
  assert.equal(start.stems.length, scene === 4 ? 7 : 4)
  if (original) assert.deepEqual(start, original)
  const initialMm = await page
    .locator('canvas')
    .first()
    .evaluate((el) => Number(el.dataset.elasticMm || 0))
  assert.equal(
    initialMm,
    0,
    'The clear starting arrangement must keep its rest shape',
  )
  const metrics = await drag(page, fixture)
  if (!elastic) assert.equal(metrics.peakMm, 0)
  if (variant === 'new') assert(metrics.peakMm > 0, 'No deformation observed')
  await page.screenshot({ path: file(tag + '.png') })
  const after = await state(page, tag)
  sameNeighbours(start, after, id)
  await photo(page, tag, scene)
  const record = { ...fixture, variant, initialMm, metrics }
  if (elastic) {
    await toggle(page, '#elasticToggle', false)
    await ready(page)
    assert.deepEqual(
      await state(page, tag + '-rigid'),
      after,
      'Toggling elasticity edited the project',
    )
    record.diff = await photo(page, tag + '-rigid', scene, true)
    if (metrics.settledMm > 0.1)
      assert(record.diff.changedOver8 > 0, 'Elastic shape missing from PNG')
    await toggle(page, '#elasticToggle', true)
    await ready(page)
  }
  await verifyUndo(page, start)
  if (variant === 'new') {
    record.rebound = await drag(page, fixture, true)
    const end = await state(page, scene + '-away')
    sameNeighbours(start, end, id)
    await photo(page, scene + '-away', scene)
    await verifyUndo(page, start)
  }
  await click(page, 'new')
  await click(page, 'blank')
  await page.locator('#file').setInputFiles(file(tag + '.flower.json'))
  await page.waitForFunction(
    (n) => Number(document.querySelector('#tabs b')?.textContent) === n,
    start.stems.length,
  )
  await ready(page)
  assert.deepEqual(await state(page), after, 'Saved poses changed on reopen')
  record.reopenedMm = await page
    .locator('canvas')
    .first()
    .evaluate((el) => Number(el.dataset.elasticMm || 0))
  assert(
    Math.abs(record.reopenedMm - metrics.settledMm) < 0.12,
    'Reopening changed the settled contact',
  )
  json(tag, record)
  report.runs.push(record)
  console.log(tag, {
    p50: metrics.p50Ms,
    p95: metrics.p95Ms,
    light: metrics.lightingReadyMs,
    mm: metrics.settledMm,
    away: record.rebound?.settledMm,
    changed: record.diff?.changedOver8,
  })
  return start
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
    const page = await browser.newPage({
      viewport,
      acceptDownloads: true,
      locale: 'zh-CN',
    })
    page.on('dialog', (d) => d.accept())
    page.on('pageerror', (e) => report.errors.push(e.message.slice(0, 170)))
    page.on('console', (e) => {
      if (e.type() === 'error') report.errors.push(e.text().slice(0, 170))
    })
    await page.route(/^https?:/, (r) => r.abort())
    for (const f of fixtures) {
      let original
      for (const v of variants) original = await run(page, f, v, original)
    }
    assert.deepEqual(report.errors, [])
    report.complete = true
  } finally {
    json('report', report)
    await browser.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 1500))
  process.exitCode = 1
})
