// A framed, bounded format. Decrypt one project or portrait at a time.
// No ZIP expansion, executable content, public artwork titles or password hints.
export const fileLimit = 128 * 1024 * 1024
export const maxFrames = 100001
const frameLimit = 2 * 1024 * 1024
const encode = new TextEncoder()
const decode = new TextDecoder('utf-8', { fatal: true })
const magic = encode.encode('FloraFoldLibrary/1\n')
const headSize = magic.length + 1 + 16 + 8 + 4
const tagBytes = 16
// Reserve each frame's length field and authentication tag when planning a
// merge. Even a plaintext input must be exportable with the default password.
export const encryptedBytes = (payload, count) =>
  headSize + payload + count * (4 + tagBytes)
const invalid =
  '无法识别这份整库备份。请确认文件完整，或在新版 FloraFold 中打开。'
const damaged = '文件不完整或校验未通过，本机内容没有改变。'
const tooLarge = '这份备份超过本版的 128 MiB 或记录上限，未生成不完整的副本。'
const secureOnly =
  '此环境暂不支持加密备份。请在 HTTPS、主屏幕工作室或支持加密的设备上打开。'
export const hasEncryption = () => !!globalThis.crypto?.subtle

export function ensure(ok, message = damaged) {
  if (!ok) throw Error(message)
}
function word(value) {
  const bytes = new Uint8Array(4)
  new DataView(bytes.buffer).setUint32(0, value)
  return bytes
}
function integer(bytes, start = 0) {
  return new DataView(bytes.buffer, bytes.byteOffset + start, 4).getUint32(0)
}
// CRC-32 detects accidental damage in an explicitly unencrypted archive.
// It provides neither authentication nor confidentiality.
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0)
  return n
})
function checksum(head, index, payload) {
  let c = 0xffffffff
  for (const data of [head, word(index), payload])
    for (let i = 0; i < data.length; i++)
      c = table[(c ^ data[i]) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

async function derive(head, password, use) {
  ensure(hasEncryption(), secureOnly)
  ensure(
    typeof password === 'string' &&
      password.length > 0 &&
      password.length <= 256,
    '请输入备份密码。',
  )
  const raw = encode.encode(password.normalize('NFC'))
  try {
    const secret = await crypto.subtle.importKey('raw', raw, 'PBKDF2', false, [
      'deriveKey',
    ])
    return await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        iterations: 600000,
        salt: head.subarray(magic.length + 1, magic.length + 17),
      },
      secret,
      { name: 'AES-GCM', length: 256 },
      false,
      [use],
    )
  } finally {
    raw.fill(0)
  }
}
// A fresh salt per file. The last four bytes are a unique, ordered frame
// counter under this key. The header, including frame count, is authenticated.
function algorithm(head, index) {
  const iv = new Uint8Array(12)
  iv.set(head.subarray(head.length - 12, head.length - 4))
  iv.set(word(index), 8)
  return { name: 'AES-GCM', iv, tagLength: tagBytes * 8, additionalData: head }
}
function stop(signal) {
  if (signal?.aborted) throw new DOMException('操作已取消', 'AbortError')
}
async function progress(options, index, count) {
  stop(options.signal)
  if (index % 12 === 0 || index === count) {
    options.progress?.(index, count)
    await new Promise((resolve) => setTimeout(resolve, 0))
    stop(options.signal)
  }
}

export async function packageRecords(
  records,
  count,
  { password, ...options } = {},
) {
  ensure(Number.isInteger(count) && count > 0 && count <= maxFrames, tooLarge)
  // Never silently downgrade when a key or a secure context is missing.
  ensure(
    password === null ||
      (typeof password === 'string' && password.trim().length >= 8),
    '密码至少 8 位。',
  )
  const head = crypto.getRandomValues(new Uint8Array(headSize))
  head.set(magic)
  head[magic.length] = password === null ? 0 : 1
  head.set(word(count), headSize - 4)
  const key = password === null ? null : await derive(head, password, 'encrypt')
  const parts = [head]
  let bytes = headSize
  let index = 0
  for (const record of records) {
    await progress(options, index, count)
    const raw = encode.encode(JSON.stringify(record))
    ensure(index < count && raw.length > 0 && raw.length <= frameLimit)
    const body = key
      ? new Uint8Array(
          await crypto.subtle.encrypt(algorithm(head, index), key, raw),
        )
      : raw
    bytes += body.length + (key ? 4 : 8)
    ensure(bytes <= fileLimit, tooLarge)
    parts.push(word(body.length))
    if (!key) parts.push(word(checksum(head, index, body)))
    // Let the browser spool completed frames rather than retaining all
    // intermediate JS arrays and a second, monolithic copy of the whole file.
    parts.push(new Blob([body]))
    index++
  }
  ensure(index === count)
  await progress(options, index, count)
  return new Blob(parts, { type: 'application/octet-stream' })
}

async function chunk(file, pos, size) {
  ensure(pos + size <= file.size)
  const value = new Uint8Array(await file.slice(pos, pos + size).arrayBuffer())
  ensure(value.length === size)
  return value
}
export async function inspectFile(file) {
  ensure(file && file.size >= headSize, invalid)
  ensure(file.size <= fileLimit, '备份文件超过 128 MiB，未读取。')
  const head = await chunk(file, 0, headSize)
  ensure(
    magic.every((n, i) => n === head[i]),
    invalid,
  )
  const mode = head[magic.length]
  const count = integer(head, headSize - 4)
  ensure(
    (mode === 0 || mode === 1) &&
      count > 0 &&
      count <= maxFrames &&
      count <= (file.size - headSize) / (mode ? 21 : 9),
    invalid,
  )
  return { head, encrypted: !!mode, count }
}
export async function unpackRecords(
  file,
  accept,
  { password, ...options } = {},
) {
  const { head, encrypted, count } = await inspectFile(file)
  const key = encrypted ? await derive(head, password, 'decrypt') : null
  let pos = headSize
  for (let index = 0; index < count; index++) {
    await progress(options, index, count)
    const info = await chunk(file, pos, key ? 4 : 8)
    pos += info.length
    const length = integer(info)
    ensure(
      length > (key ? tagBytes : 0) &&
        length <= frameLimit + (key ? tagBytes : 0),
    )
    let body = await chunk(file, pos, length)
    pos += length
    if (key) {
      try {
        body = new Uint8Array(
          await crypto.subtle.decrypt(algorithm(head, index), key, body),
        )
      } catch {
        throw Error(
          index === 0 ? '密码不正确或文件已损坏。本机内容没有改变。' : damaged,
        )
      }
    } else ensure(integer(info, 4) === checksum(head, index, body))
    let value
    try {
      value = JSON.parse(decode.decode(body))
    } catch {
      throw Error(damaged)
    }
    accept(value, index, count)
  }
  ensure(pos === file.size)
  await progress(options, count, count)
}
