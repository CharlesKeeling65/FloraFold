// Split a reviewed pack on complete authored branches. No re-quantization.
// Scripts work over both HTTP and file://, including portable local previews.
import { mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export const nameFor = (scene, slot) => scene + '-' + slot + '.js'
export function partCode(scene, slot, bytes, light, sheets) {
  const root = 'globalThis.FloraFoldPack.'
  return (
    root +
    'scenes[' +
    scene +
    '].chunks[' +
    slot +
    '].bytes=' +
    JSON.stringify(bytes) +
    ';\n' +
    root +
    'isolated[' +
    scene +
    '][' +
    slot +
    ']=' +
    JSON.stringify(light) +
    ';\n' +
    (sheets
      ? root + 'sheets[' + scene + ']=' + JSON.stringify(sheets) + ';\n'
      : '')
  )
}
export function splitPack(data, basic) {
  const pack = structuredClone(data)
  const parts = {}
  Object.assign(pack['branch-thumbs'], basic)
  // Keep the grip, head and spine data in the catalogue. Only acquire the
  // independent specimen's vertex channels when an editor actually needs it.
  for (const [index, key] of ['tulip', 'rose', 'orchid'].entries()) {
    const item = pack[key]
    if (!item.parts?.length) throw Error('Missing specimen ' + key)
    parts[nameFor(0, index + 6)] =
      'globalThis.FloraFoldPack.' +
      key +
      '.parts=' +
      JSON.stringify(item.parts) +
      ';\n'
    delete item.parts
  }
  // The blank editor uses this paper and branch for shader warmup.
  for (const [scene, doc] of Object.entries(pack.scenes)) {
    for (const [i, chunk] of doc.chunks.entries()) {
      if (scene === '1' && [0, 4].includes(i)) continue
      const name = nameFor(scene, i)
      const code = partCode(
        scene,
        i,
        chunk.bytes,
        pack.isolated[scene][i],
        i === 0 && pack.sheets[scene],
      )
      parts[name] = code
      delete chunk.bytes
      pack.isolated[scene][i] = null
      if (!i) delete pack.sheets[scene]
    }
  }
  pack.parts = Object.fromEntries(
    Object.entries(parts).map(([name, code]) => [
      name,
      createHash('sha256').update(code).digest('hex').slice(0, 16),
    ]),
  )
  return {
    parts,
    catalog: 'globalThis.FloraFoldPack=' + JSON.stringify(pack) + ';\n',
  }
}
export function writePack(data, basic) {
  const { parts, catalog } = splitPack(data, basic)
  mkdirSync('docs/stems', { recursive: true })
  for (const [name, code] of Object.entries(parts))
    writeFileSync('docs/stems/' + name, code)
  writeFileSync('docs/flowers.js', catalog)
  writeFileSync(
    'studio/src/all-parts.js',
    Object.keys(parts)
      .map((name) => "import '../../docs/stems/" + name + "'\n")
      .join(''),
  )
}
