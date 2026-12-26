// Optional asset preparation for the three authored arrangements. Normal
// builds use the reviewed pack in docs; no source scenes are needed.
import { writePack } from './flower-parts.mjs'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { deflateSync, inflateSync } from 'node:zlib'
import assert from 'node:assert/strict'

const [, , models, clean] = process.argv
if (!models || !clean)
  throw Error(
    'Expected: node tools/pack-studio.mjs <web exports> <clean light directory>',
  )
const data = {}
for (const name of [
  'scenes',
  'isolated',
  'sheets',
  'tulip',
  'rose',
  'orchid',
  'branch-thumbs',
]) {
  data[name] = JSON.parse(readFileSync(join(models, name + '.json')))
}
const decode = (str) => inflateSync(Buffer.from(str, 'base64'))
const encode = (bytes) => deflateSync(Buffer.concat(bytes)).toString('base64')
data.covers = {}
for (const [id, name] of [
  [1, 'delphinium'],
  [4, 'hydrangea'],
  [5, 'ranunculus'],
]) {
  const scene = data.scenes[id]
  // Omit the gift tags, paperclips and printed logo from geometry, texture
  // and lighting. Keep the silver centres in bouquet 4. Re-index the folded
  // paper and ribbon components when slices are removed.
  const omit = JSON.parse(readFileSync(join(clean, id + '.json')))
  assert.equal(omit.length, id === 5 ? 4 : 5)
  const irradiance = readFileSync(join(clean, id + '.u8'))
  assert.equal(irradiance.length, scene.vertices * 7)
  delete scene.ink
  data.covers[id] = readFileSync('media/studio-' + name + '.jpg').toString(
    'base64',
  )
  const original = decode(data.isolated[id][0])
  const kept = [],
    mapping = new Map()
  let v = 0
  for (const [slot, chunk] of scene.chunks.entries()) {
    const src = decode(chunk.bytes),
      dst = [],
      slices = []
    let off = 0
    for (const [index, slice] of chunk.slices.entries()) {
      const [kind, n, faces] = slice
      const end = off + 23 * n + faces * 6
      if (!slot && omit.includes(index)) {
        assert.equal(kind, 5)
        scene.vertices -= n
        scene.faces -= faces
      } else {
        if (!slot) {
          mapping.set(index, slices.length)
          kept.push(original.subarray(6 * v, 6 * (v + n)))
        }
        // Each channel uses independent first-order differences per slice.
        let write = off + 16 * n
        for (let c = 0; c < 7; c++) {
          let prev = 0
          for (let k = 0; k < n; k++) {
            const value = irradiance[(v + k) * 7 + c]
            src[write++] = value - prev
            prev = value
          }
        }
        slices.push(slice)
        dst.push(src.subarray(off, end))
      }
      v += n
      off = end
    }
    assert.equal(off, src.length)
    if (!slot) assert.equal(6 * v, original.length)
    chunk.bytes = encode(dst)
    chunk.slices = slices
  }
  assert.equal(v * 7, irradiance.length)
  data.isolated[id][0] = encode(kept)
  for (const sheet of Object.values(data.sheets[id])) {
    sheet.indices = sheet.indices.map((i) => {
      assert(mapping.has(i))
      return mapping.get(i)
    })
  }
}
const payload = JSON.stringify(data)
if (/file:\/\/|https?:\/\/|\/home\/|\.blend\b|[A-Z]:\\\\/i.test(payload))
  throw Error('Review embedded references')
const preview = join(models, 'basic-thumbs.json')
// Existing exports predate the nine baked shelf portraits.
const basic = existsSync(preview)
  ? JSON.parse(readFileSync(preview, 'utf8'))
  : Object.values(
      JSON.parse(
        readFileSync('docs/flowers.js', 'utf8')
          .trim()
          .slice('globalThis.FloraFoldPack='.length, -1),
      )['branch-thumbs'],
    ).slice(0, 9)
assert.equal(basic.length, 9)
assert.ok(
  basic.every((s) => /^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(s)),
)
writePack(data, basic)
