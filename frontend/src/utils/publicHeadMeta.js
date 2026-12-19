const PUBLIC_ORIGIN = 'https://buaa-hep-hub.pages.dev'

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
  const cleanPath = path === '/' ? '/' : `/${String(path).replace(/^\/+|\/+$/g, '')}`
  const canonicalUrl = `${PUBLIC_ORIGIN}${cleanPath}`
  const isEn = String(locale || 'zh').toLowerCase().startsWith('en')

  if (title) document.title = title
  upsertLink('link[rel="canonical"]', { rel: 'canonical', href: canonicalUrl })
  upsertLink('link[rel="alternate"][hreflang="zh-CN"]', { rel: 'alternate', hreflang: 'zh-CN', href: canonicalUrl })
  upsertLink('link[rel="alternate"][hreflang="en"]', { rel: 'alternate', hreflang: 'en', href: `${canonicalUrl}?lang=en` })
  upsertLink('link[rel="alternate"][hreflang="x-default"]', { rel: 'alternate', hreflang: 'x-default', href: canonicalUrl })

  if (description) {
    upsertMeta('meta[name="description"]', 'name', 'description', description)
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', description)
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description)
  }
  if (title) {
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', title)
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title)
  }
  upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl)
  upsertMeta('meta[property="og:locale"]', 'property', 'og:locale', isEn ? 'en_US' : 'zh_CN')
}
