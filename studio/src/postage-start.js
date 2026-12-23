import { normalizeStamp, pendingStamp } from './postage.js'

// Running a local copy or a fork must not connect to the invitation service.
if (
  location.origin === 'https://charleskeeling65.github.io' &&
  location.pathname.startsWith('/FloraFold/') &&
  !document.querySelector('meta[name="gift-server"]')?.content
) {
  const meta = document.createElement('meta')
  meta.name = 'gift-stamps'
  meta.content =
    'https://florafold-d6gza5lssc576ba39-1307535894.ap-shanghai.app.tcloudbase.com'
  document.head.append(meta)

  // The fragment never goes to Pages. Remove it before loading the studio.
  const stamp = normalizeStamp(
    /^#stamp-([A-Z2-9]{20})$/.exec(location.hash)?.[1],
  )
  if (stamp) {
    history.replaceState(
      null,
      '',
      location.pathname + location.search + '#blank',
    )
    try {
      sessionStorage.setItem(pendingStamp, stamp)
      meta.dataset.scanned = 'true'
    } catch {
      meta.dataset.scanned = 'manual'
    }
  }
}
