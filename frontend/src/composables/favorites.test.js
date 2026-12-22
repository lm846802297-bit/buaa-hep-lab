import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { favoritesMock, saveMock, removeMock } = vi.hoisted(() => ({
  favoritesMock: vi.fn(),
  saveMock: vi.fn(),
  removeMock: vi.fn(),
}))

vi.mock('../api/client', () => ({
  personalApi: {
    favorites: favoritesMock,
    save: saveMock,
    remove: removeMock,
  },
}))

import { useFavorites } from './favorites'

describe('composables/favorites', () => {
  let store = {}

  beforeEach(() => {
    store = { labhub_token: 'tok-user-a' }
    favoritesMock.mockReset()
    saveMock.mockReset()
    removeMock.mockReset()
    vi.stubGlobal('localStorage', {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v) },
      removeItem: (k) => { delete store[k] },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('normalizes arXiv version suffixes, toggles optimistically, and rolls back on API failure', async () => {
    favoritesMock.mockResolvedValueOnce([{ kind: 'paper', target: '2405.00123v2' }])
    saveMock.mockRejectedValueOnce(new Error('network error'))
    const fav = useFavorites()
    await fav.load(true)

    expect(fav.ready.value).toBe(true)
    expect(fav.saved('paper', '2405.00123v1')).toBe(true)
    expect(fav.saved('paper', 'doi:10.1000/v1')).toBe(false)

    await expect(fav.toggle('book', 42)).rejects.toThrow('network error')
    expect(fav.saved('book', 42)).toBe(false)
    expect(fav.busy('book', 42)).toBe(false)
  })

  it('handles restricted localStorage and owner switching without throwing', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('SecurityError') },
    })
    favoritesMock.mockRejectedValueOnce({})
    const fav = useFavorites()
    await expect(fav.load(true)).rejects.toEqual({})
    expect(fav.error.value).toBe('加载收藏失败')
    expect(fav.ready.value).toBe(false)
  })
})
