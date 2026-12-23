import QRCode from '../vendor/qr/index.js'
import level from '../vendor/qr/QRErrorCorrectLevel.js'

// Encode the same ASCII URL as the copy button. No external QR service.
export function drawLetterCode(canvas, address) {
  const code = new QRCode(0, level.M)
  code.addData(new URL(address).href)
  code.make()
  const modules = code.getModuleCount()
  const margin = 4
  const step = 14
  const size = (modules + 2 * margin) * step
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = '#102c37'
  for (let y = 0; y < modules; y++) {
    for (let x = 0; x < modules; x++) {
      if (code.isDark(y, x))
        ctx.fillRect((margin + x) * step, (margin + y) * step, step, step)
    }
  }
}
