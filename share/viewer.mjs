import { createHash } from 'node:crypto'

export function secureViewer(html) {
  const script = html.match(/<script>(.*?)<\/script>/s)[1]
  const hash = createHash('sha256').update(script).digest('base64')
  return {
    html,
    csp: `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`,
  }
}
