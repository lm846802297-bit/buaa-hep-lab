import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  libraryBibtex,
  libraryCsv,
  libraryMarkdown,
  libraryPaperBibtex,
  libraryPaperRis,
  libraryRis,
} from '../utils/libraryExport.js'
import {
  directionTranslationsEn,
  peopleTranslationsEn,
  publicationCategoryLabelsEn,
  resourceCategoryLabelsEn,
  resourceDescriptionsEn,
} from '../content/publicI18n.js'
import * as enContent from '../content/publicHomeEnContent.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const frontendRoot = path.resolve(__dirname, '../..')

function readRepoFile(rel) {
  return fs.readFileSync(path.join(frontendRoot, rel), 'utf8')
}

describe('Wave 66 — Internal LibraryView citation & table exports', () => {
  const samplePapers = [
    {
      id: 1,
      arxiv_id: '2611.35653v1',
      title: '=HYPERLINK("https://evil.example","Boosted Dark Matter")',
      authors: ['Xiao-Ping Wang', 'Jia Liu', 'Third Author', 'Fourth Author'],
      published_date: '2026-11-20',
      primary_category: 'hep-ph',
      journal: '+Phys. Rev. D',
      abstract: 'Study of boosted dark matter.',
      recommend_comment: '@Key paper for group seminar',
    },
    {
      id: 2,
      arxiv_id: '2508.13276',
      title: 'Sub-GeV Dark Matter "Review"',
      authors: '["Alice Smith","Bob Jones"]',
      published_date: '2025-08-18',
      primary_category: 'hep-ph',
      journal: '',
      source_url: 'https://arxiv.org/abs/2508.13276',
    },
  ]

  it('builds BibTeX, RIS, Markdown, and formula-safe CSV for library papers', () => {
    const bib = libraryBibtex(samplePapers)
    expect(bib).toContain('@article{Wang2026_261135653v1,')
    expect(bib).toContain('eprint = {2611.35653v1}')
    expect(bib).toContain('archivePrefix = {arXiv}')
    expect(bib).toContain('@misc{Smith2025_250813276,')
    expect(libraryPaperBibtex(samplePapers[1])).toContain('author = {Alice Smith and Bob Jones}')

    const ris = libraryRis(samplePapers)
    expect(ris).toContain('TY  - JOUR')
    expect(ris).toContain('TY  - GEN')
    expect(ris).toContain('N1  - arXiv:2611.35653v1')
    expect(libraryPaperRis(samplePapers[0])).toContain('AU  - Xiao-Ping Wang')

    const md = libraryMarkdown(samplePapers)
    expect(md).toContain('1. [**=HYPERLINK("https://evil.example","Boosted Dark Matter")**](https://arxiv.org/abs/2611.35653v1)')
    expect(md).toContain('et al.')
    expect(md).toContain('> @Key paper for group seminar')

    const csv = libraryCsv(samplePapers)
    const lines = csv.split('\n')
    expect(lines).toHaveLength(3)
    expect(lines[1]).toContain('"\'=HYPERLINK(""https://evil.example"",""Boosted Dark Matter"")"')
    expect(lines[1]).toContain('"\'+Phys. Rev. D"')
    expect(lines[1]).toContain('"\'@Key paper for group seminar"')
    expect(lines[2]).toContain('"Sub-GeV Dark Matter ""Review"""')
  })

  it('wires batch export toolbar and per-card BibTeX copy into LibraryView.vue', () => {
    const view = readRepoFile('src/views/LibraryView.vue')
    expect(view).toContain('libraryExport')
    expect(view).toContain('exportLibraryBibtex')
    expect(view).toContain('exportLibraryRis')
    expect(view).toContain('exportLibraryCsv')
    expect(view).toContain('copyLibraryMarkdown')
    expect(view).toContain('copyPaperBibtex')
  })
})

describe('Wave 66 — Backend input length bounds across notices, arxiv, and talks', () => {
  it('enforces title, content, category, and source length bounds in notices.ts', () => {
    const src = readRepoFile('functions/api/routes/notices.ts')
    expect(src).toContain('const MAX_NOTICE_TITLE_LENGTH = 300;')
    expect(src).toContain('const MAX_NOTICE_CONTENT_LENGTH = 20000;')
    expect(src).toContain('const MAX_NOTICE_CATEGORY_LENGTH = 60;')
    expect(src).toContain('const MAX_NOTICE_SOURCE_FIELD_LENGTH = 500;')
    expect((src.match(/MAX_NOTICE_TITLE_LENGTH/g) || []).length).toBeGreaterThanOrEqual(3)
    expect((src.match(/MAX_NOTICE_CONTENT_LENGTH/g) || []).length).toBeGreaterThanOrEqual(3)
  })

  it('enforces recommendation length bounds and visibility whitelist in arxiv.ts', () => {
    const src = readRepoFile('functions/api/routes/arxiv.ts')
    expect(src).toContain('const MAX_PAPER_TITLE_LENGTH = 500;')
    expect(src).toContain('const MAX_PAPER_ABSTRACT_LENGTH = 20000;')
    expect(src).toContain('const MAX_PAPER_COMMENT_LENGTH = 2000;')
    expect(src).toContain("const ALLOWED_RECOMMEND_VISIBILITIES = new Set(['public', 'direct']);")
  })

  it('enforces field length bounds across POST and PUT in talks.ts', () => {
    const src = readRepoFile('functions/api/routes/talks.ts')
    expect(src).toContain('const MAX_TALK_TITLE_LENGTH = 300;')
    expect(src).toContain('const MAX_TALK_FIELD_LENGTH = 200;')
    expect(src).toContain('const MAX_TALK_NOTES_LENGTH = 5000;')
    expect((src.match(/MAX_TALK_NOTES_LENGTH/g) || []).length).toBeGreaterThanOrEqual(3)
  })
})

describe('Wave 66 — Public homepage lazy EN content split & synchronous publicI18n parity', () => {
  it('keeps all 5 English dictionaries synchronously re-exported from publicI18n.js while PublicHomeView lazy-loads publicHomeEnContent.js', () => {
    expect(directionTranslationsEn).toBe(enContent.directionTranslationsEn)
    expect(publicationCategoryLabelsEn).toBe(enContent.publicationCategoryLabelsEn)
    expect(resourceCategoryLabelsEn).toBe(enContent.resourceCategoryLabelsEn)
    expect(resourceDescriptionsEn).toBe(enContent.resourceDescriptionsEn)
    expect(peopleTranslationsEn).toBe(enContent.peopleTranslationsEn)

    const phv = readRepoFile('src/views/PublicHomeView.vue')
    expect(phv).toContain("import('../content/publicHomeEnContent.js')")
    expect(phv).not.toMatch(/from\s+['"]\.\.\/content\/publicHomeI18n['"]/)

    const phi = readRepoFile('src/content/publicHomeI18n.js')
    expect(phi).not.toContain('export const directionTranslationsEn')
  })
})
