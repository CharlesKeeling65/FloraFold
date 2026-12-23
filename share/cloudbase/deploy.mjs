// Deploy only the four compiled reader files. No credentials go into its bundle.
import { cp, mkdtemp, writeFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readConfig, cli } from './cli.mjs'

const cfg = await readConfig(
  process.env.FLORAFOLD_CONFIG || '.local-gifts/sender.local',
)
const name = 'ffGiftReader'
const target = 'functions/' + name
const root = await mkdtemp(join(tmpdir(), 'florafold-reader-'))
try {
  const { checkTrial, run } = cli(cfg, root)
  await checkTrial()
  const files = await readdir('dist/cloudbase/' + name)
  if (
    files.sort().join(',') !== 'index.js,package.json,reader.html,scf_bootstrap'
  )
    throw Error('Build the isolated CloudBase bundle before deployment')
  await cp('dist/cloudbase/' + name, join(root, target), { recursive: true })
  const config = {
    envId: cfg.envId,
    functionRoot: 'functions',
    functions: [
      {
        name,
        runtime: 'Nodejs24.11',
        type: 'HTTP',
        timeout: 30,
        memorySize: 1024,
        envVariables: { FF_DELIVERY_KEY: cfg.secret, FF_STORAGE: cfg.storage },
      },
    ],
  }
  await writeFile(join(root, 'cloudbaserc.json'), JSON.stringify(config), {
    mode: 0o600,
  })
  const action = process.argv[2]
  if (action === 'create') {
    const fns = await run(['fn', 'list', '--limit', '100'])
    if (
      !Array.isArray(fns.Functions) ||
      fns.Functions.some((f) => f.FunctionName === name)
    )
      throw Error('Check existing function before deploying')
    await run(['fn', 'deploy', name, '--httpFn', '--deployMode', 'cos'])
  } else if (action === 'route') {
    const routes = await run(['gateway', 'route', 'list', '--limit', '100'])
    if (
      !Array.isArray(routes) ||
      routes.some((r) => /^\/g(\/|$)/.test(r.Path || r.path))
    )
      throw Error('Check existing routes')
    await run([
      'gateway',
      'route',
      'add',
      '--path',
      '/g',
      '--target',
      'function:' + name,
      '--path-transmission',
    ])
  } else if (action === 'update-code') {
    await run(['fn', 'code', 'update', name, '--deployMode', 'cos'])
  } else throw Error('Select create, route or update-code')
  console.log('CloudBase reader:', action, 'OK')
} finally {
  await rm(root, { recursive: true, force: true })
}
