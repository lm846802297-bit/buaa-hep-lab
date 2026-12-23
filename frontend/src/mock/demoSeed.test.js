import { afterEach, describe, expect, it, vi } from 'vitest'
import { seedDemoStorageWithData } from './demoSeed.js'
import * as demoData from './demoData.js'

const KEYS = {
  VERSION: 'v',
  SEMINARS: 'sem',
  PAPERS: 'pap',
  NOTICES: 'not',
  RESOURCES_CATEGORIES: 'cat',
  BOOKS: 'bk',
  LIBRARY: 'lib',
  PENDING_IMPORTS: 'imp',
  TALKS: 'tlk',
  SETTINGS: 'set',
  EMAILS: 'eml',
  FEEDBACK: 'fb',
  FAVORITES: 'fav',
  MAILBOX_CONFIG: 'mbx',
  SMTP_CONFIG: 'smtp',
}

describe('demoSeed', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('seeds all demo storage keys, respects version unless forced, and survives storage quota errors', () => {
    const map = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
    })

    seedDemoStorageWithData(KEYS, demoData, false)
    expect(map.get(KEYS.VERSION)).toBe('buaa-hep-1')
    expect(JSON.parse(map.get(KEYS.SEMINARS)).length).toBeGreaterThan(0)
    expect(JSON.parse(map.get(KEYS.FAVORITES)).length).toBeGreaterThan(0)

    map.set(KEYS.SEMINARS, '[]')
    seedDemoStorageWithData(KEYS, demoData, false)
    expect(map.get(KEYS.SEMINARS)).toBe('[]')

    seedDemoStorageWithData(KEYS, demoData, true)
    expect(JSON.parse(map.get(KEYS.SEMINARS)).length).toBeGreaterThan(0)

    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('QuotaExceededError') },
      setItem: () => { throw new Error('QuotaExceededError') },
    })
    expect(() => seedDemoStorageWithData(KEYS, demoData, true)).not.toThrow()
  })
})
