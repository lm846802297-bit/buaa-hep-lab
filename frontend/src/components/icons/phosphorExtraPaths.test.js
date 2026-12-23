import { describe, expect, it } from 'vitest'
import { PHOSPHOR_EXTRA_PATHS } from './phosphorExtraPaths.js'
import { PHOSPHOR_CORE_PATHS } from './phosphorCorePaths.js'

const SAFE_PATH_RE = /^[MmZzLlHhVvCcSsQqTtAa0-9.,\s+-]+$/

describe('phosphorExtraPaths', () => {
  it('exports strictly geometric deferred SVG paths with zero key overlap against core paths', () => {
    const entries = Object.entries(PHOSPHOR_EXTRA_PATHS)
    expect(entries.length).toBeGreaterThanOrEqual(20)
    for (const [name, d] of entries) {
      expect(name.startsWith('Ph')).toBe(true)
      expect(Object.prototype.hasOwnProperty.call(PHOSPHOR_CORE_PATHS, name)).toBe(false)
      expect(d, `Invalid SVG path for ${name}`).toMatch(SAFE_PATH_RE)
    }
  })
})
