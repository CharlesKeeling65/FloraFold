import { build } from 'esbuild'
import { mkdir, readFile, writeFile, chmod } from 'node:fs/promises'
const dir = 'dist/postage/ffPostOffice/'
await mkdir(dir, { recursive: true })
const html = (await readFile('dist/gift-service/reader.html', 'utf8')).replace(
  '</head>',
  '<meta name="postage-reader"></head>',
)
await writeFile(dir + 'reader.html', html)
await build({
  entryPoints: ['share/postage/start.mjs'],
  bundle: true,
  platform: 'node',
  target: 'node24',
  outfile: dir + 'index.js',
})
await writeFile(
  dir + 'package.json',
  JSON.stringify({
    name: 'flower-post',
    private: true,
    type: 'commonjs',
    main: 'index.js',
  }),
)
await writeFile(dir + 'scf_bootstrap', '#!/bin/bash\nexec node index.js\n')
await chmod(dir + 'scf_bootstrap', 0o755)
