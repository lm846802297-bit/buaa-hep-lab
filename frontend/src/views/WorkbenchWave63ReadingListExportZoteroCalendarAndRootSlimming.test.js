import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { buildArxivMarkdownDigest, buildArxivIdsList } from '../utils/arxivDiscoveryPresets'
import { isValidCalendarDate, normalizeIsoDate } from '../../functions/api/utils/params'
import { sanitizeOrderedDateRange } from '../../functions/api/routes/scheduleImports'
import {
  sanitizeZoteroCollectionKey,
  sanitizeZoteroCreators,
  sanitizeZoteroTags,
  ZOTERO_LIMITS,
} from '../../functions/api/routes/zotero'
import { isDemoMode } from '../mock/isDemoFlag'
import { isDemoMode as isDemoModeFromBarrel, initDemoAuth, switchDemoRole } from '../mock/isDemo'

const ROOT = resolve(__dirname, '../..')
const readText = (rel) => readFileSync(resolve(ROOT, rel), 'utf8')

describe('Wave 63: Reading-list MD/IDs export + bugfix, calendar/Zotero API guards, and root bundle slimming', () => {
  it('Stage 1: fixes CopySavedDigest ReferenceError, supports custom digest heading, and adds MD download + IDs copy', () => {
    const sample = [
      {
        arxiv_id: '2602.04118v2',
        title: 'Axion Dark Matter Searches',
        authors: ['Alice Smith', 'Bob Lee'],
        primary_category: 'hep-ph',
        published_date: '2026-02-10',
        match_score: 91,
        matched_directions: ['暗物质与暗扇区'],
        matched_keywords: ['axion'],
      },
    ]
    const defaultDigest = buildArxivMarkdownDigest(sample)
    expect(defaultDigest).toContain('# arXiv 推荐文献清单（1 篇）')
    const readingDigest = buildArxivMarkdownDigest(sample, { heading: '稍后精读清单（1 篇）' })
    expect(readingDigest).toContain('# 稍后精读清单（1 篇）')
    expect(readingDigest).toContain('Axion Dark Matter Searches')
    expect(buildArxivIdsList(sample)).toBe('arXiv:2602.04118')

    const panel = readText('src/components/ArxivDiscoveryPanel.vue')
    expect(panel).not.toContain('activeDirections.value')
    expect(panel).not.toContain('customKeywords.value')
    expect(panel).toContain('download-saved-digest-btn')
    expect(panel).toContain('下载精读 .md')
    expect(panel).toContain('handleDownloadSavedDigest')
    expect(panel).toContain('arxiv-reading-list-${dateTag}.md')
    expect(panel).toContain('copy-saved-ids-btn')
    expect(panel).toContain('复制精读编号')
    expect(panel).toContain('handleCopySavedIds')
    expect(panel).toContain('clearTimeout(copiedSavedIdsTimer)')
  })

  it('Stage 2A: validates real calendar ISO dates in params.ts and scheduleImports.ts', () => {
    expect(isValidCalendarDate(2024, 2, 29)).toBe(true)
    expect(isValidCalendarDate(2026, 2, 29)).toBe(false)
    expect(isValidCalendarDate(2026, 2, 31)).toBe(false)
    expect(isValidCalendarDate(2026, 13, 1)).toBe(false)
    expect(normalizeIsoDate('2026-09-19')).toBe('2026-09-19')
    expect(normalizeIsoDate('2026-02-30')).toBe('')
    expect(normalizeIsoDate('2026-13-45')).toBe('')
    expect(normalizeIsoDate('not-a-date')).toBe('')

    expect(sanitizeOrderedDateRange('2026-02-30', '2026-03-01')).toEqual({
      startDate: '',
      endDate: '2026-03-01',
    })
    expect(sanitizeOrderedDateRange('2026-05-10', '2026-05-01')).toEqual({
      startDate: '2026-05-10',
      endDate: '2026-05-10',
    })
    const sched = readText('functions/api/routes/scheduleImports.ts')
    expect(sched).toContain("import { normalizeIsoDate, parsePositiveIntId")
  })

  it('Stage 2B: validates Zotero collection_key, bounds creators/tags, and redacts raw upstream errors', () => {
    expect(sanitizeZoteroCollectionKey('')).toBe('')
    expect(sanitizeZoteroCollectionKey('AB12CD34')).toBe('AB12CD34')
    expect(sanitizeZoteroCollectionKey('../bad key!')).toBeNull()
    expect(sanitizeZoteroCollectionKey('A'.repeat(40))).toBeNull()

    const manyAuthors = Array.from({ length: 140 }, (_, i) => `Author${i} ${'X'.repeat(240)}`)
    const creators = sanitizeZoteroCreators(manyAuthors)
    expect(creators).toHaveLength(ZOTERO_LIMITS.maxAuthors)
    expect((creators[0].firstName + ' ' + creators[0].lastName).length).toBeLessThanOrEqual(ZOTERO_LIMITS.maxAuthorNameLength)

    const manyTags = ['LabOrbit', 'arxiv', 'HEP-PH', 'hep-ph', ...Array.from({ length: 80 }, (_, i) => `tag-${i}-${'Y'.repeat(120)}`)]
    const tags = sanitizeZoteroTags(manyTags, true)
    expect(tags).toHaveLength(ZOTERO_LIMITS.maxTags)
    expect(tags.filter((t) => t.tag.toLowerCase() === 'hep-ph')).toHaveLength(1)
    expect(tags.every((t) => t.tag.length <= ZOTERO_LIMITS.maxTagLength)).toBe(true)

    const zotero = readText('functions/api/routes/zotero.ts')
    expect(zotero).not.toContain('：${errText}')
    expect(zotero).not.toContain('${JSON.stringify(failed)}`')
    expect(zotero).toContain("console.error('Zotero upstream HTTP error:'")
    expect(zotero).toContain("console.error('Zotero item rejected by upstream:'")
  })

  it('Stage 3: splits isDemoFlag from DEMO_MEMBERS across root chunks and gates WorldlineEffects mount', () => {
    expect(isDemoModeFromBarrel).toBe(isDemoMode)
    expect(typeof initDemoAuth).toBe('function')
    expect(typeof switchDemoRole).toBe('function')

    const flagSrc = readText('src/mock/isDemoFlag.js')
    expect(flagSrc).not.toContain('demoMembers')

    for (const rel of [
      'src/App.vue',
      'src/router/index.js',
      'src/components/DemoModeBanner.vue',
      'src/views/HomeView.vue',
      'src/api/client.js',
      'src/utils/midAutumn.js',
      'src/utils/nationalDay.js',
      'src/utils/schedule.js',
      'src/utils/scheduleCore.js',
    ]) {
      const src = readText(rel)
      expect(src, `${rel} must import isDemoMode from isDemoFlag`).toContain("mock/isDemoFlag")
      expect(src, `${rel} must not statically import mock/isDemo`).not.toMatch(/from\s+['"][^'"]*mock\/isDemo(?:\.js)?['"]/)
    }

    const appSrc = readText('src/App.vue')
    expect(appSrc).toContain('shouldMountWorldlineEffects')
    expect(appSrc).toContain("route.path === '/style'")
    expect(appSrc).toContain('worldlineEffectsLoaded')
    expect(appSrc).toContain('<template v-if="worldlineEffectsLoaded"><WorldlineEffects /></template>')
  })
})
