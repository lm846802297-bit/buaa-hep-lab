const PUBLIC_ORIGIN = 'https://buaa-hep-hub.pages.dev'
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/g

export function normalizePublicCanonicalPath(path = '/') {
  const raw = typeof path === 'string' ? path : String(path ?? '/')
  const withoutControls = raw.replace(CONTROL_CHAR_RE, '').trim()
  const pathOnly = withoutControls.split(/[?#]/, 1)[0].replace(/\\/g, '/')
  const segments = []
  for (const seg of pathOnly.split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') {
      segments.pop()
      continue
    }
    segments.push(seg)
  }
  return segments.length ? `/${segments.join('/')}` : '/'
}

function upsertMeta(selector, attrName, attrValue, content) {
  if (typeof document === 'undefined' || !document.head) return
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertLink(selector, attrs) {
  if (typeof document === 'undefined' || !document.head) return
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement('link')
    document.head.appendChild(el)
  }
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v)
  }
}

export function syncPublicHeadMeta({ path = '/', title = '', description = '', locale = 'zh' } = {}) {
  if (typeof document === 'undefined' || !document.head) return
  const cleanPath = normalizePublicCanonicalPath(path)
  const canonicalUrl = `${PUBLIC_ORIGIN}${cleanPath}`
  const isEn = String(locale || 'zh').toLowerCase().startsWith('en')
  const cleanTitle = typeof title === 'string' ? title.replace(CONTROL_CHAR_RE, '').trim() : ''
  const cleanDesc = typeof description === 'string' ? description.replace(CONTROL_CHAR_RE, '').trim() : ''

  if (cleanTitle) document.title = cleanTitle
  upsertLink('link[rel="canonical"]', { rel: 'canonical', href: canonicalUrl })
  upsertLink('link[rel="alternate"][hreflang="zh-CN"]', { rel: 'alternate', hreflang: 'zh-CN', href: canonicalUrl })
  upsertLink('link[rel="alternate"][hreflang="en"]', { rel: 'alternate', hreflang: 'en', href: `${canonicalUrl}?lang=en` })
  upsertLink('link[rel="alternate"][hreflang="x-default"]', { rel: 'alternate', hreflang: 'x-default', href: canonicalUrl })

  if (cleanDesc) {
    upsertMeta('meta[name="description"]', 'name', 'description', cleanDesc)
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', cleanDesc)
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', cleanDesc)
  }
  if (cleanTitle) {
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', cleanTitle)
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', cleanTitle)
  }
  upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl)
  upsertMeta('meta[property="og:locale"]', 'property', 'og:locale', isEn ? 'en_US' : 'zh_CN')
}
