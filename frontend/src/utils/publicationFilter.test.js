import { describe, expect, it } from 'vitest'
import { matchesAuthorFilter, filterPublications } from './publicationFilter.js'

const SAMPLE_PAPERS = [
  {
    id: '2501.00001',
    title: 'Beta Dark Matter',
    authors: ['Xiao-Ping Wang', 'Jia Liu'],
    categories: ['dark'],
    year: 2025,
    status: 'published',
    featured: true,
    arxivSubmitted: '2025-01-10',
    tags: ['axion'],
  },
  {
    id: '2402.00002',
    title: 'Alpha Collider Probes',
    authors: ['Xiao-Ping Wang', 'Other Author'],
    categories: ['collider'],
    year: 2024,
    status: 'preprint',
    featured: false,
    arxivSubmitted: '2024-02-15',
    tags: ['lhc'],
  },
  null,
]

describe('publicationFilter', () => {
  it('matches author presets and custom author substrings safely', () => {
    expect(matchesAuthorFilter(null, 'xpwang')).toBe(false)
    expect(matchesAuthorFilter(SAMPLE_PAPERS[0], 'both')).toBe(true)
    expect(matchesAuthorFilter(SAMPLE_PAPERS[1], 'both')).toBe(false)
    expect(matchesAuthorFilter(SAMPLE_PAPERS[1], 'xpwang')).toBe(true)
    expect(matchesAuthorFilter(SAMPLE_PAPERS[1], 'jialiu')).toBe(false)
    expect(matchesAuthorFilter(SAMPLE_PAPERS[1], 'other')).toBe(true)
  })

  it('filters by category, query (stripping arXiv:), status, featured, and sorts safely', () => {
    expect(filterPublications(null)).toEqual([])
    expect(filterPublications(SAMPLE_PAPERS, { query: 'arXiv:2501.00001 axion' })).toHaveLength(1)
    expect(filterPublications(SAMPLE_PAPERS, { category: 'collider', status: 'preprint' })).toHaveLength(1)
    expect(filterPublications(SAMPLE_PAPERS, { featuredOnly: true })).toHaveLength(1)

    const byTitle = filterPublications(SAMPLE_PAPERS, { sort: 'title' })
    expect(byTitle.map((p) => p.id)).toEqual(['2402.00002', '2501.00001'])

    const oldest = filterPublications(SAMPLE_PAPERS, { sort: 'oldest' })
    expect(oldest.map((p) => p.id)).toEqual(['2402.00002', '2501.00001'])
  })
})
