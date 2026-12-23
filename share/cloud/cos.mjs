// Server only. A request-scoped client avoids retaining a previous SCF role token.
const limit = 3 * 1024 * 1024

function failure(code = 'STORAGE_ERROR') {
  // Never forward an SDK error: it can include signed headers and object paths.
  return Object.assign(new Error(code), { code })
}

async function createClient(env) {
  const {
    TENCENTCLOUD_SECRETID: SecretId,
    TENCENTCLOUD_SECRETKEY: SecretKey,
    TENCENTCLOUD_SESSIONTOKEN: SecurityToken,
  } = env
  if (
    ![SecretId, SecretKey, SecurityToken].every(
      (s) => typeof s === 'string' && s.length && !/[\s,]/.test(s),
    )
  )
    throw failure('STORAGE_CONFIG')

  try {
    const { default: COS } = await import('cos-nodejs-sdk-v5')
    return new COS({
      SecretId,
      SecretKey,
      SecurityToken,
      Protocol: 'https:',
      StrictSsl: true,
      FollowRedirect: false,
      AutoSwitchHost: false,
      Timeout: 8000,
    })
  } catch {
    throw failure('STORAGE_CONFIG')
  }
}

export async function createCosStore(env = process.env, client = undefined) {
  const Bucket = env.COS_BUCKET
  const Region = env.COS_REGION || env.TENCENTCLOUD_REGION
  if (
    typeof Bucket !== 'string' ||
    Bucket.length > 63 ||
    !/^[a-z0-9][a-z0-9-]*-\d+$/.test(Bucket) ||
    typeof Region !== 'string' ||
    Region.length > 48 ||
    !/^[a-z]{2}(-[a-z0-9]+)+$/.test(Region)
  ) {
    throw failure('STORAGE_CONFIG')
  }
  const sdk = client ?? (await createClient(env))
  async function request(method, id, options) {
    if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) {
      throw failure('INVALID_ID')
    }
    try {
      const result = await sdk[method]({
        Bucket,
        Region,
        Key: 'gifts/v1/' + (id[0] < '8' ? '7d/' : '30d/') + id + '.bin',
        ...options,
      })
      if (result?.statusCode >= 300) throw result
      return result
    } catch (err) {
      const code = err?.code || err?.error?.Code
      if (
        method !== 'putObject' &&
        err?.statusCode === 404 &&
        (!code || code === 'NoSuchKey')
      )
        return null
      if (
        method === 'putObject' &&
        err?.statusCode === 409 &&
        (!code || code === 'FileAlreadyExists')
      )
        throw failure('EXISTS')
      throw failure()
    }
  }

  return {
    async put(id, buffer) {
      if (!Buffer.isBuffer(buffer) || !buffer.length || buffer.length > limit) {
        throw failure('INVALID_OBJECT')
      }
      await request('putObject', id, {
        Body: buffer,
        ContentType: 'application/octet-stream',
        CacheControl: 'private, no-store',
        ACL: 'private',
        Headers: { 'x-cos-forbid-overwrite': 'true' },
      })
    },
    async get(id) {
      // The range end is inclusive. One extra byte detects oversized content.
      const result = await request('getObject', id, {
        Range: 'bytes=0-' + limit,
      })
      if (result === null) return null
      const body = result?.Body
      if (!Buffer.isBuffer(body) || !body.length || body.length > limit)
        throw failure()
      const range = result.headers?.['content-range']
      if (
        (range || result.statusCode === 206) &&
        range !== 'bytes 0-' + (body.length - 1) + '/' + body.length
      ) {
        throw failure()
      }
      return body
    },
    async remove(id) {
      await request('deleteObject', id)
    },
  }
}
