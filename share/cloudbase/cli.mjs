import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFile } from 'node:fs/promises'
import { staticOrigin, envelope } from './envelope.mjs'

const execute = promisify(execFile)
export async function readConfig(path) {
  const cfg = JSON.parse(await readFile(path, 'utf8'))
  if (!/^[a-z0-9-]+$/.test(cfg.envId) || cfg.region !== 'ap-shanghai')
    throw Error('Check environment and region')
  const site = new URL(staticOrigin(cfg.storage)).hostname.split('.')[0]
  if (
    !site.startsWith(cfg.envId + '-') ||
    cfg.reader !== 'https://' + site + '.' + cfg.region + '.app.tcloudbase.com'
  )
    throw Error('Check CloudBase domain pair')
  envelope(cfg.secret)
  return cfg
}

// Never surface a subprocess command line, credentials or response data to the browser.
export function cli(cfg, cwd) {
  function parse(output) {
    const start = output.search(/^\s*\{/m)
    return JSON.parse(output.slice(start, output.lastIndexOf('}') + 1))
  }
  async function run(args, account = false) {
    let out
    try {
      const { stdout } = await execute(
        cfg.cli || 'tcb',
        [
          ...args,
          '--region',
          cfg.region,
          '--json',
          ...(account ? [] : ['-e', cfg.envId]),
        ],
        {
          cwd,
          timeout: 60000,
          maxBuffer: 2 ** 22,
          env: {
            ...process.env,
            TCB_NO_BROWSER: 'true',
            ...(args[0] === 'gateway' && args[2] === 'add'
              ? { CLOUDBASE_CI: '1' }
              : {}),
            NO_UPDATE_NOTIFIER: '1',
          },
        },
      )
      out = parse(stdout)
    } catch (e) {
      const diagnostic = [e.stdout, e.stderr].join(' ')
      if (args[0] === 'fn' || args[0] === 'gateway') {
        let message = 'Check CLI and deployment configuration'
        for (const stream of [e.stdout, e.stderr]) {
          try {
            const reason = parse(stream)?.error?.message
            if (reason) message = reason
          } catch {}
        }
        console.error(
          message
            .replaceAll(cfg.secret, '[redacted]')
            .replace(/[a-z0-9+_=\/-]{40,}/gi, '[redacted]')
            .slice(0, 390),
        )
      }
      const status = /login|登录|credential|expired/i.test(diagnostic)
        ? 502
        : 503
      throw Object.assign(Error('CloudBase CLI request failed'), { status })
    }
    if (out.error || !out.data) throw Error('CloudBase request failed')
    return out.data
  }
  async function checkTrial() {
    const list = await run(['env', 'list', '--limit', '100'], true)
    const env = list.find((row) => row.EnvId === cfg.envId)
    if (
      env?.PackageId !== 'baas_trial' ||
      env.EnableOverrun !== false ||
      env.IsAutoRenew !== false ||
      env.Status !== 'NORMAL' ||
      env.EnvStatus !== 'NORMAL'
    )
      throw Object.assign(Error('Free trial unavailable'), { status: 409 })
  }
  return { run, checkTrial }
}
