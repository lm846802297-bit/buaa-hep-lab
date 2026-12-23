import { describe, expect, it } from 'vitest'
import {
  publications,
  publicContentIndexCheckedAt,
  publicPeople,
  publicSeminarSeries,
  publicEvents,
  totalPublicationsCount,
  featuredPublications,
} from './lab.js'

describe('lab', () => {
  it('exports consistent publication catalog, counts, people, and verified HTTPS URLs', () => {
    expect(publicContentIndexCheckedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(publications.length).toBe(totalPublicationsCount)
    expect(featuredPublications.length).toBeGreaterThan(0)
    expect(publicPeople.length).toBeGreaterThan(0)
    expect(Array.isArray(publicSeminarSeries)).toBe(true)
    expect(Array.isArray(publicEvents)).toBe(true)
    const ids = new Set()
    for (const p of publications) {
      expect(ids.has(p.id), `Duplicate publication ID ${p.id}`).toBe(false)
      ids.add(p.id)
      expect(p.source_url.startsWith('https://')).toBe(true)
    }
  })
})
