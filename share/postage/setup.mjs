// Provision an isolated trial. Keep the configuration directory off the web root.
import {
  readFile,
  writeFile,
  copyFile,
  chmod,
  mkdir,
  mkdtemp,
  rm,
  readdir,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { randomBytes, createHash, createHmac } from 'node:crypto'
import { cli, readConfig } from '../cloudbase/cli.mjs'

const action = process.argv[2]
const config = process.env.FLORAFOLD_CONFIG || '.local-gifts/sender.local'
const cfg = await readConfig(config)
const dir = dirname(config)
const file = join(dir, 'postage.local')
const task = 'ffPostOffice'
const temp = await mkdtemp(join(tmpdir(), 'flower-post-'))
const { checkTrial, run } = cli(cfg, temp)
const save = (path, data) =>
  writeFile(path, JSON.stringify(data), { mode: 0o600, flag: 'wx' })
const sha = (v) => createHash('sha256').update(v).digest('hex')
const secret = () => randomBytes(32).toString('hex')
const token = () =>
  Array.from(
    randomBytes(20),
    (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32],
  ).join('')
try {
  await checkTrial()
  if (!['pause', 'clean', 'check'].includes(action)) {
    const { summary } = await run(['env', 'usage', '--yes'])
    if (
      summary?.creditsSource !== 'billing' ||
      Number(summary.totalCredits) !== 3000 ||
      !(
        Number(summary.totalDeductValue) >= 0 &&
        Number(summary.totalDeductValue) < 1500
      ) ||
      Number(summary.totalReportValue) !== 0
    )
      throw Error('Verify credit statement')
    console.log('Trial usage checked:', summary.totalDeductValue)
  }
  if (action === 'init') {
    const data = await run(['env', 'apikey', 'list', '--type', 'publish_key'])
    let key = data?.Data?.find((row) => row.ApiKey)?.ApiKey
    if (!key && data?.Data?.length === 0) {
      const added = await run([
        'env',
        'apikey',
        'create',
        'ffFlowerPost',
        '--type',
        'publish_key',
      ])
      key = added?.ApiKey
    }
    if (!key || key.includes('*') || key.length < 30)
      throw Error('Publishable key unavailable')
    const stamps = Array.from({ length: 3 }, token)
    const tests = Array.from({ length: 2 }, token)
    const master = secret()
    const tickets = stamps.concat(tests).map((code) => sha(code))
    const ends = Date.now() + 30 * 86400000
    await save(file, {
      envId: cfg.envId,
      master,
      rpc: secret(),
      key,
      tickets,
      ends,
    })
    await save(join(dir, 'tickets.local'), stamps)
    await save(join(dir, 'qa.local'), tests)
    console.log(
      'Issued three owner stamps and two QA stamps privately. Redeem before',
      new Date(ends).toISOString(),
    )
  } else {
    const post = JSON.parse(await readFile(file, 'utf8'))
    if (post.envId !== cfg.envId) throw Error('Wrong environment')
    const { master, rpc, key, tickets, ends } = post
    const ids = tickets.map((hash) =>
      createHmac('sha256', Buffer.from(master, 'hex'))
        .update('id/' + hash)
        .digest('hex')
        .slice(0, 32),
    )
    if (action === 'schema') {
      const sql = (await readFile('share/postage/trial.sql', 'utf8'))
        .replace('__AUTH__', sha(rpc))
        .replace(
          '__VALUES__',
          ids.map((id, i) => "('" + id + "'," + (i >= 3) + ')').join(','),
        )
        .replace('__UNTIL__', String(ends))
      const result = await run(['db', 'execute', '--sql', sql])
      console.log('Trial schema applied', result.AffectedRows)
    } else if (action === 'pause' || action === 'clean') {
      const sql =
        action === 'pause'
          ? 'update ff_post.guard set paused=true where singleton'
          : 'update ff_post.letters set payload=null where payload is not null and expires<=floor(extract(epoch from clock_timestamp())*1000)'
      await run(['db', 'execute', '--sql', sql])
      console.log('Trial', action, 'OK')
    } else if (action === 'check') {
      const guard = await run([
        'db',
        'execute',
        '--sql',
        'select paused,windows,reserve,bytes from ff_post.guard',
      ])
      console.log(guard.Rows)
      const result = await run([
        'db',
        'execute',
        '--sql',
        'select qa,count(*) as seats,count(started) as used,count(payload) as active,sum(reads) as reads from ff_post.letters group by qa',
      ])
      console.log(result.Rows)
    } else if (action === 'create' || action === 'update') {
      const bundle = 'dist/postage/' + task
      const files = (await readdir(bundle)).sort()
      if (files.join(',') !== 'index.js,package.json,reader.html,scf_bootstrap')
        throw Error('Check bundle')
      const dest = join(temp, 'functions', task)
      await mkdir(dest, { recursive: true })
      for (const f of files) await copyFile(join(bundle, f), join(dest, f))
      await chmod(join(dest, 'scf_bootstrap'), 0o755)
      const envVariables = {
        FF_STAMP_SECRET: master,
        FF_STAMP_HASHES: tickets.join(','),
        FF_RPC_SECRET: rpc,
        FF_PUBLISHABLE: key,
        FF_TRIAL_ENV: cfg.envId,
        FF_STAMP_END: String(ends),
      }
      await save(join(temp, 'cloudbaserc.json'), {
        envId: cfg.envId,
        functionRoot: 'functions',
        functions: [
          {
            name: task,
            runtime: 'Nodejs24.11',
            timeout: 30,
            type: 'HTTP',
            memorySize: 1024,
            envVariables,
          },
        ],
      })
      const fns = await run(['fn', 'list', '--limit', '100'])
      if (
        !Array.isArray(fns.Functions) ||
        fns.Functions.some((f) => f.FunctionName === task) !==
          (action === 'update')
      )
        throw Error('Check deployed functions')
      if (action === 'create')
        await run(['fn', 'deploy', task, '--httpFn', '--deployMode', 'cos'])
      else await run(['fn', 'code', 'update', task, '--deployMode', 'cos'])
      console.log('Post office', action, 'OK')
    } else if (action === 'route') {
      const routes = await run(['gateway', 'route', 'list', '--limit', '100'])
      if (
        !Array.isArray(routes) ||
        routes.some((r) => /^\/post(\/|$)/.test(r.Path || r.path))
      )
        throw Error('Existing route')
      await run([
        'gateway',
        'route',
        'add',
        '--path',
        '/post',
        '--target',
        'function:' + task,
        '--path-transmission',
        '--no-cors-check',
      ])
      await run([
        'gateway',
        'route',
        'update',
        '--path',
        '/post',
        '--qps',
        '100',
        '--qps-by',
        'client-ip',
        '--qps-value',
        '4',
        '--yes',
      ])
      console.log('Dedicated route ready')
    } else
      throw Error(
        'Select init, schema, check, pause, clean, create, route or update',
      )
  }
} finally {
  await rm(temp, { recursive: true, force: true })
}
