export const glyphs = {
  envelope: 'M2 5h20v14H2ZM2 5l10 8 10-8M2 19l7-8m6 0 7 8',
  flip: 'M3 10c0-3 4-5 9-5s9 2 9 5-4 5-9 5H5m4-4-4 4 4 4',
  play: 'M7 5l11 7-11 7z',
  back: 'M15 5l-7 7 7 7',
  close: 'M5 5l14 14M5 19 19 5',
  share: 'M12 3v12M7.5 7.5 12 3l4.5 4.5M5 11H3v10h18V11h-2',
  save: 'M12 3v13M7 11l5 5 5-5M4 17v4h16v-4',
  eye: 'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  image: 'M3 4h18v16H3zM3 16l6-6 6 6 3-3 3 3M16 8h.01',
  film: 'M3 5h18v14H3zM9 5v14M15 5v14M3 10h6M3 14h6M15 10h6M15 14h6',
  card: 'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM12 6q0 6 5 6-5 0-5 6 0-6-5-6 5 0 5-6',
}
export const icon = (k) =>
  '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  glyphs[k] +
  '"/></svg>'
export const stageMarkup = `
<div class="fg-view">
 <div class="fg-space">
 <div class="fg-stage" tabindex="0" role="button" aria-label="花信，轻点翻面">
   <canvas class="fg-still" hidden></canvas><canvas class="fg-gl"></canvas><canvas class="fg-envelope" hidden></canvas>
 </div>
 </div>
 <div class="fg-controls">
   <div class="fg-buttons">
     <button data-flip>${icon('flip')}<span>读寄语</span></button>
     <button data-reseal hidden>${icon('envelope')}<span>重封</span></button>
     <button data-play>${icon('play')}<span>暂停</span></button>
   </div>
   <div class="fg-guide" aria-live="polite">正在装入花信…</div>
 </div>
</div>`
export const stageStyle = `
*{box-sizing:border-box}
[hidden]{display:none!important}
button,input,textarea,select{font:inherit;color:inherit}
button{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;border:0;background:transparent;padding:9px 13px;border-radius:11px}
button:focus-visible,.fg-stage:focus-visible{outline:3px solid #6bb8ff;outline-offset:2px}
button:disabled{opacity:.48;cursor:default}
.fg-view{position:relative;isolation:isolate;display:grid;grid-template-rows:1fr auto;min-height:0;min-width:0;overflow:hidden;background:radial-gradient(ellipse 78% 80% at 42% 28%,#fff3,transparent),linear-gradient(135deg,#08091624,transparent 50%,#060a17a1),var(--desk,#374761);color:#fff}
.fg-view:before,.fg-view:after{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none}
.fg-view:before{background:linear-gradient(123deg,transparent 9%,#fff1 16%,transparent 22%,#ffeacf14 43%,transparent 49%,#05051114 51%,transparent 68%);filter:blur(9px)}
.fg-view:after{background:radial-gradient(ellipse farthest-side at 50% 54%,transparent 57%,#08081742);opacity:.84}
.fg-space{container-type:size;min-height:0;min-width:0;display:grid;place-items:center}
.fg-stage{position:relative;width:min(94vw,54vh);width:min(99cqw,66.4cqh);aspect-ratio:2/3;touch-action:none;user-select:none;cursor:grab;-webkit-tap-highlight-color:transparent;outline-offset:-5px}
.fg-stage:active{cursor:grabbing}
.fg-stage[data-mail]{cursor:pointer}
.fg-stage[data-mail] .fg-still,.fg-stage[data-mail] .fg-gl{visibility:hidden}
@media(max-width:380px){.fg-buttons button{padding-inline:8px!important;min-width:0!important}}
.fg-stage canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;filter:drop-shadow(0 14px 17px #02061155) drop-shadow(0 3px 3px #0809183d)}
.fg-stage .fg-still{inset:6.3%;width:87.4%;height:87.4%;border-radius:3.3%/2.2%}
.fg-controls{text-align:center;padding:0 8px max(20px,env(safe-area-inset-bottom))}
.fg-buttons{border-radius:50px;display:inline-flex;padding:3px;background:#080a1842;border:1px solid #fff3;gap:3px}
.fg-buttons button{min-width:94px;height:38px;border-radius:40px;color:#fff;font-weight:500;font-size:14px}
.fg-buttons button:hover{background:#ffffff20}
.fg-guide{font-size:12px;margin-top:10px;letter-spacing:.09em;color:#f7f7fd;text-shadow:0 1px 4px #0007}
@media(max-height:560px){.fg-guide{display:none}.fg-controls{padding-bottom:6px}}
`
export function safeJSON(data) {
  return JSON.stringify(data)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
}
// Used verbatim by the single-file viewer and the local gallery.
export async function decodeLetter(data) {
  const load = async (source, key) => {
    const img = new Image()
    img.src = source[key]
    await img.decode()
    source[key] = img
  }
  const pending = ['front', 'back', 'frontFoil', 'backFoil', 'flowers'].map(
    (k) => load(data, k),
  )
  if (data.wrap)
    pending.push(
      ...['pocket', 'flap', 'liner', 'wax'].map((k) => load(data.wrap, k)),
    )
  await Promise.all(pending)
}
// Package only flattened paper, subject, ink masks and accessible copy.
// No studio state, mesh data, input files, or external code is needed.
export function giftHTML(card) {
  const encoded = {
    desk: card.desk,
    power: card.power,
    frontText: card.frontText,
    backText: card.backText,
  }
  // Preserve petal detail. The foil masks carry intensity, not printed text.
  const quality = {
    front: 0.83,
    back: 0.884,
    frontFoil: 0.76,
    backFoil: 0.76,
    flowers: 0.975,
  }
  for (const k of Object.keys(quality)) {
    encoded[k] = card[k].toDataURL('image/webp', quality[k])
  }
  if (card.wrap) {
    encoded.wrap = {}
    for (const k of ['pocket', 'flap', 'liner', 'wax']) {
      encoded.wrap[k] = card.wrap[k].toDataURL(
        'image/webp',
        k === 'wax' ? 0.94 : 0.805,
      )
    }
  }
  const player = document.getElementById('fg-player').textContent
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>花信 · FloraFold</title><style>
body{margin:0;font:15px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;background:#15243a}
.fg-view{height:100vh;height:100dvh}
${stageStyle}</style></head><body>${stageMarkup}
<script type="application/json" id="gift">${safeJSON(encoded)}</script>
<script>${player}
;(async()=>{
const data=JSON.parse(document.getElementById('gift').textContent)
document.body.style.setProperty('--desk',data.desk)
await (${decodeLetter.toString()})(data)
flowerLetter(document.body).set(data)
})().catch(()=>document.querySelector('.fg-guide').textContent='请用浏览器重新打开完整的花信文件。')
</script></body></html>`
}
export function recorderType() {
  if (!globalThis.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
    return ''
  return (
    [
      'video/mp4;codecs=avc1.42E028',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm',
    ].find((t) => MediaRecorder.isTypeSupported(t)) || ''
  )
}
// Record the opening and both sides from the same player. Use one canvas for the actual
// 3D scene and a second opaque portrait print for the recorder.
export async function recordMovie(player, card, signal, progress) {
  const type = recorderType()
  const duration = player.duration
  const c = document.createElement('canvas')
  c.width = 900
  c.height = 1440
  const g = c.getContext('2d', { alpha: false })
  const desk = g.createRadialGradient(365, 530, 180, 390, 640, 980)
  desk.addColorStop(0, card.desk)
  desk.addColorStop(1, '#101422')
  const stream = c.captureStream(30)
  const chunks = []
  let rec, raf
  try {
    rec = new MediaRecorder(stream, {
      mimeType: type,
      videoBitsPerSecond: 7_500_000,
    })
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    await new Promise((resolve, reject) => {
      rec.onstop = resolve
      rec.onerror = reject
      const cancel = () => reject(Error('已取消录制'))
      signal.addEventListener('abort', cancel, { once: true })
      document.addEventListener('visibilitychange', cancel, {
        signal,
        once: true,
      })
      let start
      function paint(now) {
        try {
          start ??= now
          const t = (now - start) / 1000
          const src = player.movie(t)
          g.fillStyle = desk
          g.fillRect(0, 0, 900, 1440)
          g.save()
          g.shadowColor = '#0007'
          g.shadowBlur = 44
          g.shadowOffsetY = 19
          g.drawImage(src, 0, 45, 900, 1350)
          g.restore()
          progress(Math.min(100, Math.floor((100 * t) / duration)))
          if (t >= duration) rec.stop()
          else raf = requestAnimationFrame(paint)
        } catch (e) {
          reject(e)
        }
      }
      rec.start()
      raf = requestAnimationFrame(paint)
    })
    if (!chunks.length) throw Error('录制结果为空')
    return new Blob(chunks, { type: type.split(';')[0] })
  } finally {
    cancelAnimationFrame(raf)
    if (rec?.state === 'recording') rec.stop()
    stream.getTracks().forEach((t) => t.stop())
    player.movie(null)
  }
}
