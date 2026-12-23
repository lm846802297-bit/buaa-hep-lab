import { describe, expect, it } from 'vitest'
import { publicHomeI18nZh } from './publicHomeI18nZh.js'

describe('publicHomeI18nZh', () => {
  it('exports non-empty Chinese homepage chrome, hero, and navigation strings', () => {
    expect(publicHomeI18nZh.nav).toBeTruthy()
    expect(publicHomeI18nZh.hero).toBeTruthy()
    expect(Object.keys(publicHomeI18nZh).length).toBeGreaterThanOrEqual(5)
  })
})
