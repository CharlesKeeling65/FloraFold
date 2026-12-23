import { encodeGift } from './gift-binary.js'
import { drawLetterCode } from './gift-qr.js'
import {
  stampOrigin,
  stampMarkup,
  mountStamp,
  stampErrors,
  stampRetry,
} from './postage.js'
import { icon } from './gift-view.js'

// The offline studio and an unconfigured static deployment make no requests.
const endpoint = () =>
  document.querySelector('meta[name="gift-server"]')?.content || ''
// A configured local studio always uses its loopback service, even if
// the public build also offers the invitation-only route.
const postage = () =>
  endpoint()
    ? ''
    : stampOrigin(document.querySelector('meta[name="gift-stamps"]')?.content)
const publicOrigin = () =>
  document.querySelector('meta[name="gift-public"]')?.content || endpoint()
const local = () => publicOrigin().startsWith('http://127.0.0.1:')
export function linkPanel(manage = false) {
  const stamped = !!postage()
  if (!endpoint() && !stamped)
    return '<p>花信保存在这台设备上。发到微信可选双面合图，想让朋友亲手拆封可发送互动闪卡。</p>'
  return `<section id="mailbox">
    <div class="mail-top" ${manage || stamped ? 'hidden' : ''}><strong>专属链接</strong><span>${local() ? '本机试用' : '微信 · 浏览器'}</span></div>
    <div id="send-letter" ${manage ? 'hidden' : ''}>
      ${stamped ? stampMarkup : ''}
      <p>${local() ? '成品保存在本机，仅能在这台电脑上打开。' : '点击生成后，成片、寄语和可选信封将上传。持有链接的人均可阅读和转发。'}</p>
      <div class="tabs" aria-label="链接有效期"><button data-days="7" aria-pressed="true">7 天有效</button><button data-days="30" aria-pressed="false">30 天有效</button></div>
      <label id="invite" hidden>发信邀请码<input type="password" autocomplete="off" maxlength="128" placeholder="向花信服务管理员获取"></label>
      <button id="publish" class="blue">${icon('envelope')}<span>生成专属链接</span></button>
    </div>
    <div id="receipt" hidden>
      <p id="expires"></p>
      <div id="mail-qr" hidden>
        ${stamped ? '<img id="letter-code" alt="微信扫一扫，打开这封花信" />' : '<canvas id="letter-code" aria-label="微信扫一扫，打开这封花信"></canvas>'}
        <button id="save-code">保存二维码</button>
      </div>
      <input id="url" aria-label="收信链接" readonly>
      <div class="mail-actions">
        <button class="blue" id="copy">复制链接</button>
        <a id="visit" target="_blank" rel="noopener noreferrer">打开花信 ↗</a>
        <button id="systemLink" hidden>分享</button>
      </div>
      <p>${local() ? '仅本机可用。' : '复制链接粘贴到微信，或保存二维码发给朋友。'}</p>
      <div class="mail-actions">
        <button id="another">${manage ? '返回列表' : '返回寄信'}</button>
        <button id="withdraw">撤回这封花信</button>
      </div>
    </div>
    <div id="delivery" role="status"></div>
    ${manage ? '<p id="empty" hidden>本浏览器暂无有效的花信记录。请在生成链接时用的浏览器中打开此页。</p>' : ''}
    <details id="history" hidden ${manage ? 'open' : ''}><summary>管理已发花信</summary><div></div></details>
    <small>撤回凭据仅存于当前浏览器。清理后可能无法撤回。已保存的副本不受影响。</small>
    ${!manage && (stamped || endpoint() !== publicOrigin()) ? `<a class="sent-link" href="${stamped ? './sent.html' : '/sent'}" target="_blank" rel="noopener noreferrer">单独管理已发花信 ↗</a>` : ''}
    ${!manage && stamped ? '<br><a href="./sent.html#postcards" target="_blank" rel="noopener noreferrer">没有邮票？选一束固定花礼写寄语 ↗</a>' : ''}
  </section>${manage ? '' : '<h3>也可保存到本机</h3>'}`
}
function valid(mail) {
  return (
    mail &&
    /^[a-f0-9]{32}$/.test(mail.id) &&
    /^[a-f0-9]{64}$/.test(mail.key) &&
    Number.isSafeInteger(mail.expires)
  )
}
function displayDate(time) {
  return new Date(time).toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}
const errors = {
  400: '这封花信格式不完整，请重新制作。',
  401: '需要有效的发信邀请码。',
  403: '没有操作权限，请核对服务设置。',
  409: '未能确认免费环境，操作已暂停。请检查套餐、续费和超额设置。',
  502: '请在发信电脑上重新登录 CloudBase，再试一次。',
  413: '花信超过大小限制，请使用离线文件。',
  429: '操作较频繁，请稍后重试。',
  503: '收信服务暂时不可用，可先保存本机文件。',
}
export function mountLinks({ root, prepare, lock }) {
  const gateway = postage()
  const base = gateway || endpoint()
  if (!base) return () => {}
  const $ = (s) => root.querySelector(s)
  const days = [...root.querySelectorAll('[data-days]')]
  const reader = gateway ? gateway + '/post' : publicOrigin()
  const api = gateway ? reader : base + '/api/gifts'
  const stamp = gateway && prepare ? mountStamp(root, state) : null
  const store = 'florafold/mail/1/' + reader + '/'
  const recent = new Map()
  let lifetime = 7,
    current,
    working = false
  function state(message = '') {
    $('#delivery').textContent = message
    if (gateway && message) $('#delivery').scrollIntoView({ block: 'nearest' })
  }
  const address = (m) => reader + '/g/' + m.id
  const buttons = () => root.querySelectorAll('#mailbox button')
  function records() {
    const data = new Map(recent)
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i)
        if (!k?.startsWith(store)) continue
        let m
        try {
          m = JSON.parse(localStorage.getItem(k))
        } catch {
          continue
        }
        if (!valid(m) || k !== store + m.id) continue
        if (m.expires <= Date.now()) localStorage.removeItem(k)
        else data.set(m.id, m)
      }
    } catch {}
    return [...data.values()]
      .filter((m) => m.expires > Date.now())
      .sort((a, b) => b.created - a.created)
  }
  function history() {
    const list = $('#history div')
    list.replaceChildren()
    for (const m of records()) {
      if (current?.id === m.id) continue
      const row = document.createElement('div')
      const a = document.createElement('a')
      a.href = address(m)
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      a.textContent = displayDate(m.created) + ' · ' + m.id.slice(0, 5) + ' ↗'
      if (!prepare) {
        const expiry = document.createElement('small')
        expiry.textContent = displayDate(m.expires) + ' 到期'
        a.append(expiry)
      }
      const revoke = document.createElement('button')
      revoke.textContent = '撤回'
      revoke.onclick = () => withdraw(m)
      row.append(a, revoke)
      if (!local()) {
        const resend = document.createElement('button')
        resend.textContent = '二维码'
        resend.onclick = () => show(m)
        row.insertBefore(resend, revoke)
      }
      list.append(row)
    }
    $('#history').hidden = !list.childElementCount
    if (!prepare) $('#empty').hidden = !!current || !!list.childElementCount
  }
  function show(m) {
    current = m
    $('#send-letter').hidden = !prepare || !!m
    $('#receipt').hidden = !m
    $('#url').value = m ? address(m) : ''
    $('#mail-qr').hidden = true
    if (gateway) $('#letter-code').removeAttribute('src')
    state()
    if (m) {
      if (!local()) {
        try {
          const canvas = gateway
            ? document.createElement('canvas')
            : $('#letter-code')
          drawLetterCode(canvas, address(m))
          if (gateway) $('#letter-code').src = canvas.toDataURL('image/png')
          $('#mail-qr').hidden = false
        } catch {
          state('二维码暂时不可用，请复制链接。')
        }
      }
      $('#expires').textContent = '已生成 · ' + displayDate(m.expires) + ' 到期'
      $('#visit').href = address(m)
      $('#systemLink').hidden = local() || !navigator.share
    } else $('#visit').removeAttribute('href')
    history()
    if (m) $('#receipt').scrollIntoView({ block: 'start' })
  }
  async function task(message, fn, sending = false) {
    if (working) return
    working = true
    lock(true)
    for (const b of buttons()) b.disabled = true
    state(message)
    const control = new AbortController()
    const timer = setTimeout(
      () => control.abort(),
      gateway || base === reader ? 45000 : 150000,
    )
    try {
      await fn(control.signal)
    } catch (e) {
      state(
        e.message?.includes('请')
          ? e.message
          : stamp && sending
            ? '未收到回执，请保留花信和原邮票，稍后用同一枚重试。'
            : '连接失败，请稍后重试。也可以保存离线文件。',
      )
    } finally {
      clearTimeout(timer)
      for (const b of buttons()) b.disabled = false
      working = false
      lock(false)
    }
  }
  for (const button of days)
    button.onclick = () => {
      lifetime = Number(button.dataset.days)
      for (const b of days) b.setAttribute('aria-pressed', b === button)
    }
  if (prepare)
    $('#publish').onclick = () =>
      task(
        '正在打包花信…',
        async (signal) => {
          const code = stamp?.code()
          if (stamp && !code)
            return state(
              '请输入完整的 20 位花信邮票码。没有邮票也可以保存离线文件。',
            )
          const packet = await encodeGift(
            prepare(),
            stamp ? 1572864 : undefined,
          )
          const retry = code ? await stampRetry(code) : null
          const headers = { 'X-Gift-Days': String(lifetime) }
          if (code) {
            headers.Authorization = 'Bearer ' + code
            headers['X-Post-Nonce'] = retry.nonce
            headers['Content-Type'] = 'application/octet-stream'
          } else if (!$('#invite').hidden)
            headers['X-Gift-Code'] = $('#invite input').value
          state(local() ? '正在保存…' : '正在上传成品…')
          const res = await fetch(api, {
            method: 'POST',
            headers,
            body: packet,
            cache: 'no-store',
            credentials: 'omit',
            redirect: 'error',
            referrerPolicy: 'no-referrer',
            signal,
          })
          if (!res.ok) {
            if (stamp)
              return state(
                stampErrors[res.status] ||
                  '未能完成试寄，请保留原邮票并稍后重试。',
              )
            if (res.status === 401) $('#invite').hidden = false
            return state(errors[res.status] || '未能生成链接，请稍后重试。')
          }
          const { id, key, expires } = await res.json()
          const m = { id, key, expires }
          if (!valid(m)) throw Error()
          $('#invite input').value = ''
          m.created = Date.now()
          try {
            localStorage.setItem(store + m.id, JSON.stringify(m))
          } catch {
            m.temporary = true
            recent.set(m.id, m)
          }
          retry?.clear()
          stamp?.clear()
          show(m)
          if (m.temporary) state('浏览器未能保存撤回凭据，请在离开前完成管理。')
        },
        true,
      )
  async function withdraw(m) {
    if (
      !confirm(
        '确定撤回 ' +
          displayDate(m.created) +
          ' 的花信（' +
          m.id.slice(0, 5) +
          '）？所有收件人都将无法再次打开。',
      )
    )
      return
    await task('正在撤回…', async (signal) => {
      const r = await fetch(api + '/' + m.id, {
        method: 'DELETE',
        credentials: 'omit',
        redirect: 'error',
        headers: { Authorization: 'Bearer ' + m.key },
        referrerPolicy: 'no-referrer',
        signal,
      })
      const withdrawn = gateway
        ? r.status === 204 || r.status === 410
        : r.ok || [404, 410].includes(r.status)
      if (!withdrawn)
        return state(
          gateway
            ? '未能确认撤回，记录已保留，请稍后重试。'
            : errors[r.status] || '撤回失败，请重试。',
        )
      recent.delete(m.id)
      try {
        localStorage.removeItem(store + m.id)
      } catch {}
      show(current?.id === m.id ? null : current)
      state('链接已失效。')
    })
  }
  $('#another').onclick = () => {
    show(null)
    if (gateway)
      $(prepare ? '#send-letter' : '#history').scrollIntoView({
        block: 'start',
      })
  }
  $('#save-code').onclick = () => {
    if (!current) return
    const a = document.createElement('a')
    a.href = gateway
      ? $('#letter-code').src
      : $('#letter-code').toDataURL('image/png')
    a.download = '花信-' + current.id.slice(0, 5) + '.png'
    a.click()
    if (gateway) state('如果下载未开始，也可以长按二维码保存图片。')
  }
  $('#withdraw').onclick = () => withdraw(current)
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(address(current))
      state(
        local()
          ? '已复制，可在这台电脑的另一个窗口打开。'
          : '已复制，可粘贴到微信聊天。',
      )
    } catch {
      $('#url').focus()
      $('#url').select()
      state('请长按或用键盘复制选中的链接。')
    }
  }
  $('#url').onclick = (e) => e.target.select()
  $('#systemLink').onclick = async () => {
    try {
      await navigator.share({ title: '收到一封花信', url: address(current) })
    } catch (e) {
      if (e.name !== 'AbortError') state('可以复制链接后发给朋友。')
    }
  }
  return () => show(null)
}
