import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { csvCell, seminarsCsv, seminarsMarkdown, seminarsIcs } from '../utils/seminarExport'
import { hydratePublicPublication } from '../content/publicationHydrate'
import { featuredPublicationCitationTitles } from '../content/publicHomeEnContent'
import { featuredPublications } from '../content/lab'

const ROOT = resolve(process.cwd())
const read = (rel) => readFileSync(resolve(ROOT, rel), 'utf8')

describe('Wave 70 Stage 1: /seminars batch CSV / Markdown / ICS export', () => {
  const sampleSeminars = [
    {
      id: 101,
      date: '2026-04-15',
      time: '14:30',
      status: 'scheduled',
      presenter_name: '=CMD|calc',
      topic: 'Dark Matter "Freeze-In" Portal',
      location: 'SH-302',
      paper: { arxiv_id: '2602.04118' },
      presentations: [
        { presenter_name: 'Alice', arxiv_id: '2602.04118, 2512.11111' },
        { presenter_name: 'Bob', arxiv_id: '2511.22222' },
      ],
      abstract: 'Line 1\r\nLine 2',
      notes: '+FormulaNote',
    },
    {
      id: 102,
      date: '2026-04-22',
      time: '15:00',
      status: 'cancelled',
      presenter_name: 'Carol',
      topic: 'Cancelled Talk',
    },
  ]

  it('neutralizes CSV spreadsheet formula prefixes and escapes quotes', () => {
    expect(csvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"')
    expect(csvCell('+1+2')).toBe('"\'+1+2"')
    expect(csvCell('-cmd')).toBe('"\'-cmd"')
    expect(csvCell('@evil')).toBe('"\'@evil"')
    expect(csvCell('\tindented')).toBe('"\'\tindented"')
    expect(csvCell('Safe "Quoted"')).toBe('"Safe ""Quoted"""')
  })

  it('exports UTF-8 BOM CSV with deduplicated arXiv IDs and CRLF rows', () => {
    const csv = seminarsCsv(sampleSeminars)
    expect(csv.startsWith('\uFEFFdate,time,status,presenter,topic,location,arxiv_ids,abstract,notes\r\n')).toBe(true)
    expect(csv).toContain('"\'=CMD|calc"')
    expect(csv).toContain('"Dark Matter ""Freeze-In"" Portal"')
    expect(csv).toContain('"2602.04118; 2512.11111; 2511.22222"')
    expect(csv).toContain('"\'+FormulaNote"')
  })

  it('generates structured Markdown briefing and empty-state fallback', () => {
    const md = seminarsMarkdown(sampleSeminars, { title: 'Spring Seminars' })
    expect(md).toContain('# Spring Seminars')
    expect(md).toContain('导出日程：2 场')
    expect(md).toContain('[arXiv:2602.04118](https://arxiv.org/abs/2602.04118)')
    expect(md).toContain('arXiv 文献分享：Alice (2602.04118, 2512.11111)；Bob (2511.22222)')
    expect(seminarsMarkdown([])).toContain('暂无可导出的组会日程')
  })

  it('generates multi-VEVENT ICS skipping cancelled talks unless opted in', () => {
    const icsDefault = seminarsIcs(sampleSeminars, { now: new Date('2026-04-01T00:00:00Z') })
    expect(icsDefault).toContain('BEGIN:VCALENDAR')
    expect((icsDefault.match(/BEGIN:VEVENT/g) || []).length).toBe(1)
    expect(icsDefault).not.toContain('Cancelled Talk')

    const icsAll = seminarsIcs(sampleSeminars, { includeCancelled: true, now: new Date('2026-04-01T00:00:00Z') })
    expect((icsAll.match(/BEGIN:VEVENT/g) || []).length).toBe(2)
    expect(icsAll).toContain('Cancelled Talk')
  })

  it('wires lazy seminarExport imports and .seminar-export-bar in SeminarView.vue', () => {
    const src = read('src/views/SeminarView.vue')
    expect(src).toContain('class="seminar-export-bar"')
    expect(src).toContain("await import('../utils/seminarExport')")
    expect(src).toContain('handleCopySeminarsMarkdown')
  })
})

describe('Wave 70 Stage 2: Backend RFC 9110 video streaming & input hardening', () => {
  it('enforces RFC 9110 206 status, Vary: Range, nosniff, and upstream 206 clamp in video.ts', () => {
    const videoSrc = read('functions/api/routes/video.ts')
    expect(videoSrc).toContain('const status = isPartial ? 206 : 200')
    expect(videoSrc).toContain("'Vary': 'Range'")
    expect(videoSrc).toContain("'X-Content-Type-Options': 'nosniff'")
    expect(videoSrc).toContain('chunkRes.status === 206')
  })

  it('hardens account.ts, feedback.ts, and system.ts against control chars, long passwords, and prototype pollution', () => {
    const accountSrc = read('functions/api/routes/account.ts')
    expect(accountSrc).toContain('const MAX_PASSWORD_INPUT_LEN = 256')
    expect(accountSrc).toContain('const CONTROL_CHAR_RE = /[\\x00-\\x1f\\x7f]/')
    expect(accountSrc).toContain('function hasUnsafeLayoutStructure')
    expect(accountSrc).toContain('hasUnsafeLayoutStructure(layout)')

    const feedbackSrc = read('functions/api/routes/feedback.ts')
    expect(feedbackSrc).toContain('const CONTROL_CHAR_RE = /[\\x00-\\x1f\\x7f]/')
    expect(feedbackSrc).toContain('CONTROL_CHAR_RE.test(title) || CONTROL_CHAR_RE.test(page)')

    const systemSrc = read('functions/api/routes/system.ts')
    expect(systemSrc).toContain('const CONTROL_CHAR_RE = /[\\x00-\\x1f\\x7f]/')
    expect(systemSrc).toContain("key !== 'ai_system_prompt' && CONTROL_CHAR_RE.test(trimmed)")
  })
})

describe('Wave 70 Stage 3: Double initial bundle trim & hydration parity', () => {
  it('moves all 7 citation_title overrides to publicHomeEnContent and hydrates all 29 public publications', () => {
    const expectedIds = ['2611.35653', '2608.27258', '2608.07995', '2405.02084', '2210.09335', '2110.14665', '2610.04971']
    for (const id of expectedIds) {
      expect(typeof featuredPublicationCitationTitles[id]).toBe('string')
      expect(featuredPublicationCitationTitles[id].length).toBeGreaterThan(10)
    }

    const homeDataSrc = read('src/content/publicHomeData.js')
    expect(homeDataSrc).not.toContain('citation_title:')

    const hydrated = hydratePublicPublication({
      id: 'pub-test',
      title: 'Test Title',
      inspire: '1234567',
    })
    expect(hydrated.inspire_url).toBe('https://inspirehep.net/literature/1234567')
    expect(hydrated.citation_title).toBe('Test Title')

    expect(featuredPublications.length).toBe(29)
    for (const pub of featuredPublications) {
      expect(pub.inspire_url).toMatch(/^https:\/\/inspirehep\.net\/literature\/\d+$/)
      expect(typeof pub.citation_title).toBe('string')
      expect(pub.citation_title.length).toBeGreaterThan(5)
    }
  })

  it('lazy-loads PublicSectionNav and SilentLizardButton and delegates local bg media sync', () => {
    const heroSrc = read('src/components/WorldlinePublicHomeHero.vue')
    expect(heroSrc).toContain("defineAsyncComponent(() => import('./PublicSectionNav.vue'))")

    const homeSrc = read('src/views/HomeView.vue')
    expect(homeSrc).toContain("defineAsyncComponent(() => import('../components/SilentLizardButton.vue'))")

    const localBgSrc = read('src/utils/localBgStorage.js')
    const atmosSrc = read('src/components/ForecastAtmosphere.vue')
    expect(localBgSrc).toContain('export async function syncLocalBackgroundMedia')
    expect(atmosSrc).toContain('syncLocalBackgroundMedia')
  })
})
