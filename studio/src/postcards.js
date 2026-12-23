import { drawLetterCode } from './gift-qr.js'
import { stationery, stationeryMark } from './letter-art.js'

const cards = [
  [1, '晴日来信'],
  [4, '紫色的午后'],
  [5, '春天的第一枝'],
]

// Reuse the seal and paper of each original without loading the studio pack.
function drawEnvelope(canvas, index) {
  const c = canvas.getContext('2d')
  const paper = stationery[index]
  c.fillStyle = paper.edge
  c.fillRect(0, 0, 300, 192)
  c.fillStyle = paper.base
  c.fill(new Path2D('M0 192L150 72L300 192Z'))
  const flap = c.createLinearGradient(0, 0, 0, 120)
  flap.addColorStop(0, paper.base)
  flap.addColorStop(1, paper.light)
  c.fillStyle = flap
  c.shadowColor = '#100a1833'
  c.shadowBlur = 10
  c.shadowOffsetY = 4
  c.fill(new Path2D('M0 0H300L161 113Q150 122 139 113Z'))
  c.fillStyle = paper.seal
  c.beginPath()
  c.arc(150, 112, 41, 0, Math.PI * 2)
  c.fill()
  c.shadowColor = 'transparent'
  c.strokeStyle = c.fillStyle = '#ffe6b5'
  c.lineWidth = 2
  c.beginPath()
  c.arc(150, 112, 35, 0, Math.PI * 2)
  c.stroke()
  stationeryMark(c, index, 150, 112, 27)
}

function address(id, note) {
  const bytes = new TextEncoder().encode(note)
  const text = btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
  const url = new URL('./card.html', location.href)
  url.hash = id + '.' + text
  return url.href
}

export function mountPostcards(root) {
  const section = document.createElement('section')
  section.id = 'postcards'
  section.setAttribute('aria-labelledby', 'postcard-title')
  section.innerHTML = `
    <h2 id="postcard-title">寄一封花信<span>免费 · 免邮票</span></h2>
    <p>选一张原作卡面，写句祝福。卡面固定，不包含你自己的作品。</p>
    <div class="postcard-choices" role="group" aria-label="选择卡面">
      ${cards
        .map(
          ([id, title], i) => `
        <button data-card="${id}" aria-pressed="${i === 0}">
          <canvas width="300" height="192" aria-hidden="true"></canvas>${title}
        </button>`,
        )
        .join('')}
    </div>
    <label for="postcard-note">寄语（选填）<span id="postcard-count">0 / 36</span></label>
    <textarea id="postcard-note" rows="2" aria-describedby="postcard-count postcard-info" placeholder="今天的花，想先给你看。" autocomplete="off"></textarea>
    <p id="postcard-info">寄语写在链接里，任何拿到链接的人都能读。发出后无法撤回，请勿填写隐私信息。</p>
    <button id="postcard-make">生成花信链接</button>
    <div id="postcard-status" role="status"></div>
    <div id="postcard-result" hidden>
      <div class="postcard-actions">
        <button id="postcard-copy">复制链接</button>
        <a id="postcard-open" target="_blank" rel="noopener noreferrer">打开花信 ↗</a>
      </div>
      <input id="postcard-url" aria-label="花信链接" readonly hidden>
      <img id="postcard-qr" alt="花信二维码">
      <a id="postcard-save" download="花信.png">保存二维码（也可长按图片）</a>
    </div>`
  root.append(section)
  const $ = (s) => section.querySelector(s)
  const options = section.querySelectorAll('[data-card]')
  const input = $('#postcard-note')
  const make = $('#postcard-make')
  const result = $('#postcard-result')
  const link = $('#postcard-open')
  const url = $('#postcard-url')
  const qr = $('#postcard-qr')
  const save = $('#postcard-save')
  const status = $('#postcard-status')
  let id = options[0].dataset.card

  function reset() {
    // Count Unicode code points instead of the UTF-16 units of maxlength.
    const count = Array.from(input.value).length
    $('#postcard-count').textContent = count + ' / 36'
    make.disabled = count > 36
    status.textContent = make.disabled ? '请把寄语缩短到 36 个字以内。' : ''
    result.hidden = url.hidden = true
    url.value = ''
    qr.removeAttribute('src')
    link.removeAttribute('href')
    save.removeAttribute('href')
    make.hidden = false
  }
  options.forEach((button, index) => {
    drawEnvelope(button.querySelector('canvas'), index)
    button.onclick = () => {
      if (id === button.dataset.card) return
      id = button.dataset.card
      for (const b of options) b.setAttribute('aria-pressed', b === button)
      reset()
    }
  })
  input.oninput = reset
  make.onclick = () => {
    reset()
    if (make.disabled) return
    const note = input.value.replace(/[\x00-\x1f\x7f-\x9f]/g, ' ').trim()
    link.href = url.value = address(id, note)
    try {
      const canvas = document.createElement('canvas')
      drawLetterCode(canvas, url.value)
      qr.src = save.href = canvas.toDataURL('image/png')
      qr.hidden = save.hidden = false
    } catch {
      qr.hidden = save.hidden = true
      status.textContent = '二维码不可用，请复制链接。'
    }
    result.hidden = false
    make.hidden = true
    result.scrollIntoView({ block: 'nearest' })
  }
  $('#postcard-copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(url.value)
      status.textContent = '已复制，可以粘贴到微信聊天。'
    } catch {
      url.hidden = false
      url.focus()
      url.select()
      status.textContent = '请长按或用键盘复制选中的链接。'
    }
  }
  url.onclick = () => url.select()
}
