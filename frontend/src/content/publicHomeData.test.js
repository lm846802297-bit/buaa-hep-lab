import { describe, expect, it } from 'vitest'
import {
  lab,
  advisorProfile,
  collaborators,
  directions,
  publicationCategories,
  publicResourceCheckedAt,
  publicResources,
  totalPublicationsCount,
  featuredPublications,
  featuredPublicationsById,
} from './publicHomeData.js'

describe('publicHomeData', () => {
  it('exports valid homepage profile, 5 research directions, resources, and featured publications index', () => {
    expect(lab.shortName).toBe('BUAA · HEP')
    expect(advisorProfile.name.length).toBeGreaterThan(0)
    expect(Array.isArray(collaborators)).toBe(true)
    expect(directions).toHaveLength(5)
    expect(publicationCategories.length).toBeGreaterThanOrEqual(5)
    expect(publicResourceCheckedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(totalPublicationsCount).toBeGreaterThanOrEqual(featuredPublications.length)
    for (const r of publicResources) {
      expect(r.url.startsWith('https://')).toBe(true)
    }
    for (const p of featuredPublications) {
      expect(featuredPublicationsById[p.id]).toBe(p)
      expect(p.source_url.startsWith('https://')).toBe(true)
    }
  })
})
