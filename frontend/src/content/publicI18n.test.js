import { describe, expect, it } from 'vitest'
import { SUPPORTED_LOCALES, publicI18n } from './publicI18n.js'

function collectLeafPaths(obj, prefix = '') {
  const out = []
  for (const [k, v] of Object.entries(obj)) {
    const p = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) out.push(...collectLeafPaths(v, p))
    else out.push(p)
  }
  return out.sort()
}

describe('publicI18n', () => {
  it('composes homepage and subpage dictionaries with 100% zh/en key-tree parity', () => {
    expect(SUPPORTED_LOCALES).toEqual(['zh', 'en'])
    expect(collectLeafPaths(publicI18n.zh)).toEqual(collectLeafPaths(publicI18n.en))
  })
})
