import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  sanitizeDemoHttpUrl,
  handleExtendedArxivDemoRoute,
  handleExtendedDemoRoute,
} from './demoExtendedHandlers.js'
import * as demoData from './demoData.js'

const STORAGE_KEYS = {
  SEMINARS: 's',
  PAPERS: 'p',
  NOTICES: 'n',
  BOOKS: 'b',
  LIBRARY: 'l',
  PENDING_IMPORTS: 'pi',
  TALKS: 't',
  SETTINGS: 'cfg',
  EMAILS: 'e',
  MAILBOX_CONFIG: 'mc',
  SMTP_CONFIG: 'sc',
  FEEDBACK: 'f',
  FAVORITES: 'fav',
}

describe('demoExtendedHandlers', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sanitizes HTTP(S) URLs and blocks javascript/data/control-char payloads', () => {
    expect(sanitizeDemoHttpUrl('https://arxiv.org/abs/2501.00001')).toBe('https://arxiv.org/abs/2501.00001')
    expect(sanitizeDemoHttpUrl('javascript:alert(1)')).toBe('')
    expect(sanitizeDemoHttpUrl('data:text/html,<script>1</script>')).toBe('')
    expect(sanitizeDemoHttpUrl('https://example.com/\r\nfoo')).toBe('')
  })

  it('prevents profile privilege escalation, book URL XSS, and malformed favorite URI crashes', () => {
    const mem = new Map()
    mem.set('labhub_user', { ...demoData.DEMO_MEMBERS[1] }) // non-admin member
    mem.set(STORAGE_KEYS.BOOKS, [{ id: 10, created_by_id: 2, title: 'QFT', url: 'https://example.com/qft' }])
    mem.set(STORAGE_KEYS.FAVORITES, [])

    const getStored = (k, fb) => (mem.has(k) ? mem.get(k) : fb)
    const setStored = (k, v) => mem.set(k, v)
    const respond = (data, status = 200) => ({ data, status })

    // 1. Profile PUT must block role/id/prototype mass assignment and sanitize avatar_url
    const profRes = handleExtendedDemoRoute({
      cleanUrl: '/api/account/profile',
      method: 'put',
      body: JSON.parse('{"name":"Updated","role":"admin","id":999,"can_manage_seminars":true,"avatar_url":"javascript:alert(1)","__proto__":{"polluted":true}}'),
      getParam: () => null,
      respond,
      STORAGE_KEYS,
      getStored,
      setStored,
      DEMO_TODAY: '2026-10-21',
      demoData,
    })
    expect(profRes.status).toBe(200)
    expect(profRes.data.name).toBe('Updated')
    expect(profRes.data.role).toBe('member')
    expect(profRes.data.id).toBe(2)
    expect(profRes.data.avatar_url).toBe('')
    expect(({}).polluted).toBeUndefined()

    // 2. Book POST & PUT must sanitize URL fields and block created_by_id overwrite
    const bookPost = handleExtendedDemoRoute({
      cleanUrl: '/api/resources/books',
      method: 'post',
      body: { title: 'Test Book', url: 'javascript:alert(1)', github_url: 'https://github.com/example/repo' },
      getParam: () => null,
      respond,
      STORAGE_KEYS,
      getStored,
      setStored,
      DEMO_TODAY: '2026-10-21',
      demoData,
    })
    expect(bookPost.data.url).toBe('')
    expect(bookPost.data.github_url).toBe('https://github.com/example/repo')

    const bookPut = handleExtendedDemoRoute({
      cleanUrl: '/api/resources/books/10',
      method: 'put',
      body: { created_by_id: 1, url: 'data:text/html,evil', title: 'Updated QFT' },
      getParam: () => null,
      respond,
      STORAGE_KEYS,
      getStored,
      setStored,
      DEMO_TODAY: '2026-10-21',
      demoData,
    })
    expect(bookPut.data.created_by_id).toBe(2)
    expect(bookPut.data.url).toBe('')
    expect(bookPut.data.title).toBe('Updated QFT')

    // 3. Favorites malformed percent-encoding returns 400 instead of throwing URIError
    const badFav = handleExtendedDemoRoute({
      cleanUrl: '/api/favorites/paper/%E0%A4%A',
      method: 'put',
      body: {},
      getParam: () => null,
      respond,
      STORAGE_KEYS,
      getStored,
      setStored,
      DEMO_TODAY: '2026-10-21',
      demoData,
    })
    expect(badFav.status).toBe(400)

    // 4. Scrape URL must not echo javascript: URL
    const scrapeRes = handleExtendedDemoRoute({
      cleanUrl: '/api/talks/scrape-url',
      method: 'post',
      body: { url: 'javascript:alert(1)' },
      getParam: () => null,
      respond,
      STORAGE_KEYS,
      getStored,
      setStored,
      DEMO_TODAY: '2026-10-21',
      demoData,
    })
    expect(scrapeRes.data.data.website_url).toBe('https://example.com/conf')

    // 5. Extended arXiv dismiss route handles malformed URI safely
    const arxivRes = handleExtendedArxivDemoRoute({
      cleanUrl: '/api/arxiv/discover/dismiss/%E0%A4%A',
      method: 'delete',
      body: {},
      respond,
      STORAGE_KEYS,
      getStored,
      setStored,
      DEMO_TODAY: '2026-10-21',
      papers: [],
      demoData,
      discoveryPresets: null,
    })
    expect(arxivRes.status).toBe(200)
  })
})
