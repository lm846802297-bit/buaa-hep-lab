import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { resetPublicLocaleForTest, setPublicLocale } from './publicLocaleState'
import {
  HERO_VISUAL_MODE_KEY,
  publicHeroVisualModes,
  usePublicHeroVisual,
} from './usePublicHeroVisual'

describe('composables/usePublicHeroVisual', () => {
  afterEach(() => {
    resetPublicLocaleForTest('zh')
    vi.unstubAllGlobals()
  })

  it('switches hero visual captions by locale and clamps invalid mode writes to blueprint', async () => {
    const store = {}
    vi.stubGlobal('localStorage', {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v) },
    })

    const { heroVisualModes, heroVisualMode, activeHeroVisual } = usePublicHeroVisual()
    expect(heroVisualModes).toBe(publicHeroVisualModes)
    expect(activeHeroVisual.value.label).toBe('蓝图叠加')

    setPublicLocale('en')
    expect(activeHeroVisual.value.label).toBe('Blueprint Overlay')

    heroVisualMode.value = 'removed-invalid-mode'
    await nextTick()
    expect(store[HERO_VISUAL_MODE_KEY]).toBe('blueprint')
    expect(activeHeroVisual.value.id).toBe('blueprint')
  })
})
