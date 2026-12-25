// Build from the same public flower pack and renderer as Pages. The ZIP is
// made from this explicit map, never from a directory or developer config.
import { resolve } from 'node:path'
import { seasonal, preset } from '../studio/src/collection.js'
import { cut } from '../studio/src/arrangements.js'
import { flowers } from '../studio/src/state.js'
import { additions } from '../studio/src/varieties.js'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { zipSync, unzipSync } from 'three/addons/libs/fflate.module.js'
import { createHash } from 'node:crypto'
await mkdir('dist', { recursive: true })
const text = (f) => readFile(f, 'utf8')
const files = Object.create(null)
const put = (name, data) => {
  assert(
    /^[a-z0-9-]+\.(?:js|html|css|jpg)$/.test(name) && !(name in files),
    name,
  )
  files[name] = Buffer.from(data)
}
const hash = (b) => createHash('sha256').update(b).digest('hex')
const pack = await text('docs/flowers.js')
const prefix = 'globalThis.FloraFoldPack='
assert(pack.startsWith(prefix) && pack.trimEnd().endsWith(';'))
assert(!/https?:\/\/|file:\/\/|\/home\/|\.blend\b|<\/script/i.test(pack))
const a = JSON.parse(pack.trimEnd().slice(prefix.length, -1))
const canonicalHash = hash(JSON.stringify(a))
const manifest = {}
const ids = Object.keys(a.scenes)
assert.deepEqual(ids, ['1', '4', '5'])
assert.equal(
  9 +
    ids.reduce((n, id) => n + a.scenes[id].stems.length, 0) +
    additions.length,
  flowers.length,
)
assert.equal(flowers.length, 75)
const preview = {
  thumbs: JSON.parse(await text('media/specimens.json')),
  covers: JSON.parse(await text('media/arrangements.json')),
}
assert.deepEqual(
  Object.keys(preview.thumbs),
  additions.map((t) => String(t.type)),
)
assert.deepEqual(Object.keys(preview.covers), ['2', '3', '6', '7'])
for (const src of [
  ...Object.values(preview.thumbs),
  ...Object.values(preview.covers),
])
  assert(/^data:image\/(jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(src))
// Empty projects warm up with a rose from scene 1. Seasonal compositions
// can reuse meshes from several studios, so derive their dependencies from
// the actual arrangements rather than treating the gallery ID as a shard ID.
const dependencies = { 0: [1], 1: [1], 4: [4], 5: [5] }
for (const { num } of seasonal) {
  const needed = preset(num)
    .stems.map((b) => cut(b.type)?.doc.num)
    .filter(Boolean)
  dependencies[num] = [...new Set([1, ...needed])]
}
assert.deepEqual(Object.keys(dependencies), [
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
])
for (const id of ids) {
  const scene = a.scenes[id]
  const parts = (manifest[id] = [])
  let code = ''
  function flush() {
    const name = 'bloom-' + id + '-' + parts.length + '.js'
    put(name, code)
    parts.push(name)
    code = ''
  }
  // Assign only complete channels. Shards belonging to a bouquet are
  // independent and may finish in any order, including after a retry.
  function channel(parent, key) {
    const target = parent[key]
    const address =
      parent === a.sheets
        ? 'sheets[' + id + ']'
        : parent === a.isolated
          ? 'isolated[' + id + ']'
          : 'scenes[' +
            id +
            '].chunks[' +
            scene.chunks.indexOf(parent) +
            '].bytes'
    const assignment =
      'globalThis.FloraFoldPack.' +
      address +
      '=' +
      JSON.stringify(target) +
      ';\n'
    if (code.length && code.length + assignment.length > 3800000) flush()
    code += assignment
    delete parent[key]
  }
  for (const chunk of scene.chunks) channel(chunk, 'bytes')
  channel(a.isolated, id)
  channel(a.sheets, id)
  if (code) flush()
}
put('catalog.js', prefix + JSON.stringify(a) + ';')
const license = await text('node_modules/three/LICENSE')
const compiled = async (entry) => {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2020',
    write: false,
    loader: { '.webp': 'empty' },
    metafile: true,
    legalComments: 'none',
    charset: 'utf8',
    define: {
      FLORAFOLD_TOY: 'true',
      'globalThis.FloraFoldGuest': 'undefined',
      TOY_MANIFEST: JSON.stringify({ parts: manifest, dependencies }),
    },
    plugins: [
      {
        name: 'toy-edition',
        setup(b) {
          b.onLoad({ filter: /\/docs\/flowers\.js$/ }, () => ({
            contents: 'export {}',
          }))
          b.onResolve(
            { filter: /^\.\/(gift-ui|recipe|edits|free-example)\.js$/ },
            (args) => ({
              path: resolve(args.resolveDir, args.path),
              sideEffects: false,
            }),
          )
        },
      },
    ],
  })
  // Validate what actually reaches the bundle, including worker code.
  for (const output of Object.values(result.metafile.outputs)) {
    for (const [name, info] of Object.entries(output.inputs)) {
      if (!info.bytesInOutput || name === '<define:TOY_MANIFEST>') continue
      if (name === 'docs/flowers.js') {
        assert(info.bytesInOutput < 100, 'The catalogue must stay separate')
        continue
      }
      if (
        !/^(?:(?:studio\/)?src\/[\w-]+\.js|toy\/[\w-]+\.js|node_modules\/three\/.+\.js)$/.test(
          name,
        ) ||
        /\/(gift-|postage|postcard|recipe|edits|free-example|envelope)/.test(
          name,
        )
      )
        throw Error('Review dependency: ' + name)
    }
  }
  return result.outputFiles[0].text
}
const app = await compiled('studio/src/app.js')
if (
  !app.includes('toyGarden') ||
  /FloraFoldGuest|花友来稿|制作花礼|花信邮票|添加寄语|作品名称|花名或编号|已生成可编辑|点击这里|CloudBase|\.flower\.json|localhost|\/home\/|\.blend[\x22\x27]|github\.io/i.test(
    app,
  )
)
  throw Error('Review host capabilities in Toy build')
put(
  'studio.js',
  'globalThis.FloraFoldPreview=' +
    JSON.stringify(preview) +
    ';\n' +
    app +
    '\n/*' +
    license +
    '*/',
)
put('light.js', await compiled('toy/light.js'))
put('welcome.jpg', await readFile('media/studio-hydrangea.jpg'))
let html = await text('studio/src/page.html')
const replace = (pattern, data) => {
  assert(html.match(pattern), 'Missing template block ' + pattern)
  html = html.replace(pattern, () => data)
}
const theme = html.match(/<script>([\s\S]*?)<\/script>/)[1]
replace(/<script>[\s\S]*?<\/script>/, '')
replace(
  /<style>\/\*style\*\/<\/style>/,
  '<link rel="stylesheet" href="./studio.css">',
)
replace(
  /<script>\/\*startup\*\/<\/script>/,
  `<dialog id="switchProject">
<h2>切换作品</h2><p id="switchInfo" role="status"></p>
<div class="row"><button id="retainProject">继续编辑</button><button class="primary" id="acceptProject"></button></div>
</dialog><script src="./entry.js"></script>`,
)
replace(
  /<div id="boot">[\s\S]*?<\/div>\s*<\/div>/,
  `<div id="boot">
<div class="welcome"><strong>FloraFold</strong><img src="./welcome.jpg" alt="绣球与铁线莲">
<div class="loader" aria-hidden="true"></div><p role="status" id="bootMessage">正在准备花材…</p>
<button class="outline" id="retry" hidden>重新载入</button></div></div>`,
)
replace(/<button id="title"[^>]*><\/button>/, '<div id="title"></div>')
replace(
  /<button data-act="open"[\s\S]*?<button data-act="save"[\s\S]*?<\/button>/,
  '',
)
replace(/<input hidden type="file"[^>]*>/, '')
replace(/<span>新建<\/span>/, '<span>选花束</span>')
replace(/title="新建"/, 'title="选择花束或从空瓶开始"')
replace(/<span>导出图片<\/span>/, '<span>拍照</span>')
replace(/title="导出图片"/, 'title="拍照并保存图片"')
assert(
  !/<a |<iframe|<form|type="file"|data-act="(title|save|open)"|https?:\/\//i.test(
    html,
  ),
)
put('index.html', html)
put('entry.js', theme + '\n' + (await compiled('toy/entry.js')))
const css = (
  await Promise.all(
    ['style', 'compass', 'shelf'].map((n) => text('studio/src/' + n + '.css')),
  )
).join('\n')
// Older embedded browsers cannot evaluate light-dark(). Retain readable
// controls there without changing any flower, sensor or background values.
const colors = [
  ...css.matchAll(/(--[\w-]+): light-dark\((#[\da-f]+), (#[\da-f]+)\)/gi),
]
const palette = (i) => colors.map((m) => m[1] + ':' + m[i]).join(';')
const fallback =
  '@supports not (color:light-dark(black,white)){:root{' +
  palette(2) +
  '}@media(prefers-color-scheme:dark){:root:not([data-theme=light]){' +
  palette(3) +
  '}}:root[data-theme=dark]{' +
  palette(3) +
  '}}'
put('studio.css', css + '\n' + fallback + '\n' + (await text('toy/host.css')))
const size = Object.values(files).reduce((n, b) => n + b.length, 0)
assert(files['index.html'].length < 1000000 && size < 50000000)
const zip = zipSync(files, { level: 6, mtime: new Date(2020, 0, 1) })
assert(zip.length < 50000000)
const check = unzipSync(zip)
assert.deepEqual(Object.keys(check).sort(), Object.keys(files).sort())
// Reassemble only our generated catalogue and data assignments. Loading
// shards in reverse order must reproduce the complete public dataset.
const data = {}
for (const name of [
  'catalog.js',
  ...Object.values(manifest).flat().reverse(),
]) {
  runInNewContext(Buffer.from(check[name]).toString('utf8'), data, {
    timeout: 5000,
  })
}
assert.equal(
  hash(JSON.stringify(data.FloraFoldPack)),
  canonicalHash,
  'Asset round trip',
)
await mkdir('dist/toy', { recursive: true })
for (const name of await readdir('dist/toy'))
  if (!files[name]) throw Error('Unexpected file in preview: ' + name)
for (const [name, data] of Object.entries(check)) {
  assert.equal(Buffer.compare(data, files[name]), 0)
  await writeFile('dist/toy/' + name, data)
}
const filename =
  'FloraFold-Toy-' + JSON.parse(await text('package.json')).version + '.zip'
await writeFile('dist/' + filename, zip)
const report = {
  filename,
  sha256: hash(zip),
  source: hash(pack),
  zipBytes: zip.length,
  bytes: size,
  initialBytes:
    size -
    ['1', '5']
      .flatMap((id) => manifest[id])
      .reduce((n, k) => n + files[k].length, 0),
  files: Object.fromEntries(
    Object.keys(files).map((k) => [k, files[k].length]),
  ),
  manifest,
  dependencies,
  forms: flowers.length,
  publicPresets: Object.keys(dependencies).length - 1,
}
await writeFile('dist/toy-build.json', JSON.stringify(report, null, 2) + '\n')
console.log(report)
