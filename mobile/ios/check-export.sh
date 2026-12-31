#!/bin/bash
# Synthetic round trips only. No file from the user's device or repository.
set -euo pipefail
cd "$(dirname "$0")/../.."
scratch=$(mktemp -d)
trap 'rm -f "$scratch"/{encrypted,plain}.florafold "$scratch/verify"; rmdir "$scratch"' EXIT
node --input-type=module - "$scratch" <<'JS'
import { writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { initial, branch, serializeProject } from './studio/src/state.js'
import { createArchive, readArchive } from './studio/src/transfer-data.js'
const doc = initial(true)
doc.title = 'CI'
doc.stems.push(branch(1, 54))
const project = serializeProject(doc)
const layout = { room: { slots: ['lotus', null, null], light: 'day' },
                 windows: { style: 'veil', season: 'auto' } }
const items = Array.from({ length: 350 }, (_, i) => ({
  card: { id: i.toString(16).padStart(32, '0'), revision: 1, title: doc.title,
          updated: 1700000000000, count: 1, hand: false, cover: '', favorite: false },
  project, history: []
}))
for (const password of [randomUUID(), null]) {
  const file = await createArchive({ layout, items }, { password })
  const restored = await readArchive(file, { password })
  if (file.size <= 144 * 1024 || restored.items.length !== items.length) {
    throw Error('Missing multi-part coverage')
  }
  const name = password ? 'encrypted' : 'plain'
  await writeFile(process.argv[2] + '/' + name + '.florafold', new Uint8Array(await file.arrayBuffer()))
}
JS
swiftc -parse-as-library mobile/ios/App/FileExport.swift tools/test-library-export.swift -o "$scratch/verify"
"$scratch/verify" "$scratch/encrypted.florafold" "$scratch/plain.florafold"
