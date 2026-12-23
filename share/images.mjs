// The request handler limits bytes. Here we validate the static Canvas export
// formats and dimensions without allocating pixels or decoding entropy data.
function check(ok) {
  if (!ok) throw new Error('Invalid image layer')
}

function icc(b) {
  // Canvas colour profiles fit in a single APP2 or ICCP chunk.
  check(b.length >= 132 && b.length <= 65519)
  check(
    b.readUInt32BE() === b.length && b.toString('latin1', 36, 40) === 'acsp',
  )
  const count = b.readUInt32BE(128)
  check(count > 0 && count <= 128 && 132 + 12 * count <= b.length)
  for (let i = 0; i < count; i++) {
    const offset = b.readUInt32BE(136 + i * 12)
    const size = b.readUInt32BE(140 + i * 12)
    check(offset >= 132 + 12 * count && size > 0 && offset + size <= b.length)
  }
}

// RFC 9649. Read in reconstruction order so duplicated frames, metadata,
// animation and trailing bytes cannot be mistaken for a single still image.
function webp(b, width, height) {
  check(
    b.toString('latin1', 0, 4) === 'RIFF' && b.readUInt32LE(4) + 8 === b.length,
  )
  check(b.toString('latin1', 8, 12) === 'WEBP')
  let p = 12
  const type = () => b.toString('latin1', p, p + 4)
  function chunk(name) {
    check(type() === name && p + 8 <= b.length)
    const n = b.readUInt32LE(p + 4)
    const start = p + 8
    p = start + n + (n & 1)
    check(n > 0 && p <= b.length && (!(n & 1) || b[p - 1] === 0))
    return b.subarray(start, start + n)
  }

  let flags = 0
  if (type() === 'VP8X') {
    const x = chunk('VP8X')
    check(x.length === 10 && !(x.readUInt32LE() & ~0x30))
    check(x.readUIntLE(4, 3) + 1 === width && x.readUIntLE(7, 3) + 1 === height)
    flags = x[0]
    if (flags & 0x20) icc(chunk('ICCP'))
  }
  if (type() === 'VP8L') {
    const frame = chunk('VP8L')
    check(frame.length > 5 && frame[0] === 0x2f)
    const fields = frame.readUInt32LE(1)
    check(fields >>> 29 === 0 && (fields & 0x3fff) + 1 === width)
    check(((fields >>> 14) & 0x3fff) + 1 === height)
  } else {
    if (flags & 0x10) {
      const a = chunk('ALPH')
      check(a.length > 1 && (a[0] & 0xe2) === 0)
      if (!(a[0] & 1)) check(a.length === 1 + width * height)
    }
    const frame = chunk('VP8 ')
    check(frame.length > 10 && frame.readUIntBE(3, 3) === 0x9d012a)
    const tag = frame.readUIntLE(0, 3)
    const first = tag >>> 5
    check((tag & 0x19) === 0x10 && first > 0 && first + 10 < frame.length)
    check(frame.readUInt16LE(6) === width && frame.readUInt16LE(8) === height)
  }
  check(p === b.length)
}

// ITU-T T.81 Annex B. Only baseline and progressive Huffman-coded images.
function jpeg(b, width, height) {
  check(b.length >= 4 && b.readUInt16BE() === 0xffd8)
  let p = 2,
    jfif = false,
    profile = false,
    components = 0,
    progressive = false
  let quant = false,
    huffman = false,
    scans = 0,
    restart = false
  for (let segments = 0; segments < 128; segments++) {
    check(b[p++] === 0xff)
    while (b[p] === 0xff) p++
    const marker = b[p++]
    if (marker === 0xd9) {
      check(scans > 0 && p === b.length)
      return
    }
    check(p + 2 <= b.length)
    const n = b.readUInt16BE(p)
    check(n > 2 && p + n <= b.length)
    const data = b.subarray(p + 2, p + n)
    p += n
    if (marker === 0xe0) {
      check(!jfif && !components && data.length === 14)
      check(
        data.toString('latin1', 0, 5) === 'JFIF\0' &&
          data.readUInt16BE(12) === 0,
      )
      jfif = true
    } else if (marker === 0xe2) {
      check(
        !profile &&
          !components &&
          data.toString('latin1', 0, 12) === 'ICC_PROFILE\0',
      )
      check(data[12] === 1 && data[13] === 1)
      icc(data.subarray(14))
      profile = true
    } else if (marker === 0xc0 || marker === 0xc2) {
      check(!components && data[0] === 8 && [1, 3].includes(data[5]))
      components = data[5]
      progressive = marker === 0xc2
      check(data.length === 6 + 3 * components)
      check(data.readUInt16BE(1) === height && data.readUInt16BE(3) === width)
    } else if (marker === 0xdb) {
      check(data.length % 65 === 0 && data.length <= 260)
      quant = true
    } else if (marker === 0xc4) {
      let pos = 0
      while (pos < data.length) {
        check(pos + 17 <= data.length && !(data[pos++] & ~0x13))
        let symbols = 0
        for (let i = 0; i < 16; i++) symbols += data[pos++]
        pos += symbols
        check(symbols > 0 && symbols <= 256 && pos <= data.length)
      }
      huffman = true
    } else if (marker === 0xdd) {
      check(data.length === 2)
      restart = data.readUInt16BE() !== 0
    } else if (marker === 0xda) {
      check(quant && huffman && data[0] > 0 && data[0] <= components)
      check(
        data.length === 4 + 2 * data[0] &&
          ++scans <= (progressive ? 32 : components),
      )
      const start = p
      // Stuffed FF00 and restart markers remain within a scan.
      while (p < b.length) {
        if (b[p] !== 0xff) p++
        else if (
          b[p + 1] === 0 ||
          (restart && b[p + 1] >= 0xd0 && b[p + 1] <= 0xd7)
        )
          p += 2
        else break
      }
      check(p > start)
    } else check(false)
  }
  check(false)
}

export function checkLayer(bytes, width, height, codec) {
  check(Buffer.isBuffer(bytes) && width > 0 && height > 0)
  if (codec === 'webp') return webp(bytes, width, height)
  if (codec === 'jpeg') return jpeg(bytes, width, height)
  check(false)
}
