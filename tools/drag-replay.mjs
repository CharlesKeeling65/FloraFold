// Local-only playback of gesture targets. Re-render with the actual studio
// camera and lighting. No screenshot is transformed to simulate motion.
import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const folder = 'dist/drag-preview/'
mkdirSync(folder, { recursive: true })
const { rows } = JSON.parse(
  readFileSync('dist/placement/drag-motion.json', 'utf8'),
)
const tracks = rows.map(({ scene, id, name, before, after, guard }) => ({
  scene,
  id,
  name,
  before: before.map((f) => f.pose),
  after: after.map((f) => f.pose),
  guard: guard.map((f) => f.pose),
  limited: guard.map((f) => f.limited),
}))
const bundle = await build({
  entryPoints: ['tools/drag-replay.js'],
  bundle: true,
  write: false,
  format: 'iife',
  minify: true,
  target: 'es2020',
  legalComments: 'none',
})
const code = bundle.outputFiles[0].text.replaceAll('</script', '<\\/script')
const html = readFileSync('tools/drag-replay.html', 'utf8')
  .replace('/*data*/[]', () => JSON.stringify(tracks))
  .replace('/*player*/', () => code)
writeFileSync(
  folder + 'replay.html',
  html + '\n<!--' + readFileSync('node_modules/three/LICENSE', 'utf8') + '-->',
)
