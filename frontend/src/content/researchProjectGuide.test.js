import { describe, expect, it } from 'vitest'
import { researchProjectTracks } from './researchProjectGuide.js'

describe('content/researchProjectGuide', () => {
  it('exports bilingual research tracks with valid stages, tasks, and safe HTTPS/relative links', () => {
    expect(researchProjectTracks.length).toBeGreaterThanOrEqual(5)
    const ids = new Set()
    for (const track of researchProjectTracks) {
      expect(ids.has(track.id)).toBe(false)
      ids.add(track.id)
      expect(track.titleZh && track.titleEn).toBeTruthy()
      expect(Array.isArray(track.stages) && track.stages.length > 0).toBe(true)
      for (const stage of track.stages) {
        expect(Array.isArray(stage.tasks) && stage.tasks.length > 0).toBe(true)
        for (const link of stage.links || []) {
          expect(link.labelZh && link.labelEn).toBeTruthy()
          if (link.href !== undefined) {
            expect(link.href, `Unsafe external track link ${link.href}`).toMatch(/^https:\/\//)
          } else {
            expect(link.to, `Unsafe internal track route ${link.to}`).toMatch(/^\//)
          }
        }
      }
    }
  })
})
