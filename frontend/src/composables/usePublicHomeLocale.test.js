import { afterEach, describe, expect, it } from 'vitest'
import { publicHomeEnMessages, registerPublicHomeEnMessages } from './publicHomeEnRegistry'
import { resetPublicLocaleForTest, setPublicLocale } from './publicLocaleState'
import { usePublicHomeLocale } from './usePublicHomeLocale'

describe('composables/usePublicHomeLocale', () => {
  afterEach(() => {
    resetPublicLocaleForTest('zh')
    publicHomeEnMessages.value = null
  })

  it('resolves nested i18n keys in zh/en and blocks prototype-chain traversal in t()', () => {
    registerPublicHomeEnMessages({
      hero: { title: 'Beyond Gravity' },
    })
    const { t, isEn } = usePublicHomeLocale()

    expect(isEn.value).toBe(false)
    expect(t('__proto__', 'fallback')).toBe('fallback')
    expect(t('constructor', 'fallback')).toBe('fallback')
    expect(t('toString', 'fallback')).toBe('fallback')
    expect(t('hero.constructor', 'fallback')).toBe('fallback')

    setPublicLocale('en')
    expect(isEn.value).toBe(true)
    expect(t('hero.title')).toBe('Beyond Gravity')
    expect(t('hero.missing', 'Default Text')).toBe('Default Text')
  })
})
