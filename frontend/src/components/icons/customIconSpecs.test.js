import { describe, expect, it } from 'vitest'
import { CUSTOM_ICON_SPECS } from './customIconSpecs.js'

const SAFE_PATH_RE = /^[MmZzLlHhVvCcSsQqTtAa0-9.,\s+-]+$/

describe('customIconSpecs', () => {
  it('defines valid viewBoxes and strictly geometric SVG path data with no script/markup injection', () => {
    const entries = Object.entries(CUSTOM_ICON_SPECS)
    expect(entries.length).toBeGreaterThanOrEqual(7)
    for (const [name, spec] of entries) {
      expect(name.startsWith('Icon')).toBe(true)
      expect(spec.viewBox).toMatch(/^-?\d+(?:\s+-?\d+){3}$/)
      expect(Array.isArray(spec.paths) && spec.paths.length > 0).toBe(true)
      for (const p of spec.paths) {
        const d = Array.isArray(p) ? p[0] : p
        expect(d, `Invalid SVG path in ${name}`).toMatch(SAFE_PATH_RE)
      }
    }
  })
})
