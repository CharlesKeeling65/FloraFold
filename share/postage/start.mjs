import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { office, rpcClient } from './office.mjs'
const env = process.env
const serve = office({
  master: env.FF_STAMP_SECRET,
  tickets: env.FF_STAMP_HASHES.split(','),
  ends: Number(env.FF_STAMP_END),
  html: readFileSync('reader.html', 'utf8'),
  execute: rpcClient({
    envId: env.FF_TRIAL_ENV,
    key: env.FF_PUBLISHABLE,
    rpc: env.FF_RPC_SECRET,
  }),
})
createServer({ requestTimeout: 22000, headersTimeout: 8000 }, serve).listen(
  9000,
  '0.0.0.0',
)
