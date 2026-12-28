import fs from 'node:fs'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import points, { shots } from './light-cases.mjs'
import { gallery } from '../studio/src/gallery.js'

const out = 'dist/light-review'
const rows = []
for (const key of shots) {
  const card = gallery.find((g) => String(g.key) === key)
  const pair = ['before', 'after'].map((v) => {
    const src = 'dist/plates/' + v
    const doc = JSON.parse(fs.readFileSync(src + '/' + key + '.json'))
    const png = fs.readFileSync(src + '/' + key + '.png')
    const width = png.readUInt32BE(16),
      height = png.readUInt32BE(20)
    assert.equal(width, doc.scene ? 1200 : 1600)
    assert.equal(height, 1600)
    assert.equal(doc.stems.length, card?.stems ?? 1)
    const dest = join(out, 'plates', v)
    fs.mkdirSync(dest, { recursive: true })
    fs.writeFileSync(join(dest, key + '.png'), png)
    return { doc, width, height }
  })
  assert.deepStrictEqual(pair[0], pair[1], key)
  const { doc, width, height } = pair[0]
  const { lens, pitch, light, aperture, zoom } = doc.camera
  assert(points[key]?.length === 6)
  rows.push({
    key,
    title: doc.title,
    width,
    height,
    focus: points[key],
    count: doc.stems.length,
    kind: card?.kind ?? '单枝',
    camera: `${+lens.toFixed(1)} mm　ƒ/${aperture}　俯角 ${pitch.toFixed(1)}°　${light} K　${Math.round(zoom * 100)}%`,
  })
  fs.mkdirSync(join(out, 'recipes'), { recursive: true })
  fs.writeFileSync(
    join(out, 'recipes', key + '.flower.json'),
    JSON.stringify(doc),
  )
}
for (const [where, version] of [
  ['dist/before', 'before'],
  ['docs', 'after'],
]) {
  for (const path of [
    'studio.html',
    'flowers.js',
    'stems',
    'botany',
    'gallery',
    'index.html',
    'classic.html',
    'sent.html',
    'card.html',
    'design.md',
    'gifts',
  ]) {
    fs.cpSync(join(where, path), join(out, version, path), { recursive: true })
  }
}
const template = fs.readFileSync(
  new URL('./light-review.html', import.meta.url),
  'utf8',
)
fs.writeFileSync(
  join(out, 'index.html'),
  template.replace('EMBEDDED_PHOTOS', () =>
    JSON.stringify(rows).replaceAll('<', '\\u003c'),
  ),
)
console.log('Ready', out, rows.length, 'identical recipes')
