import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from 'node:crypto'
import { maxBytes } from '../../studio/src/gift-wire.js'

// The public URL contains only the random receipt ID. Object names and keys
// have independent derivation labels. The storage provider sees ciphertext.
const tagSize = 16
const ivSize = 12
const version = 1
const overhead = 1 + ivSize + tagSize
export const maxObjectBytes = maxBytes + 40 + overhead

export function envelope(secret) {
  if (!/^[0-9a-f]{64}$/.test(secret)) throw Error('Missing delivery key')
  const derive = (label, id) => {
    if (!/^[0-9a-f]{32}$/.test(id)) throw Error('Invalid receipt ID')
    return createHmac('sha256', Buffer.from(secret, 'hex'))
      .update('florafold/v1/' + label + '/' + id)
      .digest()
  }
  return {
    name: (id) => 'letter-' + derive('object', id).toString('hex') + '.bin',
    seal(id, record) {
      if (record.length < 44 || record.length + overhead > maxObjectBytes)
        throw Error('Invalid record size')
      const nonce = randomBytes(ivSize)
      const cipher = createCipheriv('aes-256-gcm', derive('key', id), nonce)
      return Buffer.concat([
        Buffer.from([version]),
        nonce,
        cipher.update(record),
        cipher.final(),
        cipher.getAuthTag(),
      ])
    },
    open(id, object) {
      if (
        object[0] !== version ||
        object.length < overhead + 44 ||
        object.length > maxObjectBytes
      )
        throw Error('Invalid envelope')
      const decipher = createDecipheriv(
        'aes-256-gcm',
        derive('key', id),
        object.subarray(1, 1 + ivSize),
      )
      decipher.setAuthTag(object.subarray(-tagSize))
      return Buffer.concat([
        decipher.update(object.subarray(1 + ivSize, -tagSize)),
        decipher.final(),
      ])
    },
  }
}

export function staticOrigin(url) {
  if (
    typeof url !== 'string' ||
    !/^https:\/\/[a-z0-9-]+\.tcloudbaseapp\.com$/.test(url)
  )
    throw Error('Invalid CloudBase storage domain')
  return url
}

// Neither an upstream transport error nor a corrupt object means "revoked".
export async function readObject(origin, name, request = fetch) {
  const response = await request(staticOrigin(origin) + '/' + name, {
    signal: AbortSignal.timeout(15000),
    redirect: 'error',
    cache: 'no-store',
    headers: { 'Cache-Control': 'no-cache' },
  })
  if (response.status === 404 || response.status === 410) {
    await response.body?.cancel()
    return null
  }
  if (
    response.status !== 200 ||
    Number(response.headers.get('content-length')) > maxObjectBytes
  ) {
    await response.body?.cancel()
    throw Error('Storage response failed')
  }
  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > maxObjectBytes) throw Error('Oversized object')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
