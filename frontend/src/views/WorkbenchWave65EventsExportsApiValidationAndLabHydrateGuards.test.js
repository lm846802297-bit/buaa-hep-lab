import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { curatedHepEventsCsv, curatedHepEventsMarkdown } from '../utils/publicEvents.js'
import { hydratePublicPublication, hydratePublicPublications } from '../content/publicationHydrate.js'
import { publications, featuredPublications } from '../content/lab.js'
import { publicSubpageI18n } from '../content/publicSubpageI18n.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const frontendRoot = path.resolve(__dirname, '../..')

function readRepoFile(rel) {
  return fs.readFileSync(path.join(frontendRoot, rel), 'utf8')
}

describe('Wave 65 — Public HEP events formula-safe CSV & bilingual Markdown brief export', () => {
  const sampleEvents = [
    {
      id: 'ev-formula',
      name: '=HYPERLINK("https://evil.example","ICHEP 2026")',
      start: '2026-07-30',
      end: '2026-08-05',
      region: 'international',
      type: 'conference',
      format: 'onsite',
      city: '+Natal, Brazil',
      speaker: '-Panel',
      topics: ['Higgs', 'Dark Matter'],
      deadline: '2026-03-15',
      deadlineKind: 'abstract',
      fundingNote: '@Early-bird',
      url: 'https://ichep2026.org',
      checkedOn: '2026-12-19',
    },
    {
      id: 'ev-single',
      name: 'BUAA Colloquium "Dark Sectors"',
      start: '2026-09-10',
      end: '2026-09-10',
      region: 'mainland',
      type: 'talk',
      format: 'hybrid',
      city: 'Beijing',
      topics: ['Dark Matter'],
    },
  ]

  it('neutralizes spreadsheet formula prefixes and escapes quotes in curatedHepEventsCsv', () => {
    const csv = curatedHepEventsCsv(sampleEvents)
    const lines = csv.split('\n')
    expect(lines[0]).toBe('name,start,end,region,type,format,city,speaker,topics,deadline,deadline_kind,funding_note,url,checked_on')
    expect(lines).toHaveLength(3)
    expect(lines[1]).toContain('"\'=HYPERLINK(""https://evil.example"",""ICHEP 2026"")"')
    expect(lines[1]).toContain('"\'+Natal, Brazil"')
    expect(lines[1]).toContain('"\'-Panel"')
    expect(lines[1]).toContain('"\'@Early-bird"')
    expect(lines[2]).toContain('"BUAA Colloquium ""Dark Sectors"""')
  })

  it('formats bilingual Markdown event lists in zh and en', () => {
    const zh = curatedHepEventsMarkdown(sampleEvents, 'zh')
    expect(zh).toContain('1. [**=HYPERLINK("https://evil.example","ICHEP 2026")**](https://ichep2026.org) — 2026-07-30 – 2026-08-05')
    expect(zh).toContain('报告人: -Panel')
    expect(zh).toContain('截止: 2026-03-15')
    expect(zh).toContain('2. **BUAA Colloquium "Dark Sectors"** — 2026-09-10 | Beijing | Dark Matter')

    const en = curatedHepEventsMarkdown(sampleEvents, 'en')
    expect(en).toContain('Speaker: -Panel')
    expect(en).toContain('Deadline: 2026-03-15')
  })

  it('wires CSV and Markdown export buttons in EventsView with matching zh/en i18n keys', () => {
    const view = readRepoFile('src/views/EventsView.vue')
    expect(view).toContain('curatedHepEventsCsv')
    expect(view).toContain('curatedHepEventsMarkdown')
    expect(view).toContain('downloadCuratedCsv')
    expect(view).toContain('copyCuratedMarkdown')
    expect(view).toContain('copiedMarkdownTimer')
    expect(Object.keys(publicSubpageI18n.zh.eventsPage).sort()).toEqual(
      Object.keys(publicSubpageI18n.en.eventsPage).sort()
    )
    expect(publicSubpageI18n.zh.eventsPage.communityDownloadCsv).toBeTruthy()
    expect(publicSubpageI18n.en.eventsPage.communityDownloadCsv).toBeTruthy()
    expect(publicSubpageI18n.zh.eventsPage.communityCopyMarkdown).toBeTruthy()
    expect(publicSubpageI18n.en.eventsPage.communityCopyMarkdown).toBeTruthy()
  })
})

describe('Wave 65 — Backend input validation hardening across favorites, invite codes, and seminars', () => {
  it('enforces MAX_FAVORITE_TARGET_LENGTH on both PUT and DELETE favorite routes', () => {
    const src = readRepoFile('functions/api/routes/favorites.ts')
    expect(src).toContain('const MAX_FAVORITE_TARGET_LENGTH = 200;')
    const matches = src.match(/target\.length > MAX_FAVORITE_TARGET_LENGTH/g) || []
    expect(matches.length).toBe(2)
  })

  it('strictly validates invite code registration_role and registration_identity against whitelists', () => {
    const src = readRepoFile('functions/api/routes/auth.ts')
    expect(src).toContain("const ALLOWED_INVITE_ROLES = new Set<InviteRole>(['student', 'admin']);")
    expect(src).toContain("const ALLOWED_INVITE_IDENTITIES = new Set<InviteIdentity>(['student', 'teacher']);")
    expect(src).toContain('function parseInviteAssignment')
    const calls = src.match(/parseInviteAssignment\(body\)/g) || []
    expect(calls.length).toBe(2)
  })

  it('enforces length bounds on seminar topic, abstract, presenter, location, and notes', () => {
    const src = readRepoFile('functions/api/routes/seminars.ts')
    expect(src).toContain('const MAX_SEMINAR_TOPIC_LENGTH = 300;')
    expect(src).toContain('const MAX_SEMINAR_ABSTRACT_LENGTH = 8000;')
    expect(src).toContain('const MAX_SEMINAR_PRESENTER_LENGTH = 200;')
    expect(src).toContain('const MAX_SEMINAR_NOTES_LENGTH = 2000;')
    expect((src.match(/MAX_SEMINAR_TOPIC_LENGTH/g) || []).length).toBeGreaterThanOrEqual(5)
    expect((src.match(/MAX_SEMINAR_ABSTRACT_LENGTH/g) || []).length).toBeGreaterThanOrEqual(3)
  })
})

describe('Wave 65 — Full publication catalog hydration parity', () => {
  it('supports defaultFeatured and defaultVerifiedAt overrides while keeping backward-compatible defaults', () => {
    const defPub = hydratePublicPublication({
      id: '2601.00001',
      year: '2026',
      category: 'dark',
      tags: ['DM'],
      title: 'Test',
      authors: ['A'],
      summary: 'S',
      summaryEn: 'SE',
      arxivSubmitted: '2026-01-01',
    })
    expect(defPub.featured).toBe(true)
    expect(defPub.last_verified_at).toBe('2026-10-20')

    const [nonFeat] = hydratePublicPublications([{
      id: '2601.00002',
      year: '2026',
      category: 'neutrino',
      tags: ['Nu', 'CEvNS'],
      title: 'Test 2',
      authors: ['B'],
      summary: 'S2',
      summaryEn: 'SE2',
      arxivSubmitted: '2026-01-02',
    }], { featured: false, last_verified_at: '2026-12-19' })
    expect(nonFeat.featured).toBe(false)
    expect(nonFeat.last_verified_at).toBe('2026-12-19')
    expect(nonFeat.source_url).toBe('https://arxiv.org/abs/2601.00002')
    expect(nonFeat.tag).toBe('Nu · CEvNS')
    expect(nonFeat.citation_title).toBe('Test 2')
  })

  it('hydrates all 108 publications in lab.js with 29 featured and 79 non-featured records intact', () => {
    expect(publications).toHaveLength(108)
    expect(featuredPublications).toHaveLength(29)
    expect(publications.filter(p => p.featured)).toHaveLength(29)
    expect(publications.filter(p => !p.featured)).toHaveLength(79)
    for (const p of publications) {
      expect(p.source_url).toMatch(/^https:\/\/arxiv\.org\/abs\//)
      expect(p.citation_title).toBeTruthy()
      expect(p.last_verified_at).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(Array.isArray(p.categories) && p.categories.length > 0).toBe(true)
    }
  })
})
