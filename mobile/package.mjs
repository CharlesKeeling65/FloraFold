// Run after npm run build. Both platforms use this exact directory.
import {
  readFile,
  writeFile,
  mkdir,
  rename,
  rm,
  mkdtemp,
} from 'node:fs/promises'
import { dirname } from 'node:path'
import assert from 'node:assert/strict'
import { publicStudio, bundled, digest, version } from './files.mjs'
import { build } from 'esbuild'

assert(
  /^\d+\.\d+\.\d+$/.test(version),
  'Use a stable version to build device packages',
)
assert.equal(publicStudio.length, new Set(publicStudio).size)
const bridge = await readFile('mobile/export.js', 'utf8')
const postage = (
  await build({
    entryPoints: ['studio/src/postage-start.js'],
    bundle: true,
    format: 'iife',
    minify: true,
    write: false,
    target: 'es2020',
  })
).outputFiles[0].text
const destination = 'mobile/ios/Studio'
const temp = await mkdtemp('dist/native-')
const files = {}
const csp =
  "default-src 'none';script-src 'self' florafold: 'unsafe-inline'; style-src 'unsafe-inline'; worker-src blob:; img-src 'self' florafold: data: blob:; font-src data:; media-src blob:; frame-src 'none'; form-action 'none'; base-uri 'none'; connect-src 'none'"
for (const name of publicStudio) {
  let data = await bundled(name)
  if (name.endsWith('.html')) {
    let s = data
      .toString('utf8')
      .replace(/<!--pwa:start-->[\s\S]*?<!--pwa:end-->/g, '')
      .replace(
        '<head>',
        () =>
          '<head><meta http-equiv="Content-Security-Policy" content="' +
          csp +
          '"><script>' +
          bridge +
          '</script>',
      )
      .replace(
        '<a href="./classic.html">打开轻量版</a>',
        '<a href="./index.html">回到工作室首页</a>',
      )
      .replace(
        /<script>\s*if\(location.protocol !== 'file:'[\s\S]*?<\/script>/,
        '',
      )
      .replaceAll('此浏览器', '这台设备')
    if (name === 'studio.html') {
      assert(s.includes(postage), 'Review postage bootstrap before shipping')
      s = s.replace(postage, '')
    }
    assert(
      !s.includes('tcloudbase.com') &&
        !s.includes('FloraFoldGuest=') &&
        !s.includes('gift-server" content="http'),
    )
    data = Buffer.from(s)
  }
  await mkdir(dirname(temp + '/' + name), { recursive: true })
  await writeFile(temp + '/' + name, data)
  files[name] = digest(data)
}
await writeFile(temp + '/files.json', JSON.stringify({ version, files }))
await rm(destination, { recursive: true, force: true })
await rename(temp, destination)
console.log(
  'Packed',
  Object.keys(files).length,
  'bundled assets',
  version,
  digest(JSON.stringify(files)),
)
