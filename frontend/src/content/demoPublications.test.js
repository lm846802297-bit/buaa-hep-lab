import { describe, expect, it } from 'vitest'
import { demoPublications, demoPublicationsById } from './demoPublications.js'

describe('demoPublications', () => {
  it('hydrates demo publication subset with valid arXiv HTTPS URLs and complete ID index', () => {
    expect(demoPublications.length).toBeGreaterThanOrEqual(7)
    for (const p of demoPublications) {
      expect(p.id).toMatch(/^\d{4}\.\d{4,5}$/)
      expect(p.source_url.startsWith('https://')).toBe(true)
      expect(demoPublicationsById[p.id]).toBe(p)
    }
  })
})
