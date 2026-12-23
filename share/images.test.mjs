import test from 'node:test'
import assert from 'node:assert/strict'
import { checkLayer } from './images.mjs'

const cat = (...parts) => Buffer.concat(parts.map((p) => Buffer.from(p)))
// Small, independent single-pixel bitstreams. No files or browser required.
const vp8 = Buffer.from('3001009d012a010001000ec0fe25a400037000000000', 'hex')
const vp8l = Buffer.from('2f0000000007d0fffef7bfff8188e87f00', 'hex')
function chunk(name, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32LE(data.length)
  return cat(name, len, data, Buffer.alloc(data.length & 1))
}
function webp(...chunks) {
  const bytes = cat('RIFF', [0, 0, 0, 0], 'WEBP', ...chunks)
  bytes.writeUInt32LE(bytes.length - 8, 4)
  return bytes
}
const vp8x = (flags = 0) => chunk('VP8X', cat([flags], Buffer.alloc(9)))
// Structural test fixture for a single bounded tag.
const profile = Buffer.alloc(152)
profile.writeUInt32BE(profile.length)
profile.write('acsp', 36)
profile.writeUInt32BE(1, 128)
profile.write('desc', 132)
profile.writeUInt32BE(144, 136)
profile.writeUInt32BE(8, 140)
const opaque = chunk('VP8 ', vp8),
  lossless = chunk('VP8L', vp8l)
const alpha = chunk('ALPH', [0, 240])
const extended = webp(vp8x(0x30), chunk('ICCP', profile), alpha, opaque)
const rejects = (bytes, codec = 'webp') =>
  assert.throws(() => checkLayer(bytes, 1, 1, codec))

test('single-frame WebP with and without extended alpha and profile', () => {
  for (const image of [
    webp(opaque),
    webp(lossless),
    webp(vp8x(), lossless),
    extended,
  ]) {
    checkLayer(image, 1, 1, 'webp')
    assert.throws(() => checkLayer(image, 1, 2, 'webp'))
    rejects(image, 'jpeg')
    rejects(image, 'png')
  }
})

test('reject spoofed sizes, animation, metadata, duplicate frames and invalid chunk lengths', () => {
  for (const raw of [vp8, vp8l]) {
    const changed = Buffer.from(raw)
    changed[raw === vp8 ? 6 : 1]++
    rejects(webp(vp8x(), chunk(raw === vp8 ? 'VP8 ' : 'VP8L', changed)))
  }
  for (const flags of [0x02, 0x04, 0x08, 0x10, 0x20, 0x80])
    rejects(webp(vp8x(flags), opaque))
  for (const name of ['ANIM', 'ANMF', 'XMP ', 'EXIF'])
    rejects(webp(vp8x(), opaque, chunk(name, [0])))
  for (const chunks of [
    [opaque, lossless],
    [alpha, opaque],
    [vp8x(0x10), alpha, lossless],
    [vp8x()],
  ])
    rejects(webp(...chunks))
  const badProfile = Buffer.from(extended)
  badProfile.writeUInt32BE(0xffffffff, badProfile.indexOf('desc') + 4)
  rejects(badProfile)
  const badSize = Buffer.from(extended)
  badSize.writeUInt32LE(0xffffffff, 16)
  rejects(badSize)
  const badPad = webp(lossless)
  badPad[badPad.length - 1] = 1
  rejects(badPad)
})

const segment = (marker, data) =>
  cat([255, marker, (data.length + 2) >> 8, (data.length + 2) & 255], data)
const start = [255, 216],
  end = [255, 217]
const jfif = segment(224, cat('JFIF\0', [1, 1, 0, 0, 1, 0, 1, 0, 0]))
const icc = segment(226, cat('ICC_PROFILE\0', [1, 1], profile))
const dqt = segment(219, cat([0], Buffer.alloc(64, 1)))
const frame = (marker) => segment(marker, [8, 0, 1, 0, 1, 1, 1, 17, 0])
const huffman = (type) => cat([type, 1], Buffer.alloc(16))
const dht = segment(196, cat(huffman(0), huffman(16)))
const scan = (lo, hi) => segment(218, [1, 1, 0, lo, hi, 0])
const gray = cat(dqt, frame(192), dht, scan(0, 63), [63])
const baseline = cat(start, jfif, icc, gray, end)
const progressive = cat(
  start,
  dqt,
  frame(194),
  dht,
  scan(0, 0),
  [127],
  scan(1, 63),
  [127],
  end,
)

test('baseline JFIF with ICC, progressive scans and escaped FF', () => {
  for (const bytes of [
    baseline,
    progressive,
    cat(start, gray, [255, 0], end),
  ]) {
    checkLayer(bytes, 1, 1, 'jpeg')
    assert.throws(() => checkLayer(bytes, 1, 2, 'jpeg'))
    rejects(bytes)
  }
})
test('reject other JPEG markers, metadata, missing scans, extra images or excessive segments', () => {
  for (const bad of [
    segment(225, 'Exif'),
    segment(254, 'note'),
    segment(226, 'XMP'),
    frame(192),
    cat(jfif, jfif),
    cat(icc, icc),
    [255, 219, 0, 0],
  ]) {
    rejects(cat(start, bad, gray, end), 'jpeg')
  }
  rejects(cat(start, dqt, frame(192), dht, end), 'jpeg')
  rejects(cat(baseline, baseline), 'jpeg')
  rejects(cat(start, ...Array(129).fill(dqt), gray, end), 'jpeg')
  rejects(cat(start, gray, segment(225, 'Exif'), end), 'jpeg')
})

test('every truncated prefix is rejected', () => {
  for (const [bytes, codec] of [
    [baseline, 'jpeg'],
    [progressive, 'jpeg'],
    [extended, 'webp'],
  ]) {
    for (let i = 0; i < bytes.length; i++) rejects(bytes.subarray(0, i), codec)
  }
})
