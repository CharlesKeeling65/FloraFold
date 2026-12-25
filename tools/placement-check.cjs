// Local offline smoke test. Use the Chrome and Playwright setup from studio-check.
// The 1440×940 coordinates are petal picks at the unmodified gallery camera.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const folder = 'dist/placement/'
const repeat = process.argv.includes('--repeat')
const base = pathToFileURL(path.resolve('dist/FloraFold.html')).href
const viewport = { width: 1440, height: 940 }
const fixtures = [
  { scene: 1, count: 22, id: 4, from: [716, 499], to: [674, 453] },
  { scene: 4, count: 7, id: 1, from: [615, 456], to: [675, 485] },
  { scene: 5, count: 15, id: 1, from: [722, 451], to: [698, 463] },
  { scene: 'blank', count: 3, id: 1, from: [704, 372], to: [639, 372] },
]
const modes = ['warn', 'auto']
const report = { viewport, runs: [], errors: [] }
function saveReport() {
  fs.writeFileSync(
    folder + (repeat ? 'motion.json' : 'report.json'),
    JSON.stringify(report, null, 2),
  )
}
const action = (p, name) =>
  p.locator('[data-act="' + name + '"]:visible').first()
const click = (p, name) => action(p, name).click()
async function ready(p) {
  await p.waitForFunction(
    () =>
      !document.querySelector('#boot') &&
      document.querySelector('#lighting')?.dataset.state === 'ready',
  )
  await p.waitForTimeout(120) // async pick-map prefetch
}
async function setup(browser, options, scene) {
  const p = await browser.newPage({
    viewport,
    acceptDownloads: true,
    locale: 'zh-CN',
    ...options,
  })
  p.on('pageerror', (e) => report.errors.push(e.message.slice(0, 160)))
  p.on('console', (e) => {
    if (e.type() === 'error') report.errors.push(e.text().slice(0, 160))
  })
  p.on('dialog', (d) => d.accept())
  await p.route(/^https?:/, (r) => r.abort())
  await p.goto(base + '#' + scene)
  await ready(p)
  return p
}
async function download(p, actionName) {
  const pending = p.waitForEvent('download')
  await click(p, actionName)
  return fs.readFileSync(await (await pending).path())
}
// Read actual .flower.json files rather than reaching into the app or inferring
// JSON from controls rounded to 0.1°. The preference must not leak into the file.
async function state(p, name) {
  const data = await download(p, 'save')
  if (name) fs.writeFileSync(folder + name + '.flower.json', data)
  const project = JSON.parse(data)
  assert.equal(
    project.stems.length,
    Number(await p.locator('#tabs b').textContent()),
  )
  return project
}
async function selected(p, mode) {
  assert.equal(
    await action(p, 'spacing:' + mode).getAttribute('aria-pressed'),
    'true',
  )
}
async function spacing(p, mode) {
  await click(p, 'spacing:' + mode)
  await selected(p, mode)
}
async function shot(p, name) {
  await ready(p)
  const note = await p.evaluate(() => {
    const warning = document.querySelector('#warn')
    return warning && !warning.hidden ? warning.textContent : ''
  })
  await p.screenshot({ path: folder + name + '.png' })
  await click(p, 'export')
  await p.waitForFunction(
    () => document.querySelector('#modal img')?.naturalHeight === 1600,
  )
  const png = await download(p, 'png')
  const project = await state(p, name)
  assert.equal(png.readUInt32BE(16), project.scene ? 1200 : 1600)
  assert.equal(png.readUInt32BE(20), 1600)
  fs.writeFileSync(folder + name + '-photo.png', png)
  return { note, project }
}
async function undo(p, expected) {
  await click(p, 'undo')
  await ready(p)
  assert.deepEqual(
    await state(p),
    expected,
    'One undo must restore the entire project',
  )
}
function untouched(base, next, id) {
  const i = base.stems.findIndex((b) => b.id === id)
  const stems = [...next.stems]
  if (i < 0) {
    assert.equal(stems.length, base.stems.length + 1)
    stems.pop()
  } else {
    assert.notDeepEqual(
      stems[i],
      base.stems[i],
      'Expected a drag on branch ' + id,
    )
    stems[i] = base.stems[i]
  }
  assert.deepEqual({ ...next, stems }, base, 'Another stem or camera changed')
}

// Time completed JS draw submissions, not monitor scan-out. The editor updates
// range outputs after view.draw. The lighting controller publishes pending on
// entry to motion and again on the first full-quality pass after the glide.
function observeDrag() {
  const lamp = document.querySelector('#lighting')
  const out = { frames: [], updates: [] }
  window.motionLog = out
  const ac = new AbortController()
  const on = (name, fn) =>
    document.querySelector('canvas').addEventListener(name, fn, {
      capture: true,
      signal: ac.signal,
    })
  on('pointerdown', (e) => {
    out.down = e.timeStamp
  })
  on('pointermove', (e) => {
    if (e.buttons) out.move ??= e.timeStamp
  })
  on('pointerup', (e) => {
    out.up = e.timeStamp
  })
  const draws = new MutationObserver((records) => {
    if (
      out.move &&
      !out.up &&
      records.some((r) => r.target.tagName === 'OUTPUT')
    )
      out.frames.push(performance.now())
  })
  draws.observe(document.querySelector('#inspector'), {
    childList: true,
    subtree: true,
  })
  const lights = new MutationObserver(() => {
    if (!out.move) return
    const now = performance.now()
    out.updates.push([lamp.dataset.state, now])
    if (out.up && lamp.dataset.state === 'ready') {
      draws.disconnect()
      lights.disconnect()
      ac.abort()
      out.ready = now
    }
  })
  lights.observe(lamp, { attributes: true, attributeFilter: ['data-state'] })
}
const round = (n) => Math.round(n * 10) / 10
async function drag(p, { from, to, id }) {
  const [x, y] = from
  await p.mouse.move(x, y)
  await p.evaluate(observeDrag)
  await p.mouse.down()
  await p.mouse.move(x + Math.sign(to[0] - x) * 7, y - 2)
  await p.mouse.move(...to, { steps: 52 })
  await p.mouse.up()
  await p.waitForFunction(() => window.motionLog.ready)
  const { frames, updates, down, move, up, ready } = await p.evaluate(
    () => window.motionLog,
  )
  assert.ok(frames.length >= 8, 'Missing rendered movement samples')
  assert.equal(await p.locator('#inspector .count').textContent(), '#' + id)
  const gaps = frames.slice(1).map((t, i) => round(t - frames[i]))
  const sorted = [...gaps].sort((a, b) => a - b)
  const afterUp = updates.find(([state, t]) => state === 'pending' && t >= up)
  return {
    from,
    to,
    id,
    frames: frames.length,
    downToFirstMs: round(frames[0] - down),
    moveToFirstMs: round(frames[0] - move),
    p50Ms: sorted[Math.ceil(0.5 * gaps.length) - 1],
    p95Ms: sorted[Math.ceil(0.95 * gaps.length) - 1],
    fullPassMs: afterUp ? round(afterUp[1] - up) : null,
    lightingReadyMs: round(ready - up),
    gaps,
  }
}
async function desktop(p, fixture, mode) {
  const { scene, count, id, from, to } = fixture
  const tag = scene + '-' + mode
  console.log(tag, 'start')
  if (scene === 'blank') {
    await click(p, 'new')
    await click(p, 'blank')
  } else await click(p, 'sample:' + scene)
  await ready(p)
  await spacing(p, 'warn')
  // Fix a common baseline, including the hand-built vase. A separate run below
  // exercises automatic placement on every insert, starting at zero stems.
  if (scene === 'blank') {
    for (const t of [12, 21, 5]) await click(p, 'add:' + t)
    await ready(p)
  }
  const before = await state(p, tag + '-before')
  assert.equal(before.stems.length, count)
  await spacing(p, mode)
  assert.deepEqual(await state(p), before)
  const metrics = await drag(p, fixture)
  const moved = await shot(p, tag + '-drag')
  untouched(before, moved.project, id)
  await undo(p, before)
  await p.mouse.move(...from)
  await p.mouse.down()
  await p.mouse.move(...to, { steps: 6 })
  await p.keyboard.press('Escape')
  await p.mouse.up()
  await ready(p)
  assert.deepEqual(
    await state(p),
    before,
    'Esc must restore the grabbed branch',
  )
  await click(p, 'copy')
  const copy = await shot(p, tag + '-copy')
  untouched(before, copy.project)
  const source = before.stems.find((b) => b.id === id)
  const duplicate = copy.project.stems.at(-1)
  assert.equal(duplicate.type, source.type)
  if (mode === 'warn')
    assert.deepEqual(duplicate, {
      ...source,
      id: count + 1,
      tilt: source.tilt || 14,
      az: source.az + 26,
    })
  await undo(p, before)
  await click(p, 'forms:17')
  await click(p, 'chooseAdd:8')
  const added = await shot(p, tag + '-add')
  untouched(before, added.project)
  await undo(p, before)
  const notes = { drag: moved.note, copy: copy.note, add: added.note }
  let drop
  if (scene === 'blank') {
    const canvas = p.locator('canvas').first(),
      rect = await canvas.boundingBox()
    const target = [735, 374]
    await action(p, 'forms:12').dragTo(canvas, {
      targetPosition: { x: target[0] - rect.x, y: target[1] - rect.y },
    })
    const dropped = await shot(p, tag + '-drop')
    untouched(before, dropped.project)
    assert.equal(dropped.project.stems.at(-1).type, 12)
    drop = { target, note: dropped.note, branch: dropped.project.stems.at(-1) }
    await undo(p, before)
  }
  report.runs.push({ scene, mode, count, metrics, notes, drop })
  console.log(tag, { ...metrics, gaps: undefined }, notes)
  saveReport()
}
async function blank(p, mode) {
  await click(p, 'new')
  await click(p, 'blank')
  await spacing(p, mode)
  await click(p, 'starter')
  await ready(p)
  const trio = await state(p, 'starter-' + mode + '-before')
  assert.equal(trio.stems.length, 3)
  await click(p, 'copy')
  const copy = await shot(p, 'starter-' + mode + '-copy')
  untouched(trio, copy.project)
  const rose = copy.project.stems.at(-1)
  if (mode === 'warn') {
    assert.equal(rose.az, 14)
    assert.ok(copy.note, '26° duplicate should warn')
  } else assert.notDeepEqual(rose, { ...trio.stems[0], id: 4, az: 14 })
  await undo(p, trio)
  await click(p, 'redo')
  await ready(p)
  assert.deepEqual(
    await state(p),
    copy.project,
    'Redo must restore the same corrected pose',
  )
  await undo(p, trio)
  const canvas = p.locator('canvas').first()
  const rect = await canvas.boundingBox()
  const target = [690, 394] // near the visible rose, with room in depth
  await action(p, 'forms:12').dragTo(canvas, {
    targetPosition: { x: target[0] - rect.x, y: target[1] - rect.y },
  })
  const drop = await shot(p, 'starter-' + mode + '-drop')
  untouched(trio, drop.project)
  assert.equal(drop.project.stems.at(-1).type, 12)
  await undo(p, trio)
  await click(p, 'undo')
  await ready(p)
  let last = await state(p)
  assert.equal(last.stems.length, 0)
  for (const type of [12, 21, 5, 12, 33, 38, 7, 12]) {
    if (type === 7) {
      await click(p, 'forms:12')
      await click(p, 'chooseAdd:7')
    } else await click(p, 'add:' + type)
    await ready(p)
    const next = await state(p, 'free-' + mode + '-' + (last.stems.length + 1))
    untouched(last, next)
    assert.equal(next.stems.at(-1).type, type)
    last = next
  }
  await shot(p, 'free-' + mode + '-8')
  await click(p, 'delete')
  await undo(p, last)
  // Browser preference survives a full load, a hand-built file opened in
  // the opposite mode retains exactly the saved poses.
  await p.reload()
  await ready(p)
  await selected(p, mode)
  await spacing(p, mode === 'warn' ? 'auto' : 'warn')
  await p
    .locator('#file')
    .setInputFiles(folder + 'free-' + mode + '-8.flower.json')
  await p.waitForFunction(
    () => document.querySelector('#tabs b')?.textContent === '8',
  )
  await ready(p)
  assert.deepEqual(await state(p), last, 'Reopening must not reposition stems')
  report.runs.push({
    scene: 'starter',
    mode,
    copy: rose,
    warning: copy.note,
    drop: { target, note: drop.note, branch: drop.project.stems.at(-1) },
    restored: true,
    freeCount: last.stems.length,
  })
  console.log('starter', mode, rose, copy.note)
  saveReport()
}
async function mobile(browser) {
  const p = await setup(
    browser,
    {
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      colorScheme: 'dark',
    },
    'blank',
  )
  await click(p, 'mobile:adjust')
  await spacing(p, 'auto')
  await click(p, 'mobile:lib')
  await click(p, 'starter')
  await ready(p)
  const trio = await state(p)
  const cdp = await p.context().newCDPSession(p)
  const touch = (type, ...touchPoints) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const rect = await p.locator('canvas').first().boundingBox()
  const a = {
    x: rect.x + rect.width / 2 - 4,
    y: rect.y + rect.height / 2 - 56,
    id: 1,
  }
  const b = { ...a, x: a.x + 42, y: a.y - 18 }
  await touch('touchStart', a)
  await touch('touchMove', b)
  await p.waitForFunction(
    () => document.querySelector('#lighting').dataset.state === 'pending',
  )
  await touch('touchStart', b, { ...b, x: b.x - 110, id: 2 })
  await touch('touchEnd')
  await ready(p)
  assert.deepEqual(
    await state(p),
    trio,
    'Two fingers must cancel the stem edit',
  )
  await click(p, 'mobile:adjust')
  await p.waitForSelector('#notice.show', { state: 'hidden' })
  await p.screenshot({ path: folder + 'mobile-adjust.png' })
  await click(p, 'copy')
  await ready(p)
  await p.screenshot({ path: folder + 'mobile-auto.png' })
  const copied = await state(p)
  untouched(trio, copied)
  await undo(p, trio)
  report.mobile = {
    emulated: true,
    from: a,
    to: b,
    twoFingerCancel: true,
    copied: copied.stems.at(-1),
  }
  await p.close()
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
    executablePath: process.env.CHROME_BIN,
    headless: true,
    chromiumSandbox: true,
    args,
  })
  report.chrome = browser.version()
  try {
    const p = await setup(browser, {}, 1)
    report.renderer = await p.locator('#renderer').textContent()
    console.log(report.chrome, report.renderer)
    await selected(p, 'warn')
    if (repeat) {
      // Same scene and restored starting file. Alternate the order of A/B
      // passes to limit bias from first-use work or changes in GPU clocks.
      for (const fixture of fixtures) {
        const { scene } = fixture
        if (scene === 'blank') {
          await click(p, 'new')
          await click(p, 'blank')
          await spacing(p, 'warn')
          for (const t of [12, 21, 5]) await click(p, 'add:' + t)
        } else await click(p, 'sample:' + scene)
        await ready(p)
        const original = await state(p)
        for (let round = 1; round <= 3; round++) {
          for (const mode of round % 2 ? modes : [...modes].reverse()) {
            await spacing(p, mode)
            const metrics = await drag(p, fixture)
            report.runs.push({ scene, mode, round, metrics })
            console.log(
              scene,
              mode,
              round,
              metrics.p50Ms,
              metrics.p95Ms,
              metrics.lightingReadyMs,
            )
            await undo(p, original)
          }
        }
      }
      assert.deepEqual(report.errors, [])
      report.complete = true
      return
    }
    for (const fixture of fixtures) {
      for (const mode of modes) await desktop(p, fixture, mode)
    }
    for (const mode of modes) await blank(p, mode)
    await p.close()
    await mobile(browser)
    assert.deepEqual(report.errors, [])
    report.complete = true
    console.log('Desktop, touch, export and undo checks passed')
  } finally {
    saveReport()
    await browser.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 1000))
  process.exitCode = 1
})
