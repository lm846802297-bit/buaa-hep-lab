import { describe, expect, it } from 'vitest'
import {
  directionTranslationsEn,
  publicationCategoryLabelsEn,
  resourceCategoryLabelsEn,
  resourceDescriptionsEn,
  peopleTranslationsEn,
  featuredPublicationSummariesEn,
  featuredPublicationCitationTitles,
} from './publicHomeEnContent.js'
import { directions, featuredPublications } from './publicHomeData.js'

describe('publicHomeEnContent', () => {
  it('provides English translations covering all 5 directions and featured publications', () => {
    for (const d of directions) {
      expect(directionTranslationsEn[d.id], `Missing EN direction ${d.id}`).toBeTruthy()
    }
    expect(Object.keys(publicationCategoryLabelsEn).length).toBeGreaterThanOrEqual(5)
    expect(Object.keys(resourceCategoryLabelsEn).length).toBeGreaterThan(0)
    expect(Object.keys(resourceDescriptionsEn).length).toBeGreaterThan(0)
    expect(Object.keys(peopleTranslationsEn).length).toBeGreaterThan(0)
    expect(Object.keys(featuredPublicationSummariesEn).length).toBeGreaterThan(0)
    expect(Object.keys(featuredPublicationCitationTitles).length).toBeGreaterThan(0)
    for (const p of featuredPublications) {
      expect(featuredPublicationSummariesEn[p.id] || p.summaryEn).toBeTruthy()
    }
  })
})
