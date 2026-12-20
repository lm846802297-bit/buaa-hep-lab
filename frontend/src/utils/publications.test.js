import { describe, expect, it } from 'vitest'
import { extractJournalCounts, filterPublications, matchesAuthorFilter, publicationBibtex, publicationCsv,
  publicationRis, citationText } from './publications'
import { publications, featuredPublications, publicationCategories, directions } from '../content/lab'
import { DEMO_ARXIV_PAPERS, DEMO_BASE_DATE_STR, DEMO_BOOKS, DEMO_LIBRARY_PAPERS, DEMO_PAPER_CATALOG, DEMO_RESOURCES_CATEGORIES, DEMO_SEMINARS } from '../mock/demoData'

describe('approved public bibliography', () => {
  it('publishes the complete 108 verified papers (29 featured), 6 categories and 5 directions', () => {
    expect(publications).toHaveLength(108)
    expect(featuredPublications).toHaveLength(29)
    expect(publicationCategories).toHaveLength(6)
    expect(directions).toHaveLength(5)
    expect(publications.filter(p => p.status === 'published')).toHaveLength(93)
    expect(publications.filter(p => p.status === 'preprint')).toHaveLength(15)
    expect(publications.filter(p => matchesAuthorFilter(p, 'xpwang'))).toHaveLength(74)
    expect(publications.filter(p => matchesAuthorFilter(p, 'jialiu'))).toHaveLength(94)
    expect(publications.filter(p => matchesAuthorFilter(p, 'both'))).toHaveLength(60)
    for (const paper of publications) {
      expect(paper.source_url).toBe(`https://arxiv.org/abs/${paper.id}`)
      expect(['2026-10-20', '2026-12-19']).toContain(paper.last_verified_at)
      expect(paper.arxivSubmitted).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(paper).not.toHaveProperty('published')
      expect(paper.inspire_url).toMatch(/^https:\/\/inspirehep.net\/literature\/\d+$/)
      expect(matchesAuthorFilter(paper, 'xpwang') || matchesAuthorFilter(paper, 'jialiu')).toBe(true)
      expect(paper.categories).toContain(paper.category)
      expect(paper.categories.every(id => publicationCategories.some(c => c.id === id))).toBe(true)
      if (paper.status === 'published') { expect(paper.doi).toMatch(/^10\./); expect(paper.journal).toBeTruthy() }
      else { expect(paper.journal).toBe(''); expect(paper.doi).toBe('') }
    }
  })
  it('keeps a compact demo catalogue aligned with the approved public bibliography', () => {
    expect(DEMO_ARXIV_PAPERS).toHaveLength(DEMO_PAPER_CATALOG.length)
    expect(DEMO_PAPER_CATALOG).toHaveLength(7)
    for (const paper of DEMO_ARXIV_PAPERS) {
      const source = publications.find(p => p.id === paper.arxiv_id)
      expect(source).toBeTruthy()
      expect(paper.title).toBe(source.title)
      expect(paper.published_date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(paper.published_date).toBe(source.arxivSubmitted)
      expect(paper.abstract).toMatch(/^演示用中文导读（非原文逐字摘要）：/)
    }
  })
  it('uses real group phenomenology papers for every demo seminar', () => {
    const expectedPaperIds = ['2508.13276', '2509.23925', '2510.20672', '2506.10673', '2409.17243']
    expect(DEMO_SEMINARS).toHaveLength(expectedPaperIds.length)
    for (const [i, seminar] of DEMO_SEMINARS.entries()) {
      expect(seminar.presentations).toHaveLength(1)
      expect(seminar.presentations[0].arxiv_id).toBe(expectedPaperIds[i])
      expect(publications.some(paper => paper.id === expectedPaperIds[i])).toBe(true)
      expect(seminar.abstract).not.toMatch(/JWST|galaxy|lightcurve|astrophys/i)
    }
    expect(DEMO_SEMINARS.slice(0, 3).every(s => s.date > DEMO_BASE_DATE_STR && s.status === 'upcoming')).toBe(true)
    expect(DEMO_SEMINARS.slice(3).every(s => s.date < DEMO_BASE_DATE_STR && s.status === 'completed')).toBe(true)
  })
  it('links the demo library papers to the seminars that actually discuss them', () => {
    for (const paper of DEMO_LIBRARY_PAPERS) {
      const seminar = DEMO_SEMINARS.find(s => s.presentations.some(p => p.arxiv_id === paper.arxiv_id))
      expect(paper.from_seminar).toBe(Boolean(seminar))
      expect(paper.seminar_id).toBe(seminar?.id ?? null)
    }
  })
  it('provides particle-physics textbooks, authoritative data and HEP tools', () => {
    const titles = DEMO_BOOKS.map(book => book.title)
    expect(titles).toContain('Quantum Field Theory and the Standard Model')
    expect(titles).toContain('Review of Particle Physics (2026)')
    const categoryNames = DEMO_RESOURCES_CATEGORIES.map(category => category.name)
    expect(DEMO_BOOKS.every(book => categoryNames.includes(book.category))).toBe(true)
    expect(DEMO_BOOKS.map(book => book.title).join(' ')).not.toMatch(/JWST|galaxy formation|astrophysics/i)
  })
  it('distinguishes arXiv submission date from journal citation year', () => {
    const paper = publications.find(p => p.id === '2510.20672')
    expect(paper.year).toBe('2026')
    expect(paper.arxivSubmitted).toBe('2025-10-23')
  })
  it('keeps every research direction linked to existing bibliography records', () => {
    for (const direction of directions) {
      expect(direction.references.length).toBeGreaterThanOrEqual(2)
      for (const id of direction.references) expect(publications.some(paper => paper.id === id)).toBe(true)
    }
  })
  it('searches identifiers, authors, DOI, journal and topics', () => {
    for (const term of ['2506.10673', '10.1103/3m4t-pk9b', 'Tengyu Ai']) expect(filterPublications(publications, { query: term }).some(p => p.id === '2506.10673')).toBe(true)
    expect(filterPublications(publications, { query: 'JHEP' }).length).toBeGreaterThan(0)
    expect(filterPublications(publications, { query: '散射纠缠熵' })[0].id).toBe('2505.06001')
  })
  it('supports multiple topics, year filtering, ordering and empty results', () => {
    expect(filterPublications(publications, { category: 'llp' }).some(p => p.id === '2508.13276')).toBe(true)
    expect(filterPublications(publications, { year: '2026' }).every(p => p.year === '2026')).toBe(true)
    expect(filterPublications(publications, { sort: 'oldest' })[0].year).toBe('2008')
    expect(filterPublications(publications, { author: 'xpwang' })).toHaveLength(74)
    expect(filterPublications(publications, { author: 'jialiu' })).toHaveLength(94)
    expect(filterPublications(publications, { author: 'both' })).toHaveLength(60)
    expect(filterPublications(publications, { query: 'does-not-exist' })).toEqual([])
  })
  it('includes arXiv primary class only when explicitly verified in the record', () => {
    const withoutClass = { ...publications[0], primary_class: undefined }
    const withClass = { ...publications[0], primary_class: 'hep-ph' }
    expect(publicationBibtex([withoutClass])).not.toContain('primaryClass')
    expect(publicationBibtex([withClass])).toContain('primaryClass = {hep-ph}')
  })
  it('exports journal papers and preprints without inventing publication data', () => {
    const preprint = publications.find(p => p.status === 'preprint')
    const text = publicationBibtex([preprint])
    expect(text).toContain('@misc{')
    expect(text).toContain('Preprint')
    expect(text).not.toContain('journal =')
    expect(text).not.toContain('doi =')
    expect(publicationBibtex(publications.filter(p => p.status === 'published'))).toContain('doi = {10.')
    expect(citationText(preprint)).toContain('预印本')
  })
})

describe('Wave 6 bibliography filtering and RIS export', () => {
  it('supports alphabetical title sorting and searching summary/summaryEn text', () => {
    const byTitle = filterPublications(publications, { sort: 'title' })
    expect(byTitle).toHaveLength(publications.length)
    for (let i = 1; i < byTitle.length; i++) {
      expect(byTitle[i - 1].title.localeCompare(byTitle[i].title)).toBeLessThanOrEqual(0)
    }
    const bySummary = filterPublications(publications, { query: '引力波' })
    expect(bySummary.length).toBeGreaterThan(0)
  })

  it('exports valid RIS records for Zotero / EndNote import', () => {
    const ris = publicationRis(publications.slice(0, 2))
    expect(ris).toContain('TY  - ')
    expect(ris).toContain('TI  - ')
    expect(ris).toContain('AU  - Xiao-Ping Wang')
    expect(ris).toContain('N1  - arXiv:')
    expect(ris).toContain('ER  -')
  })
  it('supports featuredOnly filtering and top journal extraction', () => {
    const featured = filterPublications(publications, { featuredOnly: true })
    expect(featured.length).toBe(29)
    expect(featured.every(p => p.featured)).toBe(true)

    const journals = extractJournalCounts(publications, 6)
    expect(journals.length).toBe(6)
    expect(journals[0].journal).toBe('Phys.Rev.D')
    expect(journals[0].count).toBeGreaterThanOrEqual(30)
    expect(journals[1].journal).toBe('JHEP')
  })

  it('supports multi-token queries (author + topic + year) and arXiv: prefix normalization', () => {
    const multi = filterPublications(publications, { query: 'Wang dark matter 2025' })
    expect(multi.length).toBeGreaterThan(0)
    expect(multi.every(p => p.year === '2025')).toBe(true)

    const prefixed = filterPublications(publications, { query: 'arXiv:2506.10673' })
    expect(prefixed).toHaveLength(1)
    expect(prefixed[0].id).toBe('2506.10673')
  })
})

describe('publicationCsv', () => {
  it('emits UTF-8 BOM, RFC 4180 escaped cells, and expected headers', () => {
    const csv = publicationCsv([
      {
        id: '2601.12345',
        year: '2026',
        status: 'published',
        title: 'Dark Matter, "Axions" and Precision Bounds',
        authors: ['Xiao-Ping Wang', 'Jia Liu'],
        journal: 'JHEP 04 (2026) 001',
        doi: '10.1007/JHEP04(2026)001',
        categories: ['dark', 'precision'],
        featured: true,
        source_url: 'https://arxiv.org/abs/2601.12345',
        inspire_url: 'https://inspirehep.net/literature/12345',
      },
    ])
    expect(csv.startsWith('\uFEFFarxiv_id,year,status,title,authors,venue,doi,category,featured,arxiv_url,inspire_url,pdf_url\n')).toBe(true)
    expect(csv).toContain('"Dark Matter, ""Axions"" and Precision Bounds"')
    expect(csv).toContain('Xiao-Ping Wang; Jia Liu')
    expect(csv).toContain('https://arxiv.org/pdf/2601.12345')
  })
})
