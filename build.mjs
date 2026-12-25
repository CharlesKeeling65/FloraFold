import { stageStyle, stageMarkup } from './studio/src/gift-view.js'
import { build } from 'esbuild'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const desktop = process.argv.includes('--desktop')
if (desktop && process.argv.includes('--local'))
  throw Error('Private samples are not supported in desktop packages')
const read = (file) => readFile(file, 'utf8')
const license =
  '\n<!--\n' + (await read('node_modules/three/LICENSE')) + '\n-->'
const studioLicense =
  license +
  '\n<!--\n' +
  (await read('studio/vendor/qr/NOTICE')) +
  (await read('studio/vendor/qr/LICENSE')) +
  '\n-->'
const allowed = new Set([
  '.nojekyll',
  'design.md',
  'index.html',
  'classic.html',
  'sent.html',
  'card.html',
  'flowers.js',
])
const demos = new Set([
  'index.html',
  ...[1, 4, 5].flatMap((n) =>
    ['html', 'mp4', 'png'].map((ext) => n + '.' + ext),
  ),
])
for (const f of await readdir('docs', { withFileTypes: true })) {
  if (f.name === 'gifts' && f.isDirectory()) {
    for (const page of await readdir('docs/gifts', { withFileTypes: true })) {
      if (!page.isFile() || !demos.delete(page.name))
        throw Error('Review unexpected gift file: ' + page.name)
    }
    if (demos.size) throw Error('Missing gift samples: ' + [...demos])
  } else if (!f.isFile() || !allowed.has(f.name))
    throw Error('Review unexpected Pages file: ' + f.name)
}

async function compile(entry) {
  const {
    outputFiles: [js],
    metafile,
  } = await build({
    entryPoints: [entry],
    format: 'iife',
    define: { __FLORAFOLD_DESKTOP__: String(desktop) },
    bundle: true,
    minify: true,
    write: false,
    metafile: true,
    loader: { '.webp': 'dataurl' },
    legalComments: 'none',
    target: 'es2020',
    plugins: [
      {
        name: 'separate-studio-pack',
        setup(builder) {
          builder.onLoad({ filter: /\/docs\/flowers\.js$/ }, () => ({
            contents: '',
          }))
        },
      },
    ],
  })
  for (const name of Object.keys(metafile.inputs)) {
    if (
      !/^(?:(?:studio\/)?src\/[\w-]+\.js|studio\/vendor\/qr\/(?:index|QR\w+)\.js|node_modules\/three\/.+\.js|media\/(spring|meadow|peach)\.webp|docs\/flowers\.js)$/.test(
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
const pack = await read('docs/flowers.js')
const hash = createHash('sha256').update(pack).digest('hex').slice(0, 16)
if (
  Buffer.byteLength(pack) > 42_000_000 ||
  !pack.startsWith('globalThis.FloraFoldPack=') ||
  /<\/script|file:\/\/|\/home\/|\.blend\b|https?:\/\//i.test(pack)
)
  throw Error('Review asset payload')
const app = await compile('studio/src/app.js')
const css = (
  await Promise.all(
    ['style', 'compass', 'shelf'].map((n) => read('studio/src/' + n + '.css')),
  )
).join('\n')
const cover = (await readFile('media/studio-delphinium.jpg')).toString('base64')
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
    Array.from({ length: 22 }, (_, i) => 53 + i).join(',') ||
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
const server = desktop ? '' : process.env.GIFT_ORIGIN || ''
if (
  server &&
  (new URL(server).origin !== server || !server.startsWith('https://'))
)
  throw Error('Use an HTTPS gift service origin without a path')
const postageStart = desktop ? '' : await compile('studio/src/postage-start.js')
const web =
  shell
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
    '花材未能加载。请刷新重试，离线使用请保留同目录的 flowers.js。'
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
if (desktop) {
  // An embedded WebView must not inherit a configured mail gateway or
  // accidentally include a workstation's receipts or test data.
  const folder = 'dist/desktop-app'
  await mkdir(folder, { recursive: true })
  for (const f of await readdir(folder, { withFileTypes: true }))
    if (!f.isFile() || !['index.html', 'flowers.js'].includes(f.name))
      throw Error('Unexpected desktop asset: ' + f.name)
  const bridge = await read('desktop/save.js')
  const entry = web
    .replace('<a href="./classic.html">打开轻量版</a>', '')
    .replace('或打开轻量版。', '或在浏览器中打开工作室。')
    .replace('</head>', () => '<script>' + bridge + '</script></head>')
  const scripts = Array.from(
    entry.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi),
    ([, code]) =>
      "'sha256-" + createHash('sha256').update(code).digest('base64') + "'",
  )
  const csp =
    "default-src 'none'; base-uri 'none'; form-action 'none'; img-src 'self' data: blob:; media-src blob:; connect-src 'self' ipc: http://ipc.localhost; style-src 'self' 'unsafe-inline'; worker-src blob:; script-src 'self' " +
    scripts.join(' ')
  const offlineEntry = entry.replace(
    '<head>',
    () =>
      '<head><meta http-equiv="Content-Security-Policy" content="' + csp + '">',
  )
  if (/<meta name="gift-(server|stamps)" content="[^"]+"/i.test(entry))
    throw Error('Desktop must have no mail server configured')
  await writeFile(folder + '/flowers.js', pack)
  await writeFile(folder + '/index.html', offlineEntry)
  console.log('FloraFold · offline desktop assets ready')
  process.exit(0)
}
await writeFile('docs/classic.html', light)
await writeFile('docs/index.html', web)
await mkdir('dist', { recursive: true })
const sentPage = (await read('studio/src/gift-sent.html')).replace(
  '/*mail-styles*/',
  () => mailStyle,
)
const sentScript = await compile('studio/src/gift-sent.js')
await writeFile(
  'dist/sent.html',
  sentPage.replace('/*sent*/', () => sentScript) + studioLicense,
)
const pagesSent = await compile('studio/src/gift-sent-pages.js')
const postcardsCSS = await read('studio/src/postcards.css')
await writeFile(
  'docs/sent.html',
  sentPage
    .replace('</style>', () => postcardsCSS + '</style>')
    .replace('/*sent*/', () => pagesSent) + studioLicense,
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
  .replace('/*startup*/', () => pack + personal + app)
await writeFile('dist/FloraFold.html', offline + studioLicense)
console.log(
  'FloraFold · docs/index.html + flowers.js · docs/classic.html · dist/FloraFold.html',
)
