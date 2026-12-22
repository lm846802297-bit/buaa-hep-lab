import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  closePublicSearch,
  normalizeLocale,
  openPublicSearch,
  resetPublicLocaleForTest,
  searchModalOpen,
  setPublicLocale,
  togglePublicLocale,
  usePublicLocaleState,
} from './publicLocaleState'

describe('composables/publicLocaleState', () => {
  afterEach(() => {
    resetPublicLocaleForTest('zh')
    closePublicSearch()
    vi.unstubAllGlobals()
  })

  it('normalizes supported locales and rejects control characters or unknown codes', () => {
    expect(normalizeLocale('en')).toBe('en')
    expect(normalizeLocale('en-US')).toBe('en')
    expect(normalizeLocale('zh-CN')).toBe('zh')
    expect(normalizeLocale('en\r\n')).toBeNull()
    expect(normalizeLocale('fr-FR')).toBeNull()
    expect(normalizeLocale(null)).toBeNull()
  })

  it('updates locale, document lang, storage, and search modal state safely', () => {
    const store = {}
    const docEl = { lang: '', dataset: {} }
    vi.stubGlobal('window', {
      localStorage: {
        setItem: (k, v) => { store[k] = v },
      },
    })
    vi.stubGlobal('document', { documentElement: docEl })

    const state = usePublicLocaleState()
    expect(setPublicLocale('en-GB')).toBe('en')
    expect(state.isEn.value).toBe(true)
    expect(docEl.lang).toBe('en')
    expect(docEl.dataset.publicLocale).toBe('en')
    expect(store.buaa_hep_public_locale).toBe('en')

    expect(setPublicLocale('invalid')).toBe('en')
    expect(togglePublicLocale()).toBe('zh')
    expect(state.isEn.value).toBe(false)

    openPublicSearch()
    expect(searchModalOpen.value).toBe(true)
    closePublicSearch()
    expect(searchModalOpen.value).toBe(false)
  })
})
