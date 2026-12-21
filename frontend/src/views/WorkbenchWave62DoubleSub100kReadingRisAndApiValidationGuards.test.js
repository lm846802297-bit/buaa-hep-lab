import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { publicI18n } from '../content/publicI18n'
import { publicHomeI18n } from '../content/publicHomeI18n'
import { publicSubpageI18n } from '../content/publicSubpageI18n'
import { usePublicHomeLocale } from '../composables/usePublicHomeLocale'
import { usePublicLocale, resetPublicLocaleForTest } from '../composables/usePublicLocale'
import { parseSingleTalkFields } from '../../functions/api/routes/talks'
import { sanitizeNoticeDates } from '../../functions/api/routes/notices'

const ROOT = resolve(__dirname, '../..')
const readText = (rel) => readFileSync(resolve(ROOT, rel), 'utf8')

function collectKeys(obj, prefix = '') {
  const keys = []
  for (const [k, v] of Object.entries(obj || {})) {
    const p = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v, p))
    } else {
      keys.push(p)
    }
  }
  return keys.sort()
}

describe('Wave 62: Double <100 KB public i18n split, reading-list RIS/MD export parity, and backend date/time/ID validation', () => {
  it('Stage 1: ArxivDiscoveryPanel wires reading-list RIS export, Markdown copy, and timer cleanup', () => {
    const panel = readText('src/components/ArxivDiscoveryPanel.vue')
    expect(panel).toContain('export-saved-ris-btn')
    expect(panel).toContain('导出精读 .ris')
    expect(panel).toContain('handleExportSavedRis')
    expect(panel).toContain('arxiv-reading-list-${dateTag}.ris')
    expect(panel).toContain('copy-saved-digest-btn')
    expect(panel).toContain('复制精读清单')
    expect(panel).toContain('handleCopySavedDigest')
    expect(panel).toContain('clearTimeout(copiedSavedDigestTimer)')
  })

  it('Stage 2A: talks.ts parseSingleTalkFields rejects impossible calendar dates and out-of-range afternoon times', () => {
    const valid = parseSingleTalkFields('学术报告：暗物质探测\n时间：2026年09月19日 下午 2:30\n地点：沙河主楼C511')
    expect(valid.date).toBe('2026-09-19')
    expect(valid.time).toBe('14:30')

    const validHalf = parseSingleTalkFields('时间：2026-10-08 晚上 7点半')
    expect(validHalf.date).toBe('2026-10-08')
    expect(validHalf.time).toBe('19:30')

    const invalidTime = parseSingleTalkFields('时间：2026-09-19 下午 25:00')
    expect(invalidTime.date).toBe('2026-09-19')
    expect(invalidTime.time).toBe('')

    const invalidMinute = parseSingleTalkFields('时间：2026-09-19 下午 3:75')
    expect(invalidMinute.time).toBe('')

    const invalidDate = parseSingleTalkFields('时间：2026-13-45 下午 2:00')
    expect(invalidDate.date).toBe('')
    expect(invalidDate.time).toBe('14:00')

    const invalidFeb = parseSingleTalkFields('时间：2026-02-30')
    expect(invalidFeb.date).toBe('')

    const invalidShort = parseSingleTalkFields('时间：13月99日')
    expect(invalidShort.date).toBe('')
  })

  it('Stage 2B: notices.ts sanitizeNoticeDates rejects impossible dates and clamps leap-day rollovers', () => {
    const bogus = sanitizeNoticeDates('2026-13-45', '2026-02-30')
    expect(bogus.startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(bogus.startDate).not.toBe('2026-13-45')
    expect(bogus.endDate).toBe('')

    const bogusMd = sanitizeNoticeDates('13-99', '14月40日')
    expect(bogusMd.startDate).not.toContain('-13-')
    expect(bogusMd.endDate).toBe('')

    const leapRollover = sanitizeNoticeDates('2024-02-29', '2024-03-05')
    expect(leapRollover.startDate).toMatch(/^\d{4}-02-(28|29)$/)
    const [y, m, d] = leapRollover.startDate.split('-').map(Number)
    const dt = new Date(Date.UTC(y, m - 1, d))
    expect(dt.getUTCMonth() + 1).toBe(m)
    expect(dt.getUTCDate()).toBe(d)
  })

  it('Stage 2C: papers.ts uses parsePositiveIntId for numeric paper_id lookups', () => {
    const papers = readText('functions/api/utils/papers.ts')
    expect(papers).toContain("import { fetchWithTimeout, parsePositiveIntId } from './params'")
    expect(papers).toContain('const numericPaperId = parsePositiveIntId(inputStr)')
    expect(papers).not.toContain('bind(parseInt(inputStr, 10))')
  })

  it('Stage 3: splits publicI18n into publicHomeI18n + publicSubpageI18n with 100% parity and decouples homepage graph', () => {
    expect(collectKeys(publicHomeI18n.zh)).toEqual(collectKeys(publicHomeI18n.en))
    expect(collectKeys(publicSubpageI18n.zh)).toEqual(collectKeys(publicSubpageI18n.en))
    expect(collectKeys(publicI18n.zh)).toEqual(collectKeys(publicI18n.en))

    for (const subKey of ['peoplePage', 'eventsPage', 'topicPage', 'searchModal', 'joinPage', 'toolsPage', 'guidePage']) {
      expect(publicHomeI18n.zh).not.toHaveProperty(subKey)
      expect(publicHomeI18n.en).not.toHaveProperty(subKey)
      expect(publicI18n.zh).toHaveProperty(subKey)
      expect(publicI18n.en).toHaveProperty(subKey)
    }

    resetPublicLocaleForTest('zh')
    const homeLoc = usePublicHomeLocale()
    const fullLoc = usePublicLocale()
    expect(homeLoc.locale.value).toBe('zh')
    expect(homeLoc.t('brand.name')).toBe(fullLoc.t('brand.name'))
    expect(homeLoc.t('publicationsPage.categoryAria')).toBe(fullLoc.t('publicationsPage.categoryAria'))
    fullLoc.setLocale('en')
    expect(homeLoc.isEn.value).toBe(true)
    expect(homeLoc.t('brand.name')).toBe('Beyond Gravity')
    resetPublicLocaleForTest('zh')

    const homeGraphFiles = [
      'src/views/PublicHomeView.vue',
      'src/components/WorldlinePublicHomeHero.vue',
      'src/components/PublicBrand.vue',
      'src/components/PublicLocaleToggle.vue',
      'src/components/PublicSectionNav.vue',
      'src/composables/usePublicHeroVisual.js',
    ]
    for (const rel of homeGraphFiles) {
      const src = readText(rel)
      expect(src, `${rel} must not import usePublicLocale`).not.toMatch(/from\s+['"][^'"]*usePublicLocale(?:\.js)?['"]/)
      expect(src, `${rel} must not import publicI18n`).not.toMatch(/from\s+['"][^'"]*publicI18n(?:\.js)?['"]/)
      expect(src, `${rel} must not import publicSubpageI18n`).not.toMatch(/from\s+['"][^'"]*publicSubpageI18n(?:\.js)?['"]/)
    }
  })
})
