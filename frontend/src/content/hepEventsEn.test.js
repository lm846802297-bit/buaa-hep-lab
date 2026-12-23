import { describe, expect, it } from 'vitest'
import {
  hepEventSourceLabelsEn,
  hepEventTopicsEn,
  hepEventCitiesEn,
  hepEventNamesEn,
  hepEventPlatformsEn,
  hepEventFundingNotesEn,
  hepEventSpeakersEn,
  localizeHepEventEn,
  localizeHepSourceEn,
} from './hepEventsEn.js'

describe('hepEventsEn', () => {
  it('localizes known events and sources while blocking prototype-key lookup leakage', () => {
    expect(Object.keys(hepEventSourceLabelsEn).length).toBeGreaterThan(0)
    expect(Object.keys(hepEventTopicsEn).length).toBeGreaterThan(0)
    expect(Object.keys(hepEventCitiesEn).length).toBeGreaterThan(0)
    expect(Object.keys(hepEventNamesEn).length).toBeGreaterThan(0)
    expect(Object.keys(hepEventPlatformsEn).length).toBeGreaterThan(0)
    expect(Object.keys(hepEventFundingNotesEn).length).toBeGreaterThan(0)
    expect(Object.keys(hepEventSpeakersEn).length).toBeGreaterThan(0)

    const ev = localizeHepEventEn({
      id: 'luojia-hep-2026',
      name: '珞珈会',
      city: '中国武汉',
      speaker: '尹航',
      platform: '腾讯会议',
      fundingNote: '免注册费',
      topics: ['constructor', 'toString'],
    })
    expect(ev.name).toBe('2026 Luojia High Energy Physics Workshop')
    expect(ev.city).toBe('Wuhan, China')
    expect(ev.speaker).toBe('Hang Yin')
    expect(ev.platform).toBe('Tencent Meeting (VooV)')
    expect(ev.topics).toEqual(['constructor', 'toString'])

    // Prototype keys must never return Object.prototype functions
    const protoEv = localizeHepEventEn({
      id: 'constructor',
      name: 'Fallback Name',
      city: 'toString',
      speaker: 'valueOf',
      platform: '__proto__',
      fundingNote: 'hasOwnProperty',
    })
    expect(protoEv.name).toBe('Fallback Name')
    expect(protoEv.city).toBe('toString')
    expect(protoEv.speaker).toBe('valueOf')
    expect(protoEv.platform).toBe('__proto__')
    expect(protoEv.fundingNote).toBe('hasOwnProperty')

    const protoSrc = localizeHepSourceEn({ url: 'constructor', label: 'Original' })
    expect(protoSrc.label).toBe('Original')
    expect(localizeHepEventEn(null)).toBeNull()
    expect(localizeHepSourceEn(null)).toBeNull()
  })
})
