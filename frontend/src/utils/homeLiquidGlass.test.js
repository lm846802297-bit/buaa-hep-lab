import { describe, expect, it, vi } from 'vitest'
import { HOME_LIQUID_GLASS_DEFAULTS, initHomeLiquidGlass } from './homeLiquidGlass.js'

describe('homeLiquidGlass', () => {
  it('returns null when invalid, root missing, or no glass cards exist, and initializes when present', () => {
    const LiquidGlass = { init: vi.fn(() => ({ destroy: vi.fn() })) }

    expect(initHomeLiquidGlass({ LiquidGlass, root: null, isValid: () => true })).toBeNull()
    expect(initHomeLiquidGlass({ LiquidGlass, root: { querySelectorAll: () => [{}] }, isValid: () => false })).toBeNull()
    expect(initHomeLiquidGlass({ LiquidGlass, root: { querySelectorAll: () => [] }, isValid: () => true })).toBeNull()

    const cards = [{ id: 1 }, { id: 2 }]
    const root = { querySelectorAll: vi.fn(() => cards) }
    const instance = initHomeLiquidGlass({ LiquidGlass, root, isValid: () => true })
    expect(instance).not.toBeNull()
    expect(LiquidGlass.init).toHaveBeenCalledWith({
      root,
      glassElements: cards,
      defaults: HOME_LIQUID_GLASS_DEFAULTS,
    })
  })
})
