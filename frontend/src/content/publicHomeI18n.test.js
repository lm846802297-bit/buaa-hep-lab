import { describe, expect, it } from 'vitest'
import { SUPPORTED_LOCALES, publicHomeI18n } from './publicHomeI18n.js'

describe('publicHomeI18n', () => {
  it('exposes frozen zh/en locale list and matching top-level homepage dictionaries', () => {
    expect(Object.isFrozen(SUPPORTED_LOCALES)).toBe(true)
    expect(SUPPORTED_LOCALES).toEqual(['zh', 'en'])
    expect(Object.keys(publicHomeI18n.zh).sort()).toEqual(Object.keys(publicHomeI18n.en).sort())
  })
})
