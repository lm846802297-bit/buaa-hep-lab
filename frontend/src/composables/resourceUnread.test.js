import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { favoritesMock, getBooksMock } = vi.hoisted(() => ({
  favoritesMock: vi.fn(),
  getBooksMock: vi.fn(),
}))

vi.mock('../api/client', () => ({
  personalApi: { favorites: favoritesMock },
  resourceApi: { getBooks: getBooksMock },
}))

import {
  computeUnreadBooks,
  hasAnyResourceUnread,
  refreshResourceUnread,
  useResourceUnread,
} from './resourceUnread'

describe('composables/resourceUnread', () => {
  let store = {}

  beforeEach(() => {
    store = { laborbit_token: 'tok-12345678', laborbit_user: JSON.stringify({ id: 7 }) }
    favoritesMock.mockReset()
    getBooksMock.mockReset()
    vi.stubGlobal('localStorage', {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v) },
      removeItem: (k) => { delete store[k] },
    })
    vi.stubGlobal('window', { dispatchEvent: vi.fn() })
    vi.stubGlobal('CustomEvent', class {
      constructor(type, init) {
        this.type = type
        this.detail = init?.detail
      }
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('accurately counts distinct string-ID unread books and ignores corrupted/prototype viewed records', () => {
    store['laborbit_resource_viewed_records_7_12345678'] = '["not-an-object"]'
    const books = [
      { id: 'book-a', category: '教材', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-02-01T00:00:00Z' },
      { id: 'book-b', category: '工具', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-02-02T00:00:00Z' },
      { id: 'toString', category: '论文', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-02-03T00:00:00Z' },
    ]
    const favs = [
      { kind: 'book', target: 'book-a', saved_at: '2026-01-10T00:00:00Z' },
      { kind: 'book', target: 'book-b', saved_at: '2026-01-10T00:00:00Z' },
      { kind: 'book', target: 'toString', saved_at: '2026-01-10T00:00:00Z' },
    ]

    const res = computeUnreadBooks(books, favs)
    expect(res.unreadCount).toBe(3)
    expect(res.preferredCategory).toBe('教材')
  })

  it('refreshes unread state via API, marks viewed safely, and handles restricted storage', async () => {
    favoritesMock.mockResolvedValueOnce([{ kind: 'book', target: '10', saved_at: '2026-01-01T00:00:00Z' }])
    getBooksMock.mockResolvedValueOnce([
      { id: 10, category: '笔记', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-03-01T00:00:00Z' },
    ])

    await refreshResourceUnread()
    const api = useResourceUnread()
    expect(hasAnyResourceUnread()).toBe(true)
    expect(api.isBookUnread(10)).toBe(true)

    api.markBookAsViewed(10)
    expect(api.isBookUnread(10)).toBe(false)
    expect(hasAnyResourceUnread()).toBe(false)

    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('SecurityError') },
    })
    await expect(api.refresh()).resolves.toBeUndefined()
    expect(api.unreadResourceCount.value).toBe(0)
  })
})
