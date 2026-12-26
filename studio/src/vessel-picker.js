import { icon } from '../../src/icons.js'
import {
  chooseVessel,
  vesselCategory,
  vesselSizes,
  vesselVariant,
} from './vessels.js'

// A category immediately shows the last size used in this work. The anchored
// size list stays out of the photograph and never requires a second dialog.
export function vesselPicker() {
  const bar = document.querySelector('#vesselSwitch')
  const list = document.querySelector('#vesselList')
  const tabs = [...bar.querySelectorAll('[aria-controls]')]
  const current = () => bar.querySelector('.active')
  let memory = {},
    refining = false

  for (const tab of tabs) tab.insertAdjacentHTML('beforeend', icon('chevron'))
  function close(focus = false) {
    if (list.hidden) return
    refining = false
    list.hidden = true
    current().setAttribute('aria-expanded', 'false')
    if (focus) current().focus({ preventScroll: true })
  }
  function sync(p) {
    close()
    const category = vesselCategory(p)
    const variant = vesselVariant(p)
    memory[category] = variant
    const options = vesselSizes(category, p.scene)
    const name = options.find(([key]) => key === variant)[1]
    for (const tab of tabs) {
      const active = tab.dataset.act === category
      tab.classList.toggle('active', active)
      tab.setAttribute('aria-pressed', active)
      tab.setAttribute('aria-expanded', 'false')
      tab.title = active ? name + ' · 更换尺寸' : '切到' + tab.textContent
      tab.setAttribute(
        'aria-label',
        tab.textContent + (active ? '，' + name : ''),
      )
    }
    list.setAttribute('aria-label', current().textContent + '款式与尺寸')
    list.innerHTML = options
      .map(
        ([key, label, size]) =>
          `<button data-act="vessel:${key}" aria-pressed="${key === variant}">${icon('check')}${label}<small>${size}</small></button>`,
      )
      .join('')
  }
  function toggle(p, category, save) {
    const changed = category !== vesselCategory(p)
    if (!changed && !list.hidden) return close(true)
    if (changed) {
      const fallback =
        category === 'basket'
          ? 'large'
          : category === 'bouquet' && p.originalWrap
            ? 'original'
            : category
      chooseVessel(p, memory[category] ?? fallback)
      save()
    }
    list.hidden = false
    refining = changed
    current().setAttribute('aria-expanded', 'true')
    list.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
  }
  function select(p, variant, save) {
    if (list.hidden) return
    const refine = refining
    close(true)
    if (variant === vesselVariant(p)) return
    chooseVessel(p, variant)
    save(refine)
  }
  // Preserve ordinary clicks on other controls. A tap on the canvas first
  // dismisses the list without accidentally changing selection or orbiting.
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (list.hidden || bar.contains(event.target)) return
      close()
      if (event.target.matches('#stage canvas')) event.stopPropagation()
    },
    true,
  )
  document.addEventListener('focusin', (event) => {
    if (!bar.contains(event.target)) close()
  })
  window.addEventListener('blur', () => close())
  bar.addEventListener('keydown', (event) => {
    const { key, target } = event
    if (key === 'Escape' && !list.hidden) close(true)
    else if (key === 'ArrowDown' || key === 'ArrowUp') {
      if (list.hidden) target.click()
      else {
        const items = [...list.children]
        const next = items.indexOf(target) + (key === 'ArrowDown' ? 1 : -1)
        items[(next + items.length) % items.length].focus()
      }
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const i = tabs.indexOf(list.contains(target) ? current() : target)
      close()
      tabs[
        (i + tabs.length + (key === 'ArrowRight' ? 1 : -1)) % tabs.length
      ].focus()
    } else return
    event.stopPropagation()
    event.preventDefault()
  })
  return {
    toggle,
    select,
    sync,
    close,
    reset: () => {
      memory = {}
    },
  }
}
