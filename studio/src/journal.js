import { localDay, moods, validDay } from './works.js'

const palette = [
  '#6da992',
  '#f0af5e',
  '#80a6da',
  '#c38db0',
  '#a89c90',
  '#807fa4',
]
export function moodMark(text) {
  const i = moods.indexOf(text)
  return i < 0
    ? ''
    : `<span class="moodMark" style="--tint:${palette[i]}">${text}</span>`
}
export function dateInput(first = false) {
  return `<label for="memoryDay">${first ? '创作日期' : '记录日期'}<input type="date" id="memoryDay" required min="0001-01-01" max="${localDay()}"></label>`
}
export function journalFields(first = false) {
  return `<fieldset class="memory">
   ${dateInput(first)}
   <div class="feelings" role="group" aria-label="心情">${moods.map((m) => `<button type="button" data-feeling="${m}" aria-pressed="false">${moodMark(m)}</button>`).join('')}</div>
   <textarea id="memoryNote" rows="2" maxlength="160" aria-label="随笔" placeholder="这束花，让你想起了什么？"></textarea>
   <small>只在本机保存。随笔和心情不会随作品、照片或花信分享。</small>
 </fieldset>`
}
export function bindJournal(root, existing = {}) {
  const input = root.querySelector('#memoryDay')
  input.value = existing.day || localDay()
  const note = root.querySelector('#memoryNote')
  if (note) note.value = existing.note || ''
  const feelings = root.querySelectorAll('[data-feeling]')
  for (const button of feelings) {
    button.setAttribute(
      'aria-pressed',
      String(existing.mood === button.dataset.feeling),
    )
    button.onclick = () => {
      const select = button.getAttribute('aria-pressed') !== 'true'
      for (const b of feelings)
        b.setAttribute('aria-pressed', String(select && b === button))
    }
  }
}
export function readJournal(root, optional = false) {
  const day = root.querySelector('#memoryDay')?.value
  if (day == null) return
  if (!validDay(day)) {
    const details = root.querySelector('#storeMemory')
    if (details) details.open = true
    root.querySelector('#memoryDay').focus()
    throw Object.assign(new Error('请选择有效的日期，最晚为今天。'), {
      code: 'day',
    })
  }
  const mood =
    root.querySelector('[data-feeling][aria-pressed=true]')?.dataset.feeling ||
    ''
  const note = root.querySelector('#memoryNote')?.value.trim() || ''
  if (optional && !note && !mood && day === localDay()) return
  return { day, mood, note }
}
