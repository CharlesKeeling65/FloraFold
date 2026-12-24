// Build a private, file://-compatible comparison and a separate live 3D replay.
// Run after npm run build and node tools/hydrangea-review.cjs.
import { build } from 'esbuild'
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  copyFileSync,
} from 'node:fs'
import assert from 'node:assert/strict'
const out = 'dist/hydrangea-gallery/'
const source = 'dist/hydrangea/'
const read = (path) => readFileSync(path, 'utf8')
const data = (name) => JSON.parse(read(source + name + '.json'))
const encode = (value) => JSON.stringify(value).replaceAll('<', '\\u003c')
mkdirSync(out, { recursive: true })
const rows = [],
  samples = {}
for (const scene of [4, 'blank']) {
  const prefix = scene + '-'
  if (!existsSync(source + prefix + 'new.json')) continue
  const { name, id, diff, metrics, rebound } = data(prefix + 'new')
  const row = {
    scene,
    name,
    id,
    centre: diff.centrePct,
    mm: metrics.settledMm,
    released: rebound.settledMm,
  }
  const poses = {}
  for (const key of ['start', 'new', 'new-rigid', 'away', 'guard', 'old']) {
    const tag = prefix + key,
      filename = tag + '.flower.json'
    if (['guard', 'old'].includes(key) && !existsSync(source + tag + '.json'))
      continue
    const project = data(tag + '.flower')
    samples[tag] = project
    poses[key] = project.stems.find((b) => b.id === id)
    copyFileSync(source + filename, out + filename)
    if (key !== 'start')
      copyFileSync(source + tag + '-photo.png', out + tag + '-photo.png')
  }
  assert.deepEqual(samples[prefix + 'new'], samples[prefix + 'new-rigid'])
  if (poses.guard) row.guardMm = data(prefix + 'guard').metrics.settledMm
  rows.push({ ...row, poses, project: samples[prefix + 'start'] })
}
assert.ok(rows.length, 'No completed hydrangea review in dist/hydrangea')
const template = (name) =>
  read('tools/hydrangea-' + name + '.html')
    .replace(/\/\*data\*\/\s*\[\]/, () => encode(rows))
    .replace('/*shared*/', () => read('tools/hydrangea.css'))
const player = await build({
  entryPoints: ['tools/hydrangea-replay.js'],
  bundle: true,
  write: false,
  format: 'iife',
  minify: true,
  target: 'es2020',
  legalComments: 'none',
})
const code = player.outputFiles[0].text.replaceAll('</script', '<\\/script')
writeFileSync(
  out + 'replay.html',
  template('replay').replace('/*player*/', () => code) +
    '\n<!--' +
    read('node_modules/three/LICENSE') +
    '-->',
)
writeFileSync(out + 'index.html', template('gallery'))
// Use the existing file input and document validation, never a supplied URL.
const load = `<script>
(() => {
  const key = new URLSearchParams(location.search).get('sample')
  const demos = ${encode(samples)}
  if (!Object.hasOwn(demos,key)) return
  const open = () => {
    const input = document.getElementById('file')
    const transfer = new DataTransfer()
    transfer.items.add(new File([JSON.stringify(demos[key])],key+'.flower.json',{type:'application/json'}))
    input.files = transfer.files
    input.dispatchEvent(new Event('change',{bubbles:true}))
  }
  const boot = document.getElementById('boot')
  if (!boot) return open()
  const observer = new MutationObserver(() => {
    if (boot.isConnected) return
    observer.disconnect()
    open()
  })
  observer.observe(boot.parentNode,{childList:true})
})()
</script>`
const editor = read('dist/FloraFold.html')
const end = editor.lastIndexOf('</body>')
assert.ok(end > 0)
writeFileSync(
  out + 'FloraFold.html',
  editor.slice(0, end) + load + editor.slice(end),
)
console.log(
  'Hydrangea comparison',
  rows.map((r) => r.scene),
  out,
)
