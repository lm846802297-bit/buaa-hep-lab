import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  favoritesBibtex,
  favoritesCsv,
  favoritesMarkdown,
  favoritesPaperItems,
  favoritesRis,
} from '../utils/favoritesExport'
import { publicHomeI18n } from '../content/publicHomeI18n'
import { publicHomeI18nZh } from '../content/publicHomeI18nZh'
import { publicHomeI18nEn } from '../content/publicHomeI18nEn'
import { publicHomeEnMessages, ensurePublicHomeEnMessages } from '../composables/publicHomeEnRegistry'

const readRepoFile = (relPath) => readFileSync(resolve(process.cwd(), relPath), 'utf8')

function collectKeys(obj, prefix = '') {
  const keys = []
  for (const [k, v] of Object.entries(obj || {})) {
    const next = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v, next))
    } else {
      keys.push(next)
    }
  }
  return keys.sort()
}

describe('Wave 67 — Stage 1: Favorites citation & formula-safe collection exports', () => {
  const sampleEntries = [
    {
      kind: 'paper',
      target: '2501.12345',
      saved_at: '2026-10-20 08:30:00',
      item: {
        arxiv_id: '2501.12345',
        title: '=CMD|Dark Matter Searches at Colliders',
        authors: ['Xiao-Ping Wang', 'Jia Liu'],
        primary_category: 'hep-ph',
        published_date: '2025-01-15',
      },
    },
    {
      kind: 'book',
      target: '42',
      saved_at: '2026-10-21 10:00:00',
      item: {
        title: '+Peskin & Schroeder QFT',
        authors: 'Michael E. Peskin, Daniel V. Schroeder',
        category: '教材',
        download_url: 'https://example.org/qft.pdf',
      },
    },
  ]

  it('exports BibTeX and RIS only for paper favorites while Markdown and formula-safe CSV cover mixed items', () => {
    expect(favoritesPaperItems(sampleEntries)).toHaveLength(1)

    const bib = favoritesBibtex(sampleEntries)
    expect(bib).toContain('eprint = {2501.12345}')
    expect(bib).not.toContain('Peskin')

    const ris = favoritesRis(sampleEntries)
    expect(ris).toContain('TY  - GEN')
    expect(ris).toContain('N1  - arXiv:2501.12345')
    expect(ris).toContain('ER  -')
    expect(ris).not.toContain('Peskin')

    const md = favoritesMarkdown(sampleEntries)
    expect(md).toContain('# 个人收藏清单 (2 项)')
    expect(md).toContain('[文献]')
    expect(md).toContain('[教材]')
    expect(md).toContain('https://example.org/qft.pdf')

    const csv = favoritesCsv(sampleEntries)
    const lines = csv.split('\n')
    expect(lines).toHaveLength(3)
    expect(lines[0]).toBe('type,category,title,authors,identifier,url,saved_at')
    // Neutralizes leading '=' and '+' formula injection vectors
    expect(lines[1]).toContain("'=CMD|Dark Matter Searches at Colliders")
    expect(lines[2]).toContain("'+Peskin & Schroeder QFT")
  })

  it('wires batch exports, per-card BibTeX copy, and unmount timer cleanup in FavoritesView.vue', () => {
    const viewSrc = readRepoFile('src/views/FavoritesView.vue')
    expect(viewSrc).toContain('handleDownloadBibtex')
    expect(viewSrc).toContain('handleDownloadRis')
    expect(viewSrc).toContain('handleDownloadCsv')
    expect(viewSrc).toContain('handleCopyMarkdown')
    expect(viewSrc).toContain('handleCopyPaperBibtex')
    expect(viewSrc).toContain('onBeforeUnmount')
  })
})

describe('Wave 67 — Stage 2: Backend validation bounds in scheduleImports.ts & zotero.ts', () => {
  it('enforces notice, talk/conference, and scrape URL length bounds before claiming pending rows in scheduleImports.ts', () => {
    const src = readRepoFile('functions/api/routes/scheduleImports.ts')
    expect(src).toContain('const MAX_IMPORT_NOTICE_TITLE_LENGTH = 300;')
    expect(src).toContain('const MAX_IMPORT_NOTICE_CONTENT_LENGTH = 20000;')
    expect(src).toContain('const MAX_IMPORT_NOTICE_CATEGORY_LENGTH = 60;')
    expect(src).toContain('const MAX_IMPORT_TALK_TITLE_LENGTH = 300;')
    expect(src).toContain('const MAX_IMPORT_TALK_LOCATION_LENGTH = 300;')
    expect(src).toContain('const MAX_IMPORT_TALK_FIELD_LENGTH = 200;')
    expect(src).toContain('const MAX_IMPORT_TALK_TIME_LENGTH = 80;')
    expect(src).toContain('const MAX_IMPORT_TALK_NOTES_LENGTH = 5000;')
    expect(src).toContain('const MAX_SCRAPE_URL_LENGTH = 2000;')

    const noticeCapIdx = src.indexOf('MAX_IMPORT_NOTICE_CONTENT_LENGTH')
    const talkCapIdx = src.indexOf('MAX_IMPORT_TALK_NOTES_LENGTH')
    const claimIdx = src.indexOf("SET status = 'resolving'")
    expect(noticeCapIdx).toBeGreaterThan(-1)
    expect(talkCapIdx).toBeGreaterThan(-1)
    expect(claimIdx).toBeGreaterThan(talkCapIdx)
  })

  it('caps Zotero API key length in PUT /config before outbound verification', () => {
    const src = readRepoFile('functions/api/routes/zotero.ts')
    expect(src).toContain('const MAX_ZOTERO_API_KEY_LENGTH = 200;')
    const keyCheckIdx = src.indexOf('apiKey.length > MAX_ZOTERO_API_KEY_LENGTH')
    const fetchIdx = src.indexOf('https://api.zotero.org/users/')
    expect(keyCheckIdx).toBeGreaterThan(-1)
    expect(fetchIdx).toBeGreaterThan(keyCheckIdx)
  })
})

describe('Wave 67 — Stage 3: Lazy EN homepage UI dictionary split (Sub-86 KB public initial bundle)', () => {
  it('preserves 100% ZH/EN key-tree parity while decoupling usePublicHomeLocale from static EN UI copy', async () => {
    expect(publicHomeI18n.zh).toBe(publicHomeI18nZh)
    expect(publicHomeI18n.en).toBe(publicHomeI18nEn)
    expect(collectKeys(publicHomeI18nZh)).toEqual(collectKeys(publicHomeI18nEn))

    const loadedEn = await ensurePublicHomeEnMessages()
    expect(loadedEn).toBe(publicHomeI18nEn)
    expect(publicHomeEnMessages.value).toBe(publicHomeI18nEn)

    const homeLocaleSrc = readRepoFile('src/composables/usePublicHomeLocale.js')
    expect(homeLocaleSrc).toContain("from '../content/publicHomeI18nZh.js'")
    expect(homeLocaleSrc).not.toMatch(/from\s+['"]\.\.\/content\/publicHomeI18n(?:\.js)?['"]/)
    expect(homeLocaleSrc).not.toMatch(/from\s+['"]\.\.\/content\/publicHomeI18nEn(?:\.js)?['"]/)

    const regSrc = readRepoFile('src/composables/publicHomeEnRegistry.js')
    expect(regSrc).toContain("import('../content/publicHomeI18nEn.js')")
  })
})
