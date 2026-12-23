import { icon } from './icons.js'

// The interface preference belongs to this browser, never to the artwork.
const root = document.documentElement
const picker = document.querySelector('#theme')
const control = document.querySelector('#appearance')
function applyTheme(value) {
  const mode = ['light', 'dark'].includes(value) ? value : 'system'
  picker.value = mode
  if (mode === 'system') delete root.dataset.theme
  else root.dataset.theme = mode
  control.querySelector('svg')?.remove()
  control.insertAdjacentHTML('beforeend', icon(mode))
  control.title = '界面外观 · ' + picker.selectedOptions[0].textContent
}
applyTheme(root.dataset.theme)
picker.addEventListener('change', () => {
  applyTheme(picker.value)
  try {
    if (picker.value === 'system') localStorage.removeItem('florafold.theme')
    else localStorage.setItem('florafold.theme', picker.value)
  } catch {
    // Storage may be unavailable in local files or private browsing.
  }
})
window.addEventListener('storage', (event) => {
  if (event.key === 'florafold.theme' || event.key === null)
    applyTheme(event.newValue)
})
