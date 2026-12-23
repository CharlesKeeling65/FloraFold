import { createServer } from 'node:http'
import { secureViewer } from './viewer.mjs'
import { readFile } from 'node:fs/promises'
import { makeService } from './service.mjs'
import { createCosStore } from './cloud/cos.mjs'
import { diskStore } from './disk.mjs'

export async function createApp({
  studioOrigin,
  publicOrigin,
  scf = false,
  env = process.env,
  viewerPath,
  folder,
  open = false,
  code,
}) {
  const viewer = secureViewer(await readFile(viewerPath, 'utf8'))
  let storeFor
  if (scf) {
    // Only the SCF Web function runtime may supply these reserved headers.
    storeFor = (req) =>
      createCosStore({
        COS_BUCKET: env.COS_BUCKET,
        COS_REGION: env.COS_REGION,
        TENCENTCLOUD_SECRETID: req.headers['x-scf-secret-id'],
        TENCENTCLOUD_SECRETKEY: req.headers['x-scf-secret-key'],
        TENCENTCLOUD_SESSIONTOKEN: req.headers['x-scf-session-token'],
      })
  } else if (folder) {
    const disk = await diskStore(folder)
    await disk.sweep()
    setInterval(
      () => disk.sweep().catch(() => console.error('Storage cleanup failed')),
      3600000,
    ).unref()
    storeFor = () => disk
  } else storeFor = () => createCosStore(env)
  return makeService({
    studioOrigin,
    publicOrigin,
    viewer,
    storeFor,
    open,
    code,
  })
}

function httpsOrigin(value) {
  const url = new URL(value)
  if (url.origin !== value || url.protocol !== 'https:')
    throw Error('Set the HTTPS origin without a path')
  return url.origin
}
export async function start(env = process.env) {
  const scf = env.SCF_WEB === '1'
  const app = await createApp({
    studioOrigin: httpsOrigin(env.STUDIO_ORIGIN),
    publicOrigin: httpsOrigin(env.PUBLIC_ORIGIN),
    scf,
    env,
    viewerPath: new URL('./reader.html', import.meta.url),
    folder: scf ? undefined : env.GIFT_FOLDER,
    open: env.ALLOW_PUBLIC_PUBLISH === '1',
    code: env.GIFT_CODE,
  })
  createServer(
    { requestTimeout: 30000, headersTimeout: 12000 },
    async (req, res) => {
      if (!(await app(req, res))) res.writeHead(404).end()
    },
  ).listen(scf ? 9000 : Number(env.PORT || 4187), scf ? '0.0.0.0' : '127.0.0.1')
}
