import { describe, expect, it } from 'vitest'
import { hepEvents, hepEventSources, hepEventRegions, hepEventTypes, hepDeadlineTypes, selectHepEvents } from './hepEvents'

describe('HEP events discovery', () => {
  const today = '2026-11-30'

  it('combines region, event type, and multi-term search', () => {
    const found = selectHepEvents(hepEvents, { today, region: 'international', type: 'school', search: '  SuSy 韩国 ' })
    expect(found.map(event => event.id)).toEqual(['pre-susy-2027'])
    expect(selectHepEvents(hepEvents, { today, region: 'mainland', type: 'school' }).map(event => event.id))
      .toEqual(['pearl-river-2026', 'haikou-ai-qc-2026'])
  })

  it('retains ongoing events, excludes ended events and lists by start date', () => {
    const found = selectHepEvents(hepEvents, { today: '2027-07-02' })
    expect(found.map(event => event.id)).toEqual(['phystev-2027', 'mcnet-2027'])
  })

  it('requires distinct IDs, organizer links and ordered, typed dates', () => {
    expect(new Set(hepEvents.map(event => event.id)).size).toBe(hepEvents.length)
    for (const event of hepEvents) {
      expect(Object.hasOwn(hepEventTypes, event.type)).toBe(true)
      expect(Object.hasOwn(hepEventRegions, event.region)).toBe(true)
      expect(event.topics.length).toBeGreaterThan(0)
      expect(event.end >= event.start).toBe(true)
      const dates = [event.start, event.end, event.checkedOn, ...(event.deadlines || []).map(deadline => deadline.date)]
      for (const date of dates) expect(new Date(date).toISOString().slice(0, 10)).toBe(date)
      for (const deadline of event.deadlines || []) {
        expect(Object.hasOwn(hepDeadlineTypes, deadline.kind)).toBe(true)
        expect(new URL(deadline.url).protocol).toBe('https:')
      }
    }
    for (const { url } of [...hepEvents, ...hepEventSources]) {
      expect(new URL(url).protocol).toBe('https:')
    }
  })
})
