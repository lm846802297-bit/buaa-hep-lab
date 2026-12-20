import { describe, expect, it } from 'vitest'
import { directions, publications, publicPeople, publicResources } from '../content/lab'
import { hepEvents } from '../content/hepEvents'
import { researchTopicBenchmarks } from '../content/researchTopicBenchmarks'
import { researchProjectTracks } from '../content/researchProjectGuide'
import { buildPublicSearchCorpus, countPublicSearchByGroups, searchPublicCorpus, splitSearchHighlights } from './publicSearch'

describe('publicSearch academic corpus and ranking', () => {
  it('indexes all verified public records across directions, papers, people, resources, HEP events, and portal pages', () => {
    const corpus = buildPublicSearchCorpus('zh')
    const publicFacultyCount = publicPeople.filter(p => p.visibility === 'public').length
    const portalPageCount = corpus.filter(item => item.group === 'page').length
    expect(portalPageCount).toBe(9)
    const facilityCount = Object.values(researchTopicBenchmarks).reduce((sum, b) => sum + (b.experiments?.length || 0), 0)
    const glossaryCount = Object.values(researchTopicBenchmarks).reduce((sum, b) => sum + (b.glossary?.length || 0), 0)
    const guideTrackCount = corpus.filter(item => item.group === 'guide').length
    expect(guideTrackCount).toBe(researchProjectTracks.length)
    const expectedTotal = directions.length + publications.length + publicFacultyCount + publicResources.length + hepEvents.length + facilityCount + glossaryCount + guideTrackCount + portalPageCount
    expect(corpus).toHaveLength(expectedTotal)
  })

  it('returns the five research directions when the query is empty', () => {
    const results = searchPublicCorpus('', { locale: 'zh' })
    expect(results).toHaveLength(5)
    expect(results.every(item => item.group === 'direction')).toBe(true)
  })

  it('matches papers by arXiv ID, English title terms, Chinese keywords, and portal pages', () => {
    const byId = searchPublicCorpus('2603.17237', { locale: 'en' })
    expect(byId.some(item => item.id === 'publication:2603.17237')).toBe(true)

    const byChinese = searchPublicCorpus('暗物质', { locale: 'zh' })
    expect(byChinese.some(item => item.id === 'direction:dark')).toBe(true)

    const byEvent = searchPublicCorpus('FCC Week', { locale: 'en' })
    expect(byEvent.some(item => item.group === 'event')).toBe(true)

    const byPortalPage = searchPublicCorpus('reproducibility', { locale: 'en' })
    expect(byPortalPage.some(item => item.to === '/tools')).toBe(true)

    const byGwCalc = searchPublicCorpus('LISA', { locale: 'en' })
    expect(byGwCalc.some(item => item.to === '/tools?tab=gw#hep-calculator')).toBe(true)

    const byColliderCalc = searchPublicCorpus('Asimov', { locale: 'zh' })
    expect(byColliderCalc.some(item => item.to === '/tools?tab=collider#hep-calculator')).toBe(true)

    const byKinCalc = searchPublicCorpus('vmin', { locale: 'en' })
    expect(byKinCalc.some(item => item.to === '/tools?tab=kinematics#hep-calculator')).toBe(true)

    const byGuide = searchPublicCorpus('科研 导航', { locale: 'zh' })
    expect(byGuide.some(item => item.to === '/guide')).toBe(true)

    const byCevns = searchPublicCorpus('CEνNS RELICS', { locale: 'zh' })
    expect(byCevns.some(item => item.to === '/tools?tab=cevns#hep-calculator')).toBe(true)

    const byAxion = searchPublicCorpus('KSVZ haloscope', { locale: 'en' })
    expect(byAxion.some(item => item.to === '/tools?tab=axion#hep-calculator')).toBe(true)

    const byFacility = searchPublicCorpus('PandaX-4T', { locale: 'en' })
    expect(byFacility.some(item => item.group === 'facility' && item.to === '/research/dark#topic-experiments')).toBe(true)

    const byGlossary = searchPublicCorpus('Thermal Freeze-Out', { locale: 'en' })
    expect(byGlossary.some(item => item.group === 'glossary' && item.to === '/research/dark#topic-glossary')).toBe(true)

    const byCevnsTrack = searchPublicCorpus('neutrino-cevns-nsi', { locale: 'zh' })
    expect(byCevnsTrack.some(item => item.group === 'guide' && item.to === '/guide?track=neutrino-cevns-nsi')).toBe(true)

    const byAxionTrack = searchPublicCorpus('axion-uldm-precision', { locale: 'en' })
    expect(byAxionTrack.some(item => item.group === 'guide' && item.to === '/guide?track=axion-uldm-precision')).toBe(true)
  })

  it('keeps the English search corpus free of unintended CJK leaks and supports English event/city queries', () => {
    const corpusEn = buildPublicSearchCorpus('en')
    const cjk = /[\u4e00-\u9fff]/
    for (const item of corpusEn) {
      if (item.group === 'person') continue // intentional bilingual faculty name format: English (中文)
      const visible = `${item.title} ${item.subtitle} ${item.badge} ${item.snippet}`
      expect(cjk.test(visible), `EN search leak on ${item.id}: ${visible}`).toBe(false)
    }

    const beijingHits = searchPublicCorpus('Beijing', { locale: 'en' })
    expect(beijingHits.some(item => item.group === 'event')).toBe(true)

    const futureColliderHits = searchPublicCorpus('Future Colliders', { locale: 'en' })
    expect(futureColliderHits.some(item => item.id === 'event:fcc-week-2027')).toBe(true)

    const arxivPrefixed = searchPublicCorpus('arXiv:2603.17237', { locale: 'en' })
    expect(arxivPrefixed[0]?.id).toBe('publication:2603.17237')
  })

  it('supports scoped group filtering and safe highlight segment splitting', () => {
    const pubOnly = searchPublicCorpus('dark', { locale: 'en', groups: ['publication'], limit: 10 })
    expect(pubOnly.length).toBeGreaterThan(0)
    expect(pubOnly.every(item => item.group === 'publication')).toBe(true)

    const emptyEventBrowse = searchPublicCorpus('', { locale: 'zh', groups: ['event'], limit: 6 })
    expect(emptyEventBrowse).toHaveLength(6)
    expect(emptyEventBrowse.every(item => item.group === 'event')).toBe(true)

    const segs = splitSearchHighlights('Axion Haloscope Search', 'axion search')
    expect(segs.filter(s => s.match).map(s => s.text.toLowerCase())).toEqual(['axion', 'search'])
    expect(segs.map(s => s.text).join('')).toBe('Axion Haloscope Search')
  })

  it('computes accurate per-group match counts for search scope tabs', () => {
    const emptyCounts = countPublicSearchByGroups('', { locale: 'zh' })
    expect(emptyCounts.total).toBe(222)
    expect(emptyCounts.byGroup.publication).toBeGreaterThan(100)

    const dmCounts = countPublicSearchByGroups('dark matter', { locale: 'en' })
    expect(dmCounts.total).toBeGreaterThan(0)
    const sum = Object.values(dmCounts.byGroup).reduce((a, b) => a + b, 0)
    expect(sum).toBe(dmCounts.total)
    expect(dmCounts.byGroup.publication).toBeGreaterThan(0)
  })
})
