// Offline review folder. Images and actual saved documents remain local.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs'
const out = 'dist/drag-preview/'
mkdirSync(out, { recursive: true })
const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const geometry = read('dist/drag/geometry.json')
const runs = read('dist/drag/new.json').runs
const rows = runs.map((r) => {
  const g = geometry.find((s) => s.scene === r.scene)
  const tag = r.scene + '-'
  for (const key of ['old', 'new', 'guard']) {
    for (const suffix of ['-photo.png', '.png', '.flower.json']) {
      const name = tag + key + suffix
      copyFileSync('dist/drag/' + name, out + name)
    }
  }
  copyFileSync(
    'dist/drag/' + tag + 'old-before.flower.json',
    out + tag + 'start.flower.json',
  )
  return {
    name: r.name,
    id: r.id,
    scene: r.scene,
    from: r.from,
    to: r.to,
    old: g.old,
    new: g.new,
    guard: g.guard,
  }
})
for (const [from, to] of [
  ['drag-v1.html', 'previous.html'],
  ['FloraFold.html', 'FloraFold.html'],
  ['soft-demo.html', 'soft-demo.html'],
])
  copyFileSync('dist/' + from, out + to)
writeFileSync(
  out + 'index.html',
  readFileSync('tools/drag-gallery.html', 'utf8').replace('/*rows*/[]', () =>
    JSON.stringify(rows),
  ),
)
