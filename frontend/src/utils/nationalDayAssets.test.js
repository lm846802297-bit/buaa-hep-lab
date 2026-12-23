import { describe, expect, it } from 'vitest'
import {
  BALLOON_SVG_PATH,
  NATIONAL_DAY_FLAGS,
  buildNationalDayBalloons,
} from './nationalDayAssets.js'

describe('nationalDayAssets', () => {
  it('exports valid SVG path, flags, and builds balloons safely with malformed or short palettes', () => {
    expect(BALLOON_SVG_PATH.startsWith('M')).toBe(true)
    expect(NATIONAL_DAY_FLAGS.length).toBe(9)

    const standard = buildNationalDayBalloons(['#ff0000', '#00ff00'])
    expect(standard).toHaveLength(10)
    expect(standard[0].color).toBe('#ff0000')
    expect(standard[0].glow).toBe('rgba(255, 0, 0, 0.45)')
    expect(standard[1].color).toBe('#00ff00')
    expect(standard[1].glow).toBe('rgba(0, 255, 0, 0.45)')

    const fallback = buildNationalDayBalloons(['not-hex', null, 'url(javascript:alert(1))'])
    expect(fallback).toHaveLength(10)
    for (const b of fallback) {
      expect(b.color).toBe('#e11d48')
      expect(b.glow).toMatch(/^rgba\(225, 29, 72, 0\.4/)
    }

    expect(buildNationalDayBalloons(null)).toHaveLength(10)
  })
})
