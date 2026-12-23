import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readConfig, cli } from './cli.mjs'

test('the reader and storage must identify the same CloudBase environment', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'gift-config-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'sender.local')
  const cfg = {
    envId: 'unit',
    region: 'ap-shanghai',
    storage: 'https://unit-12.tcloudbaseapp.com',
    reader: 'https://unit-12.ap-shanghai.app.tcloudbase.com',
    secret: randomBytes(32).toString('hex'),
  }
  await writeFile(path, JSON.stringify(cfg))
  assert.deepEqual(await readConfig(path), cfg)
  for (const override of [
    { reader: cfg.reader + '/extra' },
    { envId: 'another' },
    { region: 'mock' },
    { secret: '' },
    { storage: 'https://unit-22.tcloudbaseapp.com' },
  ]) {
    await writeFile(path, JSON.stringify({ ...cfg, ...override }))
    await assert.rejects(readConfig(path))
  }
})

test(
  'a paid tier, overrun, renewal, unknown account or inactive status blocks CLI writes',
  { skip: process.platform === 'win32' },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'gift-plan-'))
    t.after(() => rm(dir, { recursive: true, force: true }))
    const tool = join(dir, 'fake-cli')
    const { checkTrial } = cli(
      { envId: 'unit', region: 'ap-shanghai', cli: tool },
      dir,
    )
    const trial = {
      EnvId: 'unit',
      PackageId: 'baas_trial',
      EnableOverrun: false,
      IsAutoRenew: false,
      Status: 'NORMAL',
      EnvStatus: 'NORMAL',
    }
    async function response(changes) {
      const data = [{ ...trial, ...changes }]
      await writeFile(
        tool,
        "#!/bin/sh\n[ \"$1 $2\" = 'env list' ] || exit 1\nprintf '%s\\n' '" +
          JSON.stringify({ data }) +
          "'\n",
        { mode: 0o700 },
      )
    }
    await response({})
    await checkTrial()
    for (const override of [
      { PackageId: 'paid' },
      { EnableOverrun: true },
      { IsAutoRenew: true },
      { EnvId: 'different' },
      { EnvStatus: 'PAUSED' },
      { Status: 'UNKNOWN' },
      { EnableOverrun: undefined },
    ]) {
      await response(override)
      await assert.rejects(checkTrial(), { status: 409 })
    }
  },
)
