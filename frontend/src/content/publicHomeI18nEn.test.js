import { describe, expect, it } from 'vitest'
import { publicHomeI18nEn } from './publicHomeI18nEn.js'
import { publicHomeI18nZh } from './publicHomeI18nZh.js'

function collectLeafPaths(obj, prefix = '') {
  const out = []
  for (const [k, v] of Object.entries(obj)) {
    const p = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) out.push(...collectLeafPaths(v, p))
    else out.push(p)
  }
  return out.sort()
}

describe('publicHomeI18nEn', () => {
  it('maintains 100% recursive key parity with publicHomeI18nZh', () => {
    expect(collectLeafPaths(publicHomeI18nEn)).toEqual(collectLeafPaths(publicHomeI18nZh))
  })
})
