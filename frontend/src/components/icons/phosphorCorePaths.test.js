import { describe, expect, it } from 'vitest'
import { PHOSPHOR_CORE_PATHS, PHOSPHOR_FILL_PATHS } from './phosphorCorePaths.js'

const SAFE_PATH_RE = /^[MmZzLlHhVvCcSsQqTtAa0-9.,\s+-]+$/

describe('phosphorCorePaths', () => {
  it('exports strictly geometric SVG path strings for core and fill Phosphor icons', () => {
    expect(Object.keys(PHOSPHOR_CORE_PATHS).length).toBeGreaterThanOrEqual(20)
    expect(Object.keys(PHOSPHOR_FILL_PATHS).length).toBeGreaterThanOrEqual(3)
    for (const [name, d] of [...Object.entries(PHOSPHOR_CORE_PATHS), ...Object.entries(PHOSPHOR_FILL_PATHS)]) {
      expect(name.startsWith('Ph')).toBe(true)
      expect(d, `Invalid SVG path for ${name}`).toMatch(SAFE_PATH_RE)
    }
  })
})
