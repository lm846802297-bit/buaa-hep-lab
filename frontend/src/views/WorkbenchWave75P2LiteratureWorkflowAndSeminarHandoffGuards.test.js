import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  appendArxivIdList,
  buildSeminarScheduleQuery,
  normalizeArxivIdForSeminar,
  parseSeminarScheduleQuery,
} from '../utils/seminarHandoff'
import { libraryLatexEu, libraryPaperLatexEu } from '../utils/libraryExport'
import { favoritesLatexEu } from '../utils/favoritesExport'

const readSrc = (rel) => readFileSync(resolve(process.cwd(), 'src', rel), 'utf8')

describe('Wave 75 P2: Workbench Literature Workflow, Seminar Handoff & INSPIRE LaTeX (EU) Export', () => {
  it('normalizes arXiv IDs and round-trips seminar schedule handoff query params safely', () => {
    expect(normalizeArxivIdForSeminar('https://arxiv.org/abs/2401.12345v2')).toBe('2401.12345')
    expect(normalizeArxivIdForSeminar('arXiv:hep-ph/0501234v1')).toBe('hep-ph/0501234')
    expect(normalizeArxivIdForSeminar('not-an-arxiv-id')).toBe('')

    const query = buildSeminarScheduleQuery({
      arxiv_id: 'arXiv:2405.00123v3',
      title: 'Precision Higgs   Couplings\nin SMEFT',
    })
    expect(query).toEqual({
      view: 'timeline',
      schedule_arxiv: '2405.00123',
      schedule_title: 'Precision Higgs Couplings in SMEFT',
    })

    expect(parseSeminarScheduleQuery(query)).toEqual({
      arxivId: '2405.00123',
      title: 'Precision Higgs Couplings in SMEFT',
    })
    expect(parseSeminarScheduleQuery({ schedule_arxiv: 'javascript:alert(1)' })).toBeNull()

    expect(appendArxivIdList('2401.00001, 2402.00002', 'arXiv:2401.00001v2')).toBe('2401.00001, 2402.00002')
    expect(appendArxivIdList('2401.00001', '2405.00123')).toBe('2401.00001, 2405.00123')
  })

  it('generates INSPIRE-HEP LaTeX (EU) citations for library and favorites papers', () => {
    const sample = {
      id: 7,
      arxiv_id: '2405.00123',
      title: 'Electroweak Phase Transition and Gravitational Waves',
      authors: ['Alice Smith', 'Bob Chen'],
      journal: 'JHEP 06 (2024) 012',
      published_date: '2024-05-01',
      primary_category: 'hep-ph',
    }
    const single = libraryPaperLatexEu(sample)
    expect(single).toContain('%\\cite{Smith2024_240500123}')
    expect(single).toContain('\\bibitem{Smith2024_240500123}')
    expect(single).toContain('A.~Smith, B.~Chen,')
    expect(single).toContain('[arXiv:2405.00123 [hep-ph]].')
    expect(libraryLatexEu([sample])).toBe(single)

    const favTex = favoritesLatexEu([
      { kind: 'book', target: '1', item: { title: 'Peskin QFT' } },
      { kind: 'paper', target: '2405.00123', item: sample },
    ])
    expect(favTex).toBe(single)
  })

  it('mounts unified LiteratureNavStrip across ArxivFeedView, LibraryView, and FavoritesView', () => {
    const nav = readSrc('components/LiteratureNavStrip.vue')
    expect(nav).toContain('aria-label="文献工作流导航"')
    expect(nav).toContain("to: '/arxiv'")
    expect(nav).toContain("to: '/library'")
    expect(nav).toContain("to: '/favorites'")
    expect(nav).toContain('to="/seminars"')
    expect(nav).toContain(':focus-visible')
    expect(nav).toContain('prefers-reduced-motion')
    expect(nav).toContain('@media print')

    for (const view of ['views/ArxivFeedView.vue', 'views/LibraryView.vue', 'views/FavoritesView.vue']) {
      const src = readSrc(view)
      expect(src).toContain('LiteratureNavStrip')
      expect(src).toContain('<LiteratureNavStrip />')
    }
  })

  it('wires end-to-end arXiv -> Seminar handoff and INSPIRE LaTeX export across workbench views', () => {
    const arxivSrc = readSrc('views/ArxivFeedView.vue')
    const librarySrc = readSrc('views/LibraryView.vue')
    const favoritesSrc = readSrc('views/FavoritesView.vue')
    const seminarSrc = readSrc('views/SeminarView.vue')

    expect(arxivSrc).toContain('openNewSeminarWithPaper')
    expect(arxivSrc).toContain('前往排期新建组会')

    expect(librarySrc).toContain('schedulePaperForSeminar')
    expect(librarySrc).toContain('安排组会分享')
    expect(librarySrc).toContain('exportLibraryLatexEu')
    expect(librarySrc).toContain('copyPaperLatexEu')

    expect(favoritesSrc).toContain('handleScheduleFavoriteForSeminar')
    expect(favoritesSrc).toContain('安排组会分享')
    expect(favoritesSrc).toContain('handleDownloadLatexEu')
    expect(favoritesSrc).toContain('handleCopyPaperLatexEu')

    expect(seminarSrc).toContain('parseSeminarScheduleQuery')
    expect(seminarSrc).toContain('applyScheduleArxivHandoff')
    expect(seminarSrc).toContain('delete cleanQuery.schedule_arxiv')
  })
})
