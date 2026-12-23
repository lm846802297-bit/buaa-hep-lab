import { describe, expect, it } from 'vitest'
import { researchTopicDeepGuides } from './researchTopicDeepGuides.js'
import { directions } from './publicHomeData.js'

describe('researchTopicDeepGuides', () => {
  it('provides deep guide sections for all 5 research directions', () => {
    for (const d of directions) {
      expect(researchTopicDeepGuides[d.id], `Missing deep guide for ${d.id}`).toBeTruthy()
    }
  })
})
