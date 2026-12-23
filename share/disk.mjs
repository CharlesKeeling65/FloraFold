import {
  mkdir,
  link,
  readFile,
  writeFile,
  unlink,
  readdir,
  open,
} from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

// Private, outside docs/. Only completed objects are reachable by readers.
export async function diskStore(folder) {
  await mkdir(folder, { recursive: true, mode: 0o700 })
  const path = (id) => {
    if (!/^[0-9a-f]{32}$/.test(id)) throw Error('Invalid ID')
    return join(folder, id + '.bin')
  }
  const remove = (id) =>
    unlink(path(id)).catch((err) => {
      if (err.code !== 'ENOENT') throw err
    })
  return {
    async put(id, buffer) {
      const dest = path(id)
      const tmp = join(folder, randomUUID() + '.tmp')
      try {
        await writeFile(tmp, buffer, { flag: 'wx', mode: 0o600 })
        await link(tmp, dest)
      } finally {
        await unlink(tmp).catch(() => {})
      }
    },
    async get(id) {
      try {
        return await readFile(path(id))
      } catch (err) {
        if (err.code === 'ENOENT') return null
        throw err
      }
    },
    remove,
    async sweep(now = Date.now()) {
      for (const name of await readdir(folder)) {
        if (!/^[a-f0-9]{32}\.bin$/.test(name)) continue
        const id = name.slice(0, 32)
        const file = await open(path(id), 'r').catch(() => null)
        if (!file) continue
        try {
          const expiry = Buffer.alloc(8)
          await file.read(expiry, 0, 8, 0)
          if (expiry.readDoubleBE() <= now) await remove(id)
        } finally {
          await file.close()
        }
      }
    },
  }
}
