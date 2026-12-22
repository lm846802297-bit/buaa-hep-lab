import { afterEach, describe, expect, it, vi } from 'vitest'
import { normalizePublicCanonicalPath, syncPublicHeadMeta } from './publicHeadMeta'

describe('utils/publicHeadMeta', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('normalizes canonical paths by stripping query, hash, control chars, and traversal segments', () => {
    expect(normalizePublicCanonicalPath('/')).toBe('/')
    expect(normalizePublicCanonicalPath('/publications/')).toBe('/publications')
    expect(normalizePublicCanonicalPath('/publications?category=dark#list')).toBe('/publications')
    expect(normalizePublicCanonicalPath('/research/dark-matter/../neutrino//')).toBe('/research/neutrino')
    expect(normalizePublicCanonicalPath('/events\r\n?lang=en')).toBe('/events')
    expect(normalizePublicCanonicalPath('/../../../etc/passwd')).toBe('/etc/passwd')
  })

  it('upserts canonical, hreflang (without double ?), and OG/Twitter tags idempotently', () => {
    const elements = []
    const makeEl = (tag) => {
      const attrs = {}
      return {
        tag,
        attrs,
        setAttribute: (k, v) => { attrs[k] = String(v) },
        getAttribute: (k) => attrs[k] ?? null,
      }
    }
    const findBySelector = (selector) => {
      if (selector === 'link[rel="canonical"]') return elements.find((e) => e.tag === 'link' && e.attrs.rel === 'canonical') || null
      const hreflang = selector.match(/^link\[rel="alternate"\]\[hreflang="([^"]+)"\]$/)
      if (hreflang) return elements.find((e) => e.tag === 'link' && e.attrs.rel === 'alternate' && e.attrs.hreflang === hreflang[1]) || null
      const meta = selector.match(/^meta\[(name|property)="([^"]+)"\]$/)
      if (meta) return elements.find((e) => e.tag === 'meta' && e.attrs[meta[1]] === meta[2]) || null
      return null
    }

    const mockDoc = {
      title: '',
      head: {
        querySelector: vi.fn(findBySelector),
        appendChild: vi.fn((el) => { elements.push(el) }),
      },
      createElement: vi.fn((tag) => makeEl(tag)),
    }
    vi.stubGlobal('document', mockDoc)

    syncPublicHeadMeta({
      path: '/publications?category=dark#top',
      title: 'Publications\r\n | BUAA HEP',
      description: 'Selected papers',
      locale: 'en-US',
    })

    expect(mockDoc.title).toBe('Publications | BUAA HEP')
    expect(findBySelector('link[rel="canonical"]').attrs.href).toBe('https://buaa-hep-hub.pages.dev/publications')
    expect(findBySelector('link[rel="alternate"][hreflang="en"]').attrs.href).toBe(
      'https://buaa-hep-hub.pages.dev/publications?lang=en',
    )
    expect(findBySelector('meta[property="og:locale"]').attrs.content).toBe('en_US')
    expect(findBySelector('meta[name="description"]').attrs.content).toBe('Selected papers')

    const countAfterFirst = elements.length
    syncPublicHeadMeta({ path: '/publications', title: 'Updated', locale: 'zh' })
    expect(elements.length).toBe(countAfterFirst)
    expect(findBySelector('meta[property="og:locale"]').attrs.content).toBe('zh_CN')
  })
})
