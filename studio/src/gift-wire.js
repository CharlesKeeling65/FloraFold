// One bounded binary object. The pocket and seal arrive before the prints.
// The length-prefixed header is plain data, shared by sender, server and viewer.
export const maxBytes = 3 * 1024 * 1024 - 512
export const coverKeys = ['pocket', 'flap', 'wax', 'liner']
export const printKeys = ['front', 'flowers', 'back', 'frontFoil', 'backFoil']
export function layout(wrapped) {
  return wrapped ? [...coverKeys, ...printKeys] : printKeys
}
export function dimensions(key) {
  if (key === 'wax') return [320, 320]
  if (key === 'pocket') return [900, 1350]
  if (key === 'flap' || key === 'liner') return [900, 610]
  return [1200, 1800]
}
export function transparent(key) {
  return key === 'flowers' || coverKeys.includes(key)
}
export function header(data) {
  const body = new TextEncoder().encode(JSON.stringify(data))
  const bytes = new Uint8Array(body.length + 4)
  new DataView(bytes.buffer).setUint32(0, body.length)
  bytes.set(body, 4)
  return bytes
}
function expect(ok) {
  if (!ok) throw Error('Invalid flower letter')
}
export function readHeader(bytes) {
  if (bytes.byteLength < 4) return null
  const start = new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0) + 4
  expect(start >= 6 && start <= 4096)
  if (bytes.byteLength < start) return null
  const m = JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(4, start)),
  )
  expect(
    m &&
      Object.keys(m).sort().join() ===
        'backText,codec,desk,frontText,power,sizes,v,wrap',
  )
  expect(
    m.v === 1 &&
      typeof m.wrap === 'boolean' &&
      ['webp', 'jpeg'].includes(m.codec),
  )
  expect(typeof m.desk === 'string' && /^#[a-f0-9]{6}$/i.test(m.desk))
  expect(Number.isFinite(m.power) && m.power >= 0 && m.power <= 1)
  for (const [s, max] of [
    [m.frontText, 16],
    [m.backText, 140],
  ]) {
    expect(
      typeof s === 'string' &&
        s.length <= max &&
        !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s),
    )
  }
  const keys = layout(m.wrap)
  expect(Array.isArray(m.sizes) && m.sizes.length === keys.length)
  let total = start
  const layers = keys.map((name, i) => {
    const size = m.sizes[i],
      offset = total
    expect(Number.isSafeInteger(size) && size > 0 && size <= maxBytes)
    total += size
    expect(total <= maxBytes)
    return { name, offset, end: total }
  })
  return { meta: m, layers, total }
}
