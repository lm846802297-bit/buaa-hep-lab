import { describe, expect, it } from 'vitest'
import { PHOSPHOR_CORE_PATHS, PHOSPHOR_FILL_PATHS, PHOSPHOR_REGULAR_PATHS } from './phosphorPaths.js'
import { PHOSPHOR_EXTRA_PATHS } from './phosphorExtraPaths.js'

describe('phosphorPaths', () => {
  it('merges core and extra Phosphor paths into PHOSPHOR_REGULAR_PATHS cleanly', () => {
    const coreKeys = Object.keys(PHOSPHOR_CORE_PATHS)
    const extraKeys = Object.keys(PHOSPHOR_EXTRA_PATHS)
    const regularKeys = Object.keys(PHOSPHOR_REGULAR_PATHS)
    expect(regularKeys.length).toBe(coreKeys.length + extraKeys.length)
    expect(Object.keys(PHOSPHOR_FILL_PATHS).length).toBeGreaterThanOrEqual(3)
  })
})
