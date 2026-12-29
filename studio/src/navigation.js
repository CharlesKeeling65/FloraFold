export const draftPrefix = 'flora.studio.draft.1.'
export function go(fragment, studio = true, replace = false, study = false) {
  const offline = globalThis.FloraFoldOffline
  const file = studio ? 'studio.html' : 'index.html'
  const url = new URL(offline ? location.href : './' + file, location.href)
  url.search = location.search
  url.searchParams.delete('exercise')
  if (study) url.searchParams.set('exercise', '1')
  url.hash = fragment
  if (offline) {
    // Force a document load when switching between the bundled entry points.
    history.replaceState(null, '', url)
    location.reload()
  } else if (replace) location.replace(url)
  else location.assign(url)
}
