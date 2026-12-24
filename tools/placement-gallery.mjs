// Build a separate, offline review folder. Copy only the controlled fixtures
// from placement-check, never the worktree, a user gallery, or CloudBase data.
import { readFile, copyFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const src = 'dist/placement/',
  out = 'dist/spacing/'
const data = async (name) =>
  JSON.parse(await readFile(src + name + '.json', 'utf8'))
const report = await data('report')
assert.equal(report.complete, true)
const rows = await data('contact-review')
const { report: study } = await data('mesh')
const scenes = ['starter', 'free', '1', '4', '5', 'blank']
const steps = ['copy', 'drag', 'add', 'drop', '8']
await mkdir(out + 'shots', { recursive: true })
await copyFile('dist/FloraFold.html', out + 'FloraFold.html')
for (const { scene, step } of rows) {
  assert.ok(scenes.includes(String(scene)) && steps.includes(step))
  for (const mode of ['warn', 'auto']) {
    const base = [scene, mode, step].join('-')
    for (const suffix of ['-photo.png', '.flower.json']) {
      await copyFile(src + base + suffix, out + 'shots/' + base + suffix)
    }
  }
}
const motion = await data('motion')
assert.equal(motion.complete, true)
const device =
  motion.renderer +
  '，' +
  motion.viewport.width +
  ' × ' +
  motion.viewport.height
const quantile = (arr, k = 0.5) =>
  arr.toSorted((a, b) => a - b)[Math.ceil(arr.length * k) - 1]
const browser = []
for (const scene of [1, 4, 5, 'blank']) {
  for (const mode of ['warn', 'auto']) {
    const runs = motion.runs
      .filter((r) => r.scene === scene && r.mode === mode)
      .map((r) => r.metrics)
    assert.equal(runs.length, 3)
    const gaps = runs.flatMap((r) => r.gaps)
    const median = (key) =>
      quantile(runs.map((r) => r[key]).filter(Number.isFinite)) ?? '—'
    browser.push([
      scene,
      mode,
      median('moveToFirstMs'),
      quantile(gaps),
      quantile(gaps, 0.95),
      median('fullPassMs'),
      median('lightingReadyMs'),
    ])
  }
}
const html = await readFile('tools/placement-gallery.html', 'utf8')
await writeFile(
  out + 'index.html',
  html.replace("JSON.parse('REPORT_DATA')", () =>
    JSON.stringify({ rows, study, browser, device }).replaceAll('<', '\\u003c'),
  ),
)
