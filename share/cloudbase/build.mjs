import { build } from 'esbuild'
import { mkdir, readFile, writeFile, chmod, readdir } from 'node:fs/promises'

const dir = 'dist/cloudbase/ffGiftReader'
await mkdir(dir, { recursive: true })
const html = (await readFile('dist/gift-service/reader.html', 'utf8')).replace(
  '</head>',
  '<meta name="cloudbase-reader"></head>',
)
await writeFile(dir + '/reader.html', html)
await build({
  stdin: {
    contents:
      "import { startReceiver } from './share/cloudbase/receiver.mjs';startReceiver()",
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  target: 'node24',
  outfile: dir + '/index.js',
})
await writeFile(dir + '/scf_bootstrap', '#!/bin/bash\nexec node index.js\n')
await chmod(dir + '/scf_bootstrap', 0o755)
await writeFile(
  dir + '/package.json',
  JSON.stringify({
    name: 'florafold-reader',
    private: true,
    type: 'commonjs',
    main: 'index.js',
  }),
)
const files = (await readdir(dir)).sort().join(',')
if (files !== 'index.js,package.json,reader.html,scf_bootstrap')
  throw Error('Unexpected CloudBase files')
console.log('Read-only CloudBase receiver ready')
