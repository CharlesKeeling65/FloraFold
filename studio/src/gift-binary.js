import { header, layout, maxBytes, transparent } from './gift-wire.js'

// Browsers without a WebP encoder can still send translucent paper and
// flowers. Place the alpha mask under the RGB print in a single JPEG.
function masked(source) {
  const { width, height } = source
  const out = document.createElement('canvas')
  out.width = width
  out.height = height * 2
  const g = out.getContext('2d')
  g.drawImage(source, 0, 0)
  const mask = g.getImageData(0, 0, width, height)
  const pixels = mask.data
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = pixels[i + 1] = pixels[i + 2] = pixels[i + 3]
    pixels[i + 3] = 255
  }
  g.putImageData(mask, 0, height)
  return out
}

const asBlob = (c, codec, q) =>
  new Promise((resolve, reject) =>
    c.toBlob(
      (b) =>
        b?.type === 'image/' + codec
          ? resolve(b)
          : reject(Error('无法编码花信，请保存双面图。')),
      'image/' + codec,
      q,
    ),
  )
const quality = {
  front: 0.83,
  back: 0.88,
  frontFoil: 0.72,
  backFoil: 0.72,
  flowers: 0.95,
  wax: 0.92,
}
export async function encodeGift(card, limit = maxBytes) {
  const test = document.createElement('canvas')
  test.width = test.height = 1
  const codec = test.toDataURL('image/webp').startsWith('data:image/webp')
    ? 'webp'
    : 'jpeg'
  const wrap = !!card.wrap
  const { desk, power, frontText, backText } = card
  for (const delta of [0, 0.12, 0.24, 0.36]) {
    const parts = []
    for (const name of layout(wrap)) {
      const c = card[name] || card.wrap[name]
      const source = codec === 'jpeg' && transparent(name) ? masked(c) : c
      parts.push(await asBlob(source, codec, (quality[name] ?? 0.8) - delta))
    }
    const info = header({
      v: 1,
      codec,
      wrap,
      desk,
      power,
      frontText,
      backText,
      sizes: parts.map((b) => b.size),
    })
    const file = new Blob([info, ...parts], {
      type: 'application/octet-stream',
    })
    if (file.size <= Math.min(limit, maxBytes)) return file
  }
  throw Error('花信过大，请简化卡面或改用离线文件。')
}
