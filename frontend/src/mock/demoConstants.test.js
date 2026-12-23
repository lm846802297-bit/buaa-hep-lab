import { describe, expect, it } from 'vitest'
import { DEMO_BASE_DATE_STR } from './demoConstants.js'

describe('demoConstants', () => {
  it('exports a valid ISO calendar anchor date', () => {
    expect(DEMO_BASE_DATE_STR).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(Number.isFinite(Date.parse(`${DEMO_BASE_DATE_STR}T12:00:00+08:00`))).toBe(true)
  })
})
