import { describe, expect, it } from 'vitest'
import { researchTopicDetails, researchTopicResources } from './researchTopicDetails.js'
import { directions } from './publicHomeData.js'

describe('researchTopicDetails', () => {
  it('covers all 5 research directions and exports unique safe HTTPS topic resources', () => {
    for (const d of directions) {
      expect(researchTopicDetails[d.id], `Missing topic detail for ${d.id}`).toBeTruthy()
    }
    expect(Array.isArray(researchTopicResources)).toBe(true)
    expect(researchTopicResources.length).toBeGreaterThanOrEqual(10)
    const seen = new Set()
    for (const r of researchTopicResources) {
      expect(r.id && !seen.has(r.id), `Duplicate or empty resource id ${r.id}`).toBe(true)
      seen.add(r.id)
      expect(r.name && r.category && r.description).toBeTruthy()
      expect(r.url, `Unsafe resource URL ${r.url}`).toMatch(/^https:\/\//)
    }
  })
})
