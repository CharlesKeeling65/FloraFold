import './gift-player.js'
import { decodeLetter } from './gift-view.js'
import { backPrint, scenes } from './gift-print.js'

// Only a preset number and a short, non-private plain-text greeting travel
// with the fragment. Neither can select scripts, arbitrary URLs or HTML.
async function openCard() {
  const parts = /^#([145])\.([\w-]{0,192})$/.exec(location.hash)
  if (!parts) throw Error()
  const [, id, fragment] = parts
  const raw = atob(fragment.replaceAll('-', '+').replaceAll('_', '/'))
  const note = new TextDecoder('utf-8', { fatal: true }).decode(
    Uint8Array.from(raw, (c) => c.charCodeAt(0)),
  )
  if (Array.from(note).length > 36) throw Error()
  const response = await fetch('./gifts/' + id + '.html', {
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  })
  if (!response.ok) throw Error()
  const html = await response.text()
  const data = JSON.parse(
    html.match(
      /<script type="application\/json" id="gift">(.*?)<\/script>/s,
    )[1],
  )
  await decodeLetter(data)
  // Extract just the original photograph from the print. Rebuild the paper,
  // ink and foil so no demo recipient or sender names remain on this card.
  const macro = document.createElement('canvas')
  macro.width = 1014
  macro.height = 681
  macro
    .getContext('2d')
    .drawImage(data.back, 93, 95, 1014, 681, 0, 0, 1014, 681)
  const text =
    note.replace(/[\r\n]+/g, ' ').trim() || '送你一束花，愿你今天有个好心情。'
  const next = backPrint(
    { paper: scenes[id].paper, text, zoom: 1 },
    macro,
    { v: 0 },
    1,
  )
  if (!next.valid) throw Error()
  Object.assign(data, next, { backText: '致你，' + text })
  document.body.style.setProperty('--desk', data.desk)
  document.querySelector('.fg-view').hidden = false
  globalThis.flowerLetter(document.body).set(data)
  document.getElementById('loading').remove()
}
addEventListener('hashchange', () => location.reload())
openCard().catch(() => {
  document.querySelector('.fg-view').hidden = true
  document.getElementById('loading').textContent =
    '未能打开花信。请检查链接是否完整，或联网后重试。'
})
