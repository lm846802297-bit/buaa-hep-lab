import { describe, expect, it } from 'vitest'
import { MID_AUTUMN_MOONCAKES } from './midAutumnAssets.js'

describe('midAutumnAssets', () => {
  it('exports well-formed mooncake animation presets with unique sequential IDs', () => {
    expect(MID_AUTUMN_MOONCAKES.length).toBe(11)
    MID_AUTUMN_MOONCAKES.forEach((item, idx) => {
      expect(item.id).toBe(idx + 1)
      expect(item.left).toBeGreaterThanOrEqual(0)
      expect(item.left).toBeLessThanOrEqual(100)
      expect(item.size).toBeGreaterThan(0)
      expect(item.fallDuration).toBeGreaterThan(0)
      expect(item.opacity).toBeGreaterThan(0)
      expect(item.opacity).toBeLessThanOrEqual(1)
    })
  })
})
