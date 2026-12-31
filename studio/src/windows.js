import { seasons, interiors, calendarSeason, readScenery } from './scenery.js'
import { rememberLayout } from './layout-store.js'

// The plaster reveal is recessed. Three openings align with the actual
// portrait centres, not with the width of the browser's body.
function archways() {
  const cut = (x) => `M${x + 16} 395V186a170 170 0 0 1 340 0v209`
  const holes = [44, 414, 784].map((x) => cut(x) + 'Z').join('')
  return `<svg class="arches" viewBox="0 0 1200 386" preserveAspectRatio="none" aria-hidden="true">
 <defs>
 <linearGradient id="limewash" x1="0" x2="1" y1="0" y2=".2"><stop stop-color="#a88669"/><stop offset=".18" stop-color="#eedcc1"/><stop offset=".49" stop-color="#fff2db"/><stop offset=".77" stop-color="#dbc3a5"/><stop offset="1" stop-color="#b29176"/></linearGradient>
 <linearGradient id="reveal" x1="0" x2="1" y1="0" y2=".15"><stop stop-color="#7d5a41"/><stop offset=".19" stop-color="#bb9a76"/><stop offset=".76" stop-color="#eed9ae"/><stop offset="1" stop-color="#fff2cf"/></linearGradient>
 </defs>
 <path fill-rule="evenodd" fill="url(#limewash)" d="M0 0h1200v386H0Z${holes}"/>
 ${[44, 414, 784].map((x) => `<path fill="none" stroke="url(#reveal)" stroke-width="15" d="${cut(x)}"/><path d="M${x + 8} 386V186a178 178 0 0 1 356 0v200" fill="none" stroke="#fff7dc" opacity=".85" stroke-width="1.8"/>`).join('')}
 </svg>`
}
export function windowScene(background = '') {
  return `<div class="window" aria-hidden="true">
      <div class="outside"${background}></div><div class="sky"></div>
      <div class="inside"><div class="fabric left"></div><div class="fabric right"></div>
        <div class="wood"><i></i><i></i><i></i><i></i></div>${archways()}</div>
      <div class="casing"></div>
    </div>`
}
export function windowStudio({ main, svg, toast }) {
  const $ = (s) => main.querySelector(s)
  let choice = readScenery()
  const buttons = (values, field) =>
    Object.entries(values)
      .map(([key, label]) => `<button data-${field}="${key}">${label}</button>`)
      .join('')
  function toggle() {
    return `<button id="windowToggle" aria-label="布置花房" aria-expanded="false" aria-controls="roomChoices">${svg('M4 20V10a8 8 0 0 1 16 0v10M2 20h20M12 2v18M4 11h16')}<span></span>${svg('M5 9l7 7 7-7')}</button>`
  }
  function controls() {
    return `<div id="roomChoices" hidden>
      <div role="group" aria-label="窗外四季" class="choose-weather"><b>窗景</b>${buttons({ auto: '随季', ...seasons }, 'season')}</div>
      <div role="group" aria-label="花房风格" class="choose-interior"><b>花房</b>${buttons(interiors, 'interior')}</div>
      <button id="windowDone" class="link">完成</button>
   </div>`
  }
  function render() {
    const s = choice.season === 'auto' ? calendarSeason() : choice.season
    const stage = $('#roomStage')
    if (!stage) return
    const wall = choice.style === 'plaster'
    stage.dataset.interior = choice.style
    stage.dataset.season = s
    const file = 'season-' + s + '.webp'
    const sky = $('.outside')
    if (!wall && sky.dataset.scene !== s) {
      sky.style.backgroundImage =
        'url("' +
        (globalThis.FloraFoldWindows?.[file] || './gallery/' + file) +
        '")'
      sky.dataset.scene = s
    }
    const title = (wall ? '' : seasons[s] + ' · ') + interiors[choice.style]
    $('#windowToggle span').textContent = title
    $('#windowToggle').setAttribute('aria-label', '布置花房，' + title)
    for (const b of main.querySelectorAll(
      '[data-season]:not(#roomStage),button[data-interior]',
    )) {
      const match = b.dataset.season
        ? !wall && b.dataset.season === choice.season
        : choice.style === b.dataset.interior
      b.setAttribute('aria-pressed', String(match))
    }
  }
  function show(on) {
    $('#roomChoices').hidden = !on
    $('#windowToggle').setAttribute('aria-expanded', String(on))
    if (!on) $('#windowToggle').focus({ preventScroll: true })
  }
  function handle(el) {
    const d = el.dataset
    if (el.id === 'windowToggle') show($('#roomChoices').hidden)
    else if (el.id === 'windowDone') show(false)
    else if (d.season || d.interior) {
      if (d.season) {
        choice.season = d.season
        if (choice.style === 'plaster') choice.style = 'veil'
      } else choice.style = d.interior
      render()
      rememberLayout({ windows: choice }).catch(() =>
        toast('本次只能预览，花房风格暂未保存'),
      )
    } else return false
    return true
  }
  function refresh(saved) {
    choice = saved ?? readScenery()
    render()
  }
  return { stage: windowScene, toggle, controls, handle, render, refresh }
}
