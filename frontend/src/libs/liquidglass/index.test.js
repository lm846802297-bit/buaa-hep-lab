import { describe, expect, it } from 'vitest'
import { DEFAULTS, LiquidGlass, invalidateFontEmbedCache } from './index.js'

describe('libs/liquidglass/index.js exports contract', () => {
  it('exports DEFAULTS, LiquidGlass class, and invalidateFontEmbedCache helper', () => {
    expect(DEFAULTS).toBeTypeOf('object')
    expect(DEFAULTS.blurAmount).toBeTypeOf('number')
    expect(DEFAULTS.opacity).toBe(1)
    expect(typeof LiquidGlass).toBe('function')
    expect(typeof invalidateFontEmbedCache).toBe('function')
    expect(() => invalidateFontEmbedCache()).not.toThrow()
  })
})
