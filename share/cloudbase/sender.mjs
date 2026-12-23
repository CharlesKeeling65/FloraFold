import { join } from 'node:path'
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { envelope, readObject } from './envelope.mjs'
import { cli } from './cli.mjs'

// Keep an expiry ledger and revocation digests outside the served tree.
// No plaintext prints, messages, credential values or models enter the upload.
export async function cloudStore(
  cfg,
  folder,
  client = cli(cfg, folder),
  request = fetch,
) {
  await mkdir(folder, { recursive: true, mode: 0o700 })
  const box = envelope(cfg.secret)
  const receipt = (id) => {
    box.name(id) // validate the identifier before using it as a path
    return join(folder, id + '.receipt')
  }
  async function get(id) {
    try {
      const prefix = await readFile(receipt(id))
      if (prefix.length !== 40) throw Error('Invalid local receipt')
      return prefix
    } catch (e) {
      if (e.code !== 'ENOENT') throw e
      // A restored browser may still hold a valid token after ledger loss.
      // Do not claim revocation if the remote object is still accessible.
      const object = await readObject(cfg.storage, box.name(id), request)
      return object ? box.open(id, object).subarray(0, 40) : null
    }
  }
  async function erase(id) {
    const name = box.name(id)
    if ((await readObject(cfg.storage, name, request)) !== null) {
      await client.run(['hosting', 'delete', name, '--yes'])
      if ((await readObject(cfg.storage, name, request)) !== null)
        throw Error('Deletion not confirmed')
    }
    await unlink(receipt(id)).catch((e) => {
      if (e.code !== 'ENOENT') throw e
    })
  }
  return {
    get,
    async put(id, record) {
      await client.checkTrial()
      const name = box.name(id)
      const dir = await mkdtemp(join(tmpdir(), 'florafold-publish-'))
      try {
        await writeFile(join(dir, name), box.seal(id, record), {
          mode: 0o600,
          flag: 'wx',
        })
        await writeFile(receipt(id), record.subarray(0, 40), {
          mode: 0o600,
          flag: 'wx',
        })
        const upload = await client.run([
          'hosting',
          'deploy',
          dir,
          '--verify',
          '--concurrency',
          '1',
        ])
        if (
          upload.verified !== true ||
          upload.successCount !== 1 ||
          upload.failedCount !== 0
        )
          throw Error('Upload not verified')
      } finally {
        await rm(dir, { recursive: true, force: true })
      }
    },
    async remove(id) {
      await client.checkTrial()
      await erase(id)
    },
    async sweep(now = Date.now()) {
      let deleted = 0,
        checked = false
      for (const name of await readdir(folder)) {
        if (!/^[a-f0-9]{32}\.receipt$/.test(name)) continue
        const id = name.slice(0, 32)
        const prefix = await get(id)
        if (prefix && prefix.readDoubleBE() <= now) {
          if (!checked) {
            await client.checkTrial()
            checked = true
          }
          await erase(id)
          deleted++
        }
      }
      return deleted
    },
  }
}
