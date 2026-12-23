import { describe, expect, it } from 'vitest'
import { hydratePublicPublication, hydratePublicPublications } from './publicationHydrate.js'

describe('publicationHydrate', () => {
  it('hydrates defaults cleanly and blocks unsafe URL protocols or control characters', () => {
    expect(hydratePublicPublication(null)).toBeNull()
    expect(hydratePublicPublications(null)).toEqual([])

    const hydrated = hydratePublicPublication({
      id: '2508.13276',
      year: 2025,
      category: 'dark',
      tags: ['Dark Matter', 'LLP'],
      title: 'Test Paper',
      authors: ['Xiao-Ping Wang'],
      inspire: '2999999',
      source_url: 'javascript:alert(1)',
      code_url: 'https://github.com/example/code',
      slides_url: 'data:text/html,<script>1</script>',
      model_url: 'https://example.com/model\n',
    }, { last_verified_at: '2026-10-20', featured: false })

    expect(hydrated.source_url).toBe('https://arxiv.org/abs/2508.13276')
    expect(hydrated.inspire_url).toBe('https://inspirehep.net/literature/2999999')
    expect(hydrated.code_url).toBe('https://github.com/example/code')
    expect(hydrated.slides_url).toBeUndefined()
    expect(hydrated.model_url).toBeUndefined()
    expect(hydrated.tag).toBe('Dark Matter · LLP')
    expect(hydrated.featured).toBe(false)

    const list = hydratePublicPublications([null, { id: '2501.00001', year: 2025, category: 'neutrino', title: 'A', authors: [] }])
    expect(list).toHaveLength(1)
    expect(list[0].source_url).toBe('https://arxiv.org/abs/2501.00001')
  })
})
