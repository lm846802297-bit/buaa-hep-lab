import { describe, expect, it } from 'vitest'
import { hepEvents, hepEventSources, hepEventRegions, hepEventTypes, hepEventFormats, hepDeadlineTypes, selectHepEvents } from './hepEvents'

describe('HEP events discovery', () => {
  const today = '2026-11-30'

  it('combines region, event type, and multi-term search', () => {
    const found = selectHepEvents(hepEvents, { today, region: 'international', type: 'school', search: '  SuSy 韩国 ' })
    expect(found.map(event => event.id)).toEqual(['pre-susy-2027'])
    expect(selectHepEvents(hepEvents, { today, region: 'mainland', type: 'school' }).map(event => event.id))
      .toEqual(['pearl-river-2026', 'haikou-ai-qc-2026', 'tdli-inpac-winter-school-2027'])
  })

  it('finds Beijing talks without dropping them from mainland and filters remote access independently', () => {
    const ids = rows => rows.map(event => event.id)
    const beijingTalks = [
      'pku-lhcb-symmetry-tests-2026',
      'pku-kiaa-fuzzy-dark-matter-dwarfs-2026',
      'pku-pinn-generative-models-2026',
      'pku-onshell-gravitational-waveforms-2026',
      'itp-kajino-2026',
      'ihep-string-bootstrap-2026',
      'itp-higgs-scalars-2026',
      'kiaa-neutron-stars-2026',
      'kiaa-gravity-eft-2026',
    ]
    const mainlandTalks = ['ihep-dark-freezeout-2026', ...beijingTalks]
    expect(ids(selectHepEvents(hepEvents, { today, region: 'beijing', type: 'talk' }))).toEqual(beijingTalks)
    expect(ids(selectHepEvents(hepEvents, { today, region: 'mainland', type: 'talk' }))).toEqual(mainlandTalks)
    expect(ids(selectHepEvents(hepEvents, { today, format: 'online', search: 'Duhr' }))).toEqual(['universe-plus-duhr-2026'])
    const hybrid = { ...hepEvents.find(event => event.id === 'kiaa-neutron-stars-2026'), format: 'hybrid', platform: '腾讯会议' }
    expect(ids(selectHepEvents([hybrid], { today, format: 'online', region: 'beijing', search: '腾讯会议' }))).toEqual([hybrid.id])
    expect(selectHepEvents(hepEvents, { today: '2026-12-03', format: 'online', search: 'Duhr' })).toEqual([])
  })

  it('retains ongoing events, excludes ended events and lists by start date', () => {
    const found = selectHepEvents(hepEvents, { today: '2027-07-02' })
    expect(found.map(event => event.id)).toEqual(['phystev-2027', 'mcnet-2027', 'expanding-horizons-2027'])
  })

  it('requires distinct IDs, organizer links and ordered, typed dates', () => {
    expect(new Set(hepEvents.map(event => event.id)).size).toBe(hepEvents.length)
    for (const event of hepEvents) {
      expect(Object.hasOwn(hepEventTypes, event.type)).toBe(true)
      expect(Object.hasOwn(hepEventRegions, event.region)).toBe(true)
      if (event.format) expect(Object.hasOwn(hepEventFormats, event.format)).toBe(true)
      if (event.venueCity === 'beijing') expect(event.region).toBe('mainland')
      if (event.localStart) {
        expect(event.localStart).toMatch(/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/)
        expect(() => new Intl.DateTimeFormat('en', { timeZone: event.timeZone })).not.toThrow()
        expect(event.timeZone).toBeTruthy()
      }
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
