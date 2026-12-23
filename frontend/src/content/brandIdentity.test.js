import { describe, expect, it } from 'vitest'
import { publicBrandIdentity } from './brandIdentity.js'

describe('brandIdentity', () => {
  it('exports frozen bilingual brand metadata', () => {
    expect(Object.isFrozen(publicBrandIdentity)).toBe(true)
    expect(publicBrandIdentity.name).toBe('引力之外')
    expect(publicBrandIdentity.fractionMark).toBe('1/6')
    expect(publicBrandIdentity.englishDescriptor.length).toBeGreaterThan(10)
    expect(publicBrandIdentity.chineseDescriptor.length).toBeGreaterThan(5)
  })
})
