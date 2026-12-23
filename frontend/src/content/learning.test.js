import { describe, expect, it } from 'vitest'
import {
  learningRevision,
  learningSources,
  learningTopics,
  reproductionChecklist,
} from './learning.js'

describe('content/learning', () => {
  it('exports valid revision metadata, HTTPS sources, topics referencing known sources, and 8-item checklist', () => {
    expect(learningRevision.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(reproductionChecklist).toHaveLength(8)
    const sourceIds = new Set()
    for (const s of learningSources) {
      expect(sourceIds.has(s.id)).toBe(false)
      sourceIds.add(s.id)
      expect(s.url.startsWith('https://')).toBe(true)
    }
    expect(learningTopics.length).toBeGreaterThan(0)
    for (const t of learningTopics) {
      for (const sec of t.sections || []) {
        for (const sid of sec.sources || []) {
          expect(sourceIds.has(sid), `Unknown learning source ${sid}`).toBe(true)
        }
      }
    }
  })
})
