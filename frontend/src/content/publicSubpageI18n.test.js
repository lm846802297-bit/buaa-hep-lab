import { describe, expect, it } from 'vitest'
import { publicSubpageI18n } from './publicSubpageI18n.js'

function collectLeafPaths(obj, prefix = '') {
  const out = []
  for (const [k, v] of Object.entries(obj)) {
    const p = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) out.push(...collectLeafPaths(v, p))
    else out.push(p)
  }
  return out.sort()
}

describe('publicSubpageI18n', () => {
  it('maintains 100% zh/en recursive key parity across all public subpages', () => {
    expect(collectLeafPaths(publicSubpageI18n.zh)).toEqual(collectLeafPaths(publicSubpageI18n.en))
  })
})
