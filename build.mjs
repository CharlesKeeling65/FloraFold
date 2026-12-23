import { build } from 'esbuild'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
const read = (path) => readFile(path, 'utf8')
const {
  outputFiles: [js],
  metafile,
} = await build({
  entryPoints: ['src/app.js'],
  format: 'iife',
  bundle: true,
  minify: true,
  write: false,
  metafile: true,
  loader: { '.webp': 'dataurl' },
  legalComments: 'none',
  target: 'es2020',
})
// Pages serves every file in docs. Keep its contents and the bundle's
// dependencies limited to reviewed, redistributable inputs.
for (const name of Object.keys(metafile.inputs)) {
  if (
    !/^(?:src\/[\w-]+\.js|node_modules\/three\/.+\.js|media\/(spring|meadow|peach)\.webp)$/.test(
      name,
    )
  )
    throw Error('Unexpected public build input: ' + name)
}
const style = await read('src/style.css')
const page = (await read('src/page.html'))
  .replace('/*style*/', () => style)
  .replace('/*bundle*/', () => js.text.replaceAll('</script', '<\\/script'))
await mkdir('docs', { recursive: true })
for (const file of await readdir('docs', { withFileTypes: true })) {
  if (
    !file.isFile() ||
    !['.nojekyll', 'design.md', 'index.html'].includes(file.name)
  )
    throw Error('Review unexpected Pages file: ' + file.name)
}
if (Buffer.byteLength(page) > 1500000)
  throw Error('Review the size and embedded assets of the public page')
await writeFile(
  'docs/index.html',
  page + '\n<!--\n' + (await read('node_modules/three/LICENSE')) + '\n-->',
)
