import { build } from 'esbuild'
import { writeFile, mkdir, copyFile } from 'node:fs/promises'
import { stageMarkup, stageStyle } from '../studio/src/gift-view.js'

const folder = 'dist/gift-service'
await mkdir(folder, { recursive: true })
const {
  outputFiles: [script],
} = await build({
  stdin: {
    contents:
      "import './studio/src/gift-player.js'; import './share/reader.js'",
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2019',
})
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow,noarchive">
<meta name="description" content="有一束花，等你亲手打开。">
<title>收到一封花信 · FloraFold</title>
<style>
${stageStyle}
body{margin:0;background:#183149;color:#ffefd6;font:15px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}
.fg-view,#wait{height:100vh;height:100dvh}
#wait{display:grid;grid-template-rows:1fr auto;text-align:center;background:radial-gradient(ellipse at 43% 33%,#ffffff20,transparent 60%),linear-gradient(130deg,#0000,#080d2875),var(--desk,#243852)}
#paper{display:grid;place-items:center;position:relative}
#paper>*{grid-area:1 / 1}
#paper div{letter-spacing:.33em;font:24px Georgia,"Songti SC",serif}
b{font:11px Georgia,serif;display:block;letter-spacing:.38em;margin:21px auto}
#front{touch-action:none;cursor:pointer;transition:transform .22s;width:min(85vw,55vh);width:min(85vw,55dvh);filter:drop-shadow(2px 15px 18px #0003);background:var(--desk)}
@media(prefers-reduced-motion:no-preference){#front[aria-pressed=true]{transform:translateY(-5px) scale(.99)}}
#note{min-height:86px;padding:0 16px max(24px,env(safe-area-inset-bottom));color:#fff}
#status{font-size:14px;letter-spacing:.07em}
#retry{margin-top:14px;padding:11px 26px;border:1px solid #fff8;border-radius:28px}
.fg-controls{padding-bottom:max(20px,calc(env(safe-area-inset-bottom) + 10px))}
.fg-buttons button{min-height:44px}
</style></head><body><div id="wait">
<div id="paper"><div id="brand"><svg width="56" height="60" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M22 29C9 26 5 18 6 9c7 3 14 6 16 13 2-7 9-10 16-13 1 9-3 17-16 20Zm-8-16q7-12 16 0M22 29v12M5 30q13 0 17 10Q8 40 5 30Zm34 0q-13 0-17 10 14 0 17-10Z"/></svg><b>FLORAFOLD</b>花信</div>
<canvas hidden width="900" height="1350" id="front" role="button" tabindex="0" aria-label="花卡备好即拆"></canvas></div>
<div id="note"><div id="status" role="status">正在取信…</div><button hidden id="retry">重新打开</button></div></div>
${stageMarkup.replace('class="fg-view"', 'class="fg-view" hidden')}
<script>${script.text}</script></body></html>`
if (Buffer.byteLength(html) > 46000 || /<\/script/i.test(script.text))
  throw Error('Check reader bundle')
await writeFile(folder + '/reader.html', html)
await build({
  stdin: {
    contents: "import { start } from './share/run.mjs'; await start()",
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  external: ['cos-nodejs-sdk-v5'],
  outfile: folder + '/index.mjs',
})
for (const file of ['package.json', 'package-lock.json'])
  await copyFile('share/cloud/' + file, folder + '/' + file)
await writeFile(
  folder + '/scf_bootstrap',
  '#!/bin/sh\nset -eu\nexport SCF_WEB=1\nexec node index.mjs\n',
  { mode: 0o755 },
)
console.log('Recipient HTML', Buffer.byteLength(html), 'bytes')
