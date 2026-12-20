import { describe, expect, it } from 'vitest'
import { directions } from './lab'
import { researchProjectTracks } from './researchProjectGuide'
import { researchTopicBenchmarks } from './researchTopicBenchmarks'
import { learningTopics } from './learning'

describe('researchTopicBenchmarks', () => {
  const validTrackIds = new Set(researchProjectTracks.map(t => t.id))
  const validTabs = new Set(['units', 'kinematics', 'gw', 'collider', 'cevns', 'axion', 'arxiv'])
  const validLearningIds = new Set(learningTopics.map(t => t.id))

  it('covers all five public research directions with 4 facilities and 4 glossary terms each', () => {
    expect(Object.keys(researchTopicBenchmarks).sort()).toEqual(directions.map(d => d.id).sort())
    for (const dir of directions) {
      const entry = researchTopicBenchmarks[dir.id]
      expect(entry).toBeTruthy()
      expect(validTrackIds.has(entry.guideTrackId)).toBe(true)
      expect(validTabs.has(entry.toolsTab)).toBe(true)
      expect(validLearningIds.has(entry.learningTopicId)).toBe(true)
      expect(entry.experiments).toHaveLength(4)
      expect(entry.glossary).toHaveLength(4)
      for (const exp of entry.experiments) {
        expect(exp.name.trim().length).toBeGreaterThan(1)
        expect(exp.nameEn || exp.name).not.toMatch(/[\u4e00-\u9fff]/)
        expect(exp.locationZh.trim().length).toBeGreaterThan(2)
        expect(exp.locationEn.trim().length).toBeGreaterThan(2)
        expect(exp.mediumZh.trim().length).toBeGreaterThan(2)
        expect(exp.mediumEn.trim().length).toBeGreaterThan(2)
        expect(exp.channelZh.trim().length).toBeGreaterThan(2)
        expect(exp.channelEn.trim().length).toBeGreaterThan(2)
        expect(exp.regimeZh.trim().length).toBeGreaterThan(2)
        expect(exp.regimeEn.trim().length).toBeGreaterThan(2)
      }
      for (const term of entry.glossary) {
        expect(term.termZh.trim().length).toBeGreaterThan(1)
        expect(term.termEn.trim().length).toBeGreaterThan(1)
        expect(term.symbol.trim().length).toBeGreaterThan(0)
        expect(term.defZh.trim().length).toBeGreaterThan(5)
        expect(term.defEn.trim().length).toBeGreaterThan(5)
      }
    }
  })
})
