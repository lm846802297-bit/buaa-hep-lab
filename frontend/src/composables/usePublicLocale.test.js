import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  closePublicSearch,
  openPublicSearch,
  resetPublicLocaleForTest,
  setPublicLocale,
  togglePublicLocale,
  usePublicLocale,
} from './usePublicLocale'

describe('usePublicLocale', () => {
  const storage = new Map()

  beforeEach(() => {
    storage.clear()
    vi.stubGlobal('window', {
      location: { search: '' },
      localStorage: {
        getItem: key => (storage.has(key) ? storage.get(key) : null),
        setItem: (key, val) => storage.set(key, String(val)),
      },
    })
    vi.stubGlobal('document', {
      documentElement: { lang: 'zh-CN', dataset: {} },
    })
    resetPublicLocaleForTest('zh')
  })

  afterEach(() => {
    resetPublicLocaleForTest('zh')
    closePublicSearch()
    vi.unstubAllGlobals()
  })

  it('defaults to zh and switches cleanly between zh and en', () => {
    const { locale, isEn, t } = usePublicLocale()
    expect(locale.value).toBe('zh')
    expect(isEn.value).toBe(false)
    expect(t('nav.publications')).toBe('代表成果')

    setPublicLocale('en')
    expect(locale.value).toBe('en')
    expect(isEn.value).toBe(true)
    expect(t('nav.publications')).toBe('Publications')
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dataset.publicLocale).toBe('en')
    expect(storage.get('buaa_hep_public_locale')).toBe('en')

    togglePublicLocale()
    expect(locale.value).toBe('zh')
    expect(document.documentElement.lang).toBe('zh-CN')
  })

  it('ignores unsupported locale codes and manages search modal state', () => {
    const { locale, searchModalOpen } = usePublicLocale()
    setPublicLocale('fr')
    expect(locale.value).toBe('zh')

    expect(searchModalOpen.value).toBe(false)
    openPublicSearch()
    expect(searchModalOpen.value).toBe(true)
    closePublicSearch()
    expect(searchModalOpen.value).toBe(false)
  })
})
