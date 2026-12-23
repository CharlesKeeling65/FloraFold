import { linkPanel, mountLinks } from './gift-links.js'

const root = document.querySelector('main')
root.insertAdjacentHTML('beforeend', linkPanel(true))
const refresh = mountLinks({
  root,
  lock: (active) => {
    root.inert = active
  },
})
refresh()
addEventListener('storage', refresh)
addEventListener('pageshow', (event) => {
  if (event.persisted) refresh()
})
