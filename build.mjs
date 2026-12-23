import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const read = (path) => readFile(path, 'utf8')
const {
  outputFiles: [js],
} = await build({
  entryPoints: ['src/app.js'],
  format: 'iife',
  bundle: true,
  minify: true,
  write: false,
  legalComments: 'none',
  target: 'es2020',
})
const style = await read('src/style.css')
const page = (await read('src/page.html'))
  .replace('/*style*/', () => style)
  .replace('/*bundle*/', () => js.text.replaceAll('</script', '<\\/script'))
await mkdir('docs', { recursive: true })
await writeFile(
  'docs/index.html',
  page + '\n<!--\n' + (await read('node_modules/three/LICENSE')) + '\n-->',
)
