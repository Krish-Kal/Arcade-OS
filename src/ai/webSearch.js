const GOOGLE_SEARCH = 'https://www.google.com/search?q='

export function getDirectWebUrl(value) {
  const candidate = String(value || '').trim()
  if (!candidate || /\s/.test(candidate)) return null

  if (/^https?:\/\//i.test(candidate)) {
    try {
      const url = new URL(candidate)
      return ['http:', 'https:'].includes(url.protocol) ? url.toString() : null
    } catch {
      return null
    }
  }

  if (!/^(?:www\.)?(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z]{2,}(?::\d{1,5})?(?:[/?#][^\s]*)?$/i.test(candidate)) return null
  try {
    return new URL(`https://${candidate}`).toString()
  } catch {
    return null
  }
}

export function resolveWebTarget(value) {
  const query = String(value || '').trim()
  const directUrl = getDirectWebUrl(query)
  return directUrl
    ? { url: directUrl, kind: 'url' }
    : { url: `${GOOGLE_SEARCH}${encodeURIComponent(query)}`, kind: 'search' }
}

export async function openExternalUrl(rawUrl, browser = 'chrome') {
  let url
  try {
    url = new URL(rawUrl)
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported URL protocol')
  } catch (error) {
    return { success: false, error: error.message || 'Invalid URL' }
  }

  const arcadeOS = typeof window !== 'undefined' ? window.arcadeOS : null
  if (arcadeOS) {
    const open = browser === 'edge' ? arcadeOS.ai?.openInEdge : arcadeOS.ai?.openInChrome
    if (!open) return { success: false, error: 'External browser opening is unavailable.' }
    return open(url.toString())
  }

  window.open(url.toString(), '_blank', 'noopener,noreferrer')
  return { success: true }
}
