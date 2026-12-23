import { describe, expect, it } from 'vitest'
import {
  topicSectionCopyEn,
  topicVisualAltsEn,
  researchTopicDetailsEn,
  researchTopicDeepGuidesEn,
  researchTopicResourcesEn,
} from './researchTopicsEn.js'
import { directions } from './publicHomeData.js'
import { researchTopicResources } from './researchTopicDetails.js'

describe('researchTopicsEn', () => {
  it('provides complete English topic copy, visual alts, details, deep guides, and resource translations', () => {
    expect(Object.keys(topicSectionCopyEn).length).toBeGreaterThan(0)
    expect(Object.keys(topicVisualAltsEn).length).toBeGreaterThan(0)
    for (const d of directions) {
      expect(researchTopicDetailsEn[d.id], `Missing EN details for ${d.id}`).toBeTruthy()
      expect(researchTopicDeepGuidesEn[d.id], `Missing EN deep guide for ${d.id}`).toBeTruthy()
    }
    for (const r of researchTopicResources) {
      const en = researchTopicResourcesEn[r.id]
      expect(en, `Missing EN resource translation for ${r.id}`).toBeTruthy()
      expect(en.category && en.description).toBeTruthy()
    }
  })
})
