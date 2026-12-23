// Stamps are bearer credentials. Never place one in a letter, a QR receipt,
// persistent storage or a network request before a deliberate press.
export const pendingStamp = 'florafold/postage'

export function normalizeStamp(value) {
  const code = String(value ?? '')
    .normalize('NFKC')
    .replace(/[\s-]/g, '')
  return /^[A-HJ-NP-Z2-9]{20}$/i.test(code) ? code.toUpperCase() : ''
}

export function stampOrigin(value) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && url.origin === value) return value
  } catch {}
  return ''
}

const volatileNonces = new Map()
const hex = (bytes) =>
  Array.from(bytes, (n) => n.toString(16).padStart(2, '0')).join('')

// Retain the retry token when a response is lost, including on a page
// reload. Never transfer it between stamps or save the stamp as a key.
export async function stampRetry(code) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(code),
  )
  const key = pendingStamp + '/retry/' + hex(new Uint8Array(digest))
  let nonce = volatileNonces.get(key)
  try {
    nonce ??= sessionStorage.getItem(key)
  } catch {}
  if (!/^[a-f0-9]{32}$/.test(nonce)) {
    nonce = hex(crypto.getRandomValues(new Uint8Array(16)))
    try {
      sessionStorage.setItem(key, nonce)
    } catch {
      volatileNonces.set(key, nonce)
    }
  }
  return {
    nonce,
    clear() {
      volatileNonces.delete(key)
      try {
        sessionStorage.removeItem(key)
      } catch {}
    },
  }
}

export const stampMarkup = `
  <div class="postage">
    <div class="stamp-heading">
      <svg viewBox="0 0 44 50" width="44" height="50" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="40" height="46" rx="1" stroke-dasharray="3.55 2.45" stroke-width="3" />
        <path d="M5 5h34v40H5z" stroke-width=".8" />
        <g stroke-width="1.5">
          <path d="M22 30Q11 27 12 14q7 1 10 8 3-7 10-8 1 13-10 16Zm-6-15q2-4 6-6 4 2 6 6M22 30v10M22 39q-9 0-12-9 9 1 12 9Zm0-2q3-7 12-9-2 7-12 9Z" />
        </g>
      </svg>
      <div><strong>花信邮票</strong><small id="stamp-tip" aria-live="polite">每枚可寄一封花信</small></div>
      <button id="replace-stamp" hidden>换一枚</button>
    </div>
    <input id="stamp" aria-label="花信邮票码" aria-describedby="stamp-tip" type="password" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="64" placeholder="粘贴或输入 20 位邮票码" />
  </div>`

export function mountStamp(root, onChange) {
  const input = root.querySelector('#stamp')
  const change = root.querySelector('#replace-stamp')
  const tip = root.querySelector('#stamp-tip')
  const scanned = () => {
    try {
      return normalizeStamp(sessionStorage.getItem(pendingStamp))
    } catch {
      return ''
    }
  }
  const code = () => normalizeStamp(input.value)
  function update() {
    onChange?.()
    const ready = Boolean(code())
    tip.textContent = ready ? '已贴好 · 每枚寄一封' : '每枚可寄一封花信'
    change.hidden = !ready
    input.hidden = ready
    if (ready) input.blur()
  }
  function clear() {
    input.value = ''
    try {
      sessionStorage.removeItem(pendingStamp)
    } catch {}
    update()
  }
  input.value = scanned()
  input.oninput = update
  change.onclick = () => {
    clear()
    input.focus()
  }
  update()
  return { code, clear }
}

export const stampErrors = {
  400: '花信格式不完整，请重新制作。',
  401: '邮票无效或已过期，请换一枚。',
  403: '当前请求无法验证，请用原浏览器重试。',
  409: '邮票已兑换，请在原设备的原浏览器中查看已发花信。',
  410: '这枚邮票已失效，请换一枚。',
  413: '这封花信超出大小限制，请保存离线文件。',
  429: '暂时达到试寄限额，请稍后重试。也可以直接保存双面合图。',
  502: '网络暂时不通，请保留这枚邮票并稍后重试。',
  503: '试寄已暂停，请稍后重试或保存离线文件。',
}
