import {
  checkNursery,
  writePacks,
  webCollection,
} from './tools/plant-packs.mjs'
import { installFiles, installHead, buildInstall } from './mobile/web/build.mjs'
import { newPlants } from './studio/src/plant-list.js'
import { gallery } from './studio/src/gallery.js'
import { roomImages } from './studio/src/room.js'
import { additions } from './studio/src/varieties.js'
import { splitPack } from './tools/flower-parts.mjs'
import assets from './studio/src/assets.js'
import { stageStyle, stageMarkup } from './studio/src/gift-view.js'
import { build } from 'esbuild'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const read = (file) => readFile(file, 'utf8')
const license =
  '\n<!--\n' + (await read('node_modules/three/LICENSE')) + '\n-->'
const qrLicense =
  license +
  '\n<!--\n' +
  (await read('studio/vendor/qr/NOTICE')) +
  (await read('studio/vendor/qr/LICENSE')) +
  '\n-->'
const studioLicense =
  qrLicense +
  '\n<!--\nfflate 0.8.2\n' +
  (await read('studio/vendor/fflate/LICENSE')) +
  '\n-->'
const galleryFiles = new Set(gallery.map(({ slot }) => slot + '.jpg'))
for (const name of roomImages) galleryFiles.add(name)
const allowed = new Set([
  ...installFiles,
  '.nojekyll',
  'design.md',
  'index.html',
  'studio.html',
  'classic.html',
  'sent.html',
  'card.html',
  'flowers.js',
  'transfer.js',
])
const demos = new Set([
  'index.html',
  ...[1, 4, 5].flatMap((n) =>
    ['html', 'mp4', 'png'].map((ext) => n + '.' + ext),
  ),
])
for (const f of await readdir('docs', { withFileTypes: true })) {
  if (f.name === 'botany' && f.isDirectory()) {
    await checkNursery()
  } else if (f.name === 'gallery' && f.isDirectory()) {
    for (const photo of await readdir('docs/gallery', { withFileTypes: true }))
      if (!photo.isFile() || !galleryFiles.has(photo.name))
        throw Error('Unexpected gallery file: ' + photo.name)
  } else if (f.name === 'stems' && f.isDirectory()) {
    const names = new Set(Object.keys(assets.parts))
    for (const part of await readdir('docs/stems', { withFileTypes: true })) {
      if (
        !part.isFile() ||
        !names.delete(part.name) ||
        !/^(?:[145]-\d+|0-[678])\.js$/.test(part.name)
      )
        throw Error('Unexpected stem file: ' + part.name)
    }
    if (names.size) throw Error('Missing stem files')
  } else if (f.name === 'gifts' && f.isDirectory()) {
    for (const page of await readdir('docs/gifts', { withFileTypes: true })) {
      if (!page.isFile() || !demos.delete(page.name))
        throw Error('Review unexpected gift file: ' + page.name)
    }
    if (demos.size) throw Error('Missing gift samples: ' + [...demos])
  } else if (!f.isFile() || !allowed.has(f.name))
    throw Error('Review unexpected Pages file: ' + f.name)
}

async function compile(entry, extra = []) {
  const {
    outputFiles: [js],
    metafile,
  } = await build({
    entryPoints: [entry],
    format: 'iife',
    bundle: true,
    minify: true,
    charset: entry==='studio/src/entry.js'?'utf8':'ascii',
    write: false,
    metafile: true,
    loader: { '.webp': 'dataurl', '': 'text', '.css': 'text' },
    legalComments: 'none',
    target: 'es2020',
    plugins: [
      ...extra,
      {
        name: 'separate-studio-pack',
        setup(builder) {
          builder.onLoad(
            { filter: /\/(?:docs\/flowers|studio\/src\/all-parts)\.js$/ },
            () => ({
              contents: '',
            }),
          )
        },
      },
    ],
  })
  for (const name of Object.keys(metafile.inputs)) {
    if (
      !/^(?:LICENSE|studio\/src\/transfer\.css|(?:studio\/)?src\/[\w-]+\.js|studio\/vendor\/qr\/(?:index|QR\w+)\.js|node_modules\/three\/.+\.js|media\/(spring|meadow|peach)\.webp|docs\/flowers\.js)$/.test(
        name,
      )
    )
      throw Error('Unexpected build dependency: ' + name)
  }
  return js.text.replaceAll('</script', '<\\/script')
}

const classicStyle = await read('src/style.css')
const classic = (await read('src/page.html')).replace(
  '/*style*/',
  () => classicStyle,
)
const script = await compile('src/app.js')
const light = classic.replace('/*bundle*/', () => script) + license
const { parts: hashes, ...complete } = assets
const pack = 'globalThis.FloraFoldPack=' + JSON.stringify(complete) + ';\n'
const { catalog, parts } = splitPack(complete)
if (catalog !== (await read('docs/flowers.js')))
  throw Error('Review flower catalog')
for (const [name, code] of Object.entries(parts)) {
  if (code !== (await read('docs/stems/' + name)))
    throw Error('Invalid flower part: ' + name)
}
const hash = createHash('sha256').update(catalog).digest('hex').slice(0, 16)
if (
  Buffer.byteLength(pack) > 42_000_000 ||
  !pack.startsWith('globalThis.FloraFoldPack=') ||
  /<\/script|file:\/\/|\/home\/|\.blend\b|https?:\/\//i.test(pack)
)
  throw Error('Review asset payload')
const app = await compile('studio/src/app.js', [await writePacks()])
const offlineApp = await compile('studio/src/app.js')
const css = (
  await Promise.all(
    ['style', 'compass', 'shelf', 'drafts','journal'].map((n) =>
      read('studio/src/' + n + '.css'),
    ),
  )
).join('\n')
// The home gallery has already requested this photograph. Share its URL
// in a browser. Keep the exact JPEG embedded in the standalone file.
const firstPhoto = gallery.find((entry) => entry.photo === 'delphinium')
const cover = (
  await readFile('media/studio-' + firstPhoto.photo + '.jpg')
).toString('base64')
const player = await read('studio/src/gift-player.js')
const mailStyle = await read('studio/src/gift-links.css')
const letterStyle = (await read('studio/src/gift.css')) + mailStyle
if (/<\/script/i.test(player + letterStyle))
  throw Error('Invalid embedded card source')
const collection = {
  thumbs: JSON.parse(await read('media/specimens.json')),
  covers: JSON.parse(await read('media/arrangements.json')),
}
// A local guest cover is never part of the distributable gallery.
if (
  Object.keys(collection.covers).join(',') !== '2,3,6,7' ||
  Object.keys(collection.thumbs).join(',') !==
    Array.from({ length: 32 + newPlants.length }, (_, i) => 53 + i).join(',') ||
  !Object.values({ ...collection.thumbs, ...collection.covers }).every((s) =>
    /^data:image\/(jpeg|webp);base64,[a-zA-Z0-9+\/=]+$/.test(s),
  )
)
  throw Error('Invalid preview image')
const shell = (await read('studio/src/page.html'))
  .replace(
    '</head>',
    () =>
      '<script>globalThis.FloraFoldPreview=' +
      JSON.stringify(collection) +
      '</script></head>',
  )
  .replace(
    '</head>',
    () =>
      '<script id="fg-player">' +
      player +
      '</script><script type="text/plain" id="fg-css">' +
      letterStyle +
      '</script></head>',
  )
  .replace('/*style*/', () => css)
  .replace('/*cover*/', () => cover)
const server = process.env.GIFT_ORIGIN || ''
if (
  server &&
  (new URL(server).origin !== server || !server.startsWith('https://'))
)
  throw Error('Use an HTTPS gift service origin without a path')
const postageStart = await compile('studio/src/postage-start.js')
// Overlap the catalogue request with parsing the editor. Keep file URLs
// and the three redirects independent of HTTP preloading.
const preload = `<script>
if(location.protocol !== 'file:' && !/^#(spring|meadow|peach)$/.test(location.hash)){
  const hint = document.createElement('link')
  hint.rel = 'preload'
  hint.as = 'script'
  hint.href = './flowers.js?v=${hash}'
  document.head.append(hint)
}
</script>`
const preview = JSON.stringify(await webCollection(collection))
const web =
  shell
    .replace('</head>', installHead + '</head>')
    .replace(
      'data:image/jpeg;base64,' + cover,
      './gallery/' + firstPhoto.slot + '.jpg',
    )
    .replace(JSON.stringify(collection), () => preview)
    .replace('<title>', preload + '<title>')
    .replace(
      '</head>',
      '<meta name="gift-server" content="' +
        server +
        '"><script>' +
        postageStart +
        '</script></head>',
    )
    .replace(
      '/*startup*/',
      () => `
if (/^#(spring|meadow|peach)$/.test(location.hash)) {
  location.replace('./classic.html' + location.hash)
} else {
  const bundle = document.createElement('script')
  const failure = () => document.getElementById('bootMessage').textContent =
    '花材未能加载。请刷新重试，离线使用请保留 flowers.js、stems 和 botany 文件夹。'
  bundle.src = './flowers.js?v=${hash}'
  bundle.onerror = failure
  bundle.onload = () => {
    if (!globalThis.FloraFoldPack) { return failure() }
    ${app}
  }
  document.head.append(bundle)
}`,
    ) + studioLicense
if (Math.max(Buffer.byteLength(light), Buffer.byteLength(web)) > 1_500_000)
  throw Error('Review shell size')
await writeFile('docs/classic.html', light)
await writeFile('docs/studio.html', web)
const photos = []
await mkdir('docs/gallery', { recursive: true })
for (const { slot, photo: name } of gallery) {
  const bytes = await readFile('media/studio-' + name + '.jpg')
  await writeFile('docs/gallery/' + slot + '.jpg', bytes)
  photos.push('data:image/jpeg;base64,' + bytes.toString('base64'))
}
const windowPhotos = {}
for (const name of roomImages) {
  const bytes = await readFile('media/' + name)
  if (bytes.toString('ascii', 8, 12) !== 'WEBP' || bytes.length > 300000)
    throw Error('Review room portrait ' + name)
  await writeFile('docs/gallery/' + name, bytes)
  windowPhotos[name] = 'data:image/webp;base64,' + bytes.toString('base64')
}
const brand = shell.match(/<h1[^>]*>(<svg.*?<\/svg>)/)[1]
// Reuse the real editor validator without instantiating the mesh catalog or
// loading a GPU context. Only the identifiers and size data it reads travel
// with the on-demand transfer panel.
const validationScenes = Object.fromEntries(
  Object.entries(assets.scenes).map(([key, doc]) => [key, {
    num: doc.num, rot: doc.rot, fstop: doc.fstop, lens: doc.lens,
    focus: doc.focus, stems: doc.stems.map(({name,key,height,base,heads,leaves}) =>
      ({name,key,height,base,heads,leaves})),
  }]),
)
const validationTypes = additions.map(({type,leaves}) => ({type,leaves}))
const transferApp = await compile('studio/src/transfer-ui.js', [{
  name: 'transfer-validation-metadata',
  setup(builder) {
    builder.onLoad({filter:/\/studio\/src\/assets\.js$/}, () => ({
      contents:'export default '+JSON.stringify({scenes:validationScenes}),
    }))
    builder.onLoad({filter:/\/studio\/src\/varieties\.js$/}, () => ({
      contents:'export const additions='+JSON.stringify(validationTypes)+';export const variety=t=>additions[t-53]',
    }))
  },
}])
if (Buffer.byteLength(transferApp) > 115000)
  throw Error('Review library transfer dependencies: '+Buffer.byteLength(transferApp))
await writeFile('docs/transfer.js', transferApp)
const transferBuild = createHash('sha256').update(transferApp).digest('hex').slice(0,16)
const homeStyle = (await read('studio/src/home.css')) + '\n' + (await read('studio/src/room.css')) + '\n' + (await read('studio/src/windows.css')) + '\n' + (await read('studio/src/journal.css')) + '\n' + (await read('studio/src/album.css'))
const homeApp = (await compile('studio/src/entry.js')).replace('__TRANSFER_BUILD__', transferBuild).replace(
  '/*brand*/',
  () => brand,
)
if (!homeApp.includes(brand) || Buffer.byteLength(homeApp) > 65000)
  throw Error('Review landing page dependencies: '+Buffer.byteLength(homeApp))
const home = (await read('studio/src/home.html'))
  .replace('/*homeStyle*/', () => homeStyle)
  .replace('/*homeApp*/', () => homeApp)
await writeFile('docs/index.html', home.replace('</head>', installHead + '</head>'))
await buildInstall()
await mkdir('dist', { recursive: true })
const sentPage = (await read('studio/src/gift-sent.html')).replace(
  '/*mail-styles*/',
  () => mailStyle,
)
const sentScript = await compile('studio/src/gift-sent.js')
await writeFile(
  'dist/sent.html',
  sentPage.replace('/*sent*/', () => sentScript) + qrLicense,
)
const pagesSent = await compile('studio/src/gift-sent-pages.js')
const postcardsCSS = await read('studio/src/postcards.css')
await writeFile(
  'docs/sent.html',
  sentPage
    .replace('</style>', () => postcardsCSS + '</style>')
    .replace('/*sent*/', () => pagesSent) + qrLicense,
)
const staticReader = await compile('studio/src/postcard-reader.js')
await writeFile(
  'docs/card.html',
  `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; connect-src 'self'; style-src 'unsafe-inline'; script-src 'sha256-${createHash('sha256').update(staticReader).digest('base64')}'; base-uri 'none'; form-action 'none'">
<title>送你一束花 · FloraFold</title><style>${stageStyle}
body{margin:0;background:#183149;color:#ffefd6;font:15px/1.6 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}
.fg-view,#loading{height:100vh;height:100dvh}
#loading{display:grid;place-content:center;text-align:center;padding:20px}
</style></head><body><div id="loading" role="status">正在装入花信…</div>${stageMarkup.replace('class="fg-view"', 'class="fg-view" hidden')}
<script>${staticReader}</script></body></html>` + license,
)
// The opt-in private sample exists exclusively in the offline deliverable.
let personal = ''
if (process.argv.includes('--local')) {
  const { check } = await import('./studio/src/state.js')
  const doc = check(JSON.parse(await read('dist/guest.json')))
  const cover = await readFile('dist/guest.jpg').then(
    (buf) => 'data:image/jpeg;base64,' + buf.toString('base64'),
    () => null,
  )
  personal =
    'globalThis.FloraFoldGuest=' +
    JSON.stringify({ doc, cover }).replaceAll('<', '\\u003c') +
    ';'
}
const offline = shell
  .replace('<a href="./classic.html">打开轻量版</a>', '')
  .replace(
    '/*startup*/',
    () => `
globalThis.FloraFoldOffline=true
if (['','#home','#works','#new-vases','#room'].includes(location.hash)||/^#(?:room|album)(?:-[a-f0-9]{32})?$/.test(location.hash)){
 document.querySelector('style').textContent=${JSON.stringify(homeStyle)}
 document.body.replaceChildren()
 globalThis.FloraFoldWindows=${JSON.stringify(windowPhotos)};
 globalThis.FloraFoldPhotos=${JSON.stringify(photos)};
 ${transferApp}
 ${homeApp}
}else{
 ${pack + personal + offlineApp}
}`,
  )
await writeFile('dist/FloraFold.html', offline + studioLicense)
console.log(
  'FloraFold · docs/index.html + gallery/ · docs/studio.html + flowers.js + stems/ + botany/ · docs/classic.html · dist/FloraFold.html',
)
