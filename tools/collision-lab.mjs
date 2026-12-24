// Generate a standalone research page from a public Web rose only.
// No project data, accounts or other studio assets enter this bundle.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import { build } from 'esbuild'
import { deflateSync } from 'node:zlib'
import { initial } from '../studio/src/state.js'
import { cut } from '../studio/src/arrangements.js'
import { starter } from '../studio/src/shelf.js'
import { sprig } from '../studio/src/garden.js'
import { prepare } from '../studio/src/lighting.js'
import { compare, measure, traceCrossings } from './collision-study.mjs'

const out = process.argv[2] || 'dist/flower-collision.html'
if (!out.endsWith('.html')) throw Error('Expected an HTML output path')
const p = initial(true)
const b = starter(p)[0],
  src = cut(b.type)
if (src.doc.num !== 1 || src.key !== 'Y1' || b.az !== -12)
  throw Error('Review starter before rebuilding')
const mesh = sprig(b)
prepare(mesh, null, src.slot, b)
const packed = (bytes) =>
  Buffer.from(
    deflateSync(
      new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    ),
  ).toString('base64')
const geo = mesh.geometry,
  attr = geo.attributes
const rose = {
  index: packed(Uint16Array.from(geo.index.array)),
  position: packed(attr.position.array),
  color: packed(
    Uint8Array.from(attr.color.array, (x) =>
      Math.round(255 * Math.sqrt(x / 1.06)),
    ),
  ),
  normal: packed(attr.normal.array),
  light: packed(attr.frontLight.array),
  back: packed(attr.rearLight.array),
  surface: packed(attr.surfaceKind.array),
}
const basis = measure(p, b, mesh, true)
const frame = (branch) => ({
  head: branch.heads[0].toArray(),
  matrix: branch.mesh.matrixWorld.toArray(),
})
const fixed = frame(basis)
const poses = {}
const traces = []
let offset = 0
for (let angle = 18; angle <= 90; angle++) {
  const moving = measure(p, { ...b, id: 4, az: b.az + angle }, mesh, true)
  const { hit, warned } = compare(basis, moving)
  const segments = traceCrossings(basis, moving)
  if (hit !== !!segments.length) throw Error('Trace mismatch at ' + angle)
  // Coordinates in centimetres, 0.01 mm resolution for the overlay.
  const data = new Int16Array(segments.length * 6)
  let j = 0
  for (const seg of segments)
    for (const point of seg)
      for (const value of point.toArray()) {
        if (Math.abs(value) > 32)
          throw Error('Overlay coordinate out of bounds')
        data[j++] = Math.round(value * 1000)
      }
  poses[angle] = { ...frame(moving), warned, n: segments.length, offset }
  traces.push(Buffer.from(data.buffer))
  offset += data.length
}
const data = { fixed, poses, rose, lines: packed(Buffer.concat(traces)) }
const bundle = await build({
  entryPoints: ['tools/collision-lab.js'],
  write: false,
  minify: true,
  format: 'iife',
  bundle: true,
  target: 'es2020',
  legalComments: 'none',
})
const read = (f) => readFile(f, 'utf8')
const script = bundle.outputFiles[0].text.replaceAll('</script', '<\\/script')
const html = (await read('tools/collision-lab.html'))
  .replace('/*data*/', () => JSON.stringify(data))
  .replace('/*script*/', () => script)
await mkdir(dirname(out), { recursive: true })
await writeFile(
  out,
  html + '\n<!--\n' + (await read('node_modules/three/LICENSE')) + '\n-->\n',
)
console.log(
  'Ready',
  Buffer.byteLength(html),
  'bytes',
  Object.keys(poses).length,
  'poses',
)
