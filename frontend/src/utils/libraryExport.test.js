import { describe, expect, it } from 'vitest'
import {
  libraryPaperBibtex,
  libraryBibtex,
  libraryPaperLatexEu,
  libraryLatexEu,
  libraryPaperRis,
  libraryRis,
  libraryMarkdown,
  libraryCsv,
} from './libraryExport.js'

describe('libraryExport direct unit & injection hardening tests', () => {
  const sample = {
    id: 7,
    arxiv_id: '2603.09999v1',
    title: 'Axion\r\nSearches\x00at Colliders',
    authors: ['Alice\nSmith', 'Bob\rJones', 'Carol Lee', 'Dan Wu', 'Eve Xu'],
    published_date: '2026-03-10',
    primary_category: 'hep-ph',
    journal: 'Phys. Rev. Lett.',
    source_url: 'https://evil.example/x\r\nurl = {hijack}',
    abstract: 'Abstract line 1\r\nline 2',
    recommend_comment: '  =HYPERLINK("http://bad","Click")',
  }

  it('strips newlines/control chars from authors, titles, and rejects malformed source_url across BibTeX/LaTeX/RIS', () => {
    const bib = libraryPaperBibtex(sample)
    expect(bib).toContain('@article{Smith2026_260309999v1,')
    expect(bib).toContain('author = {Alice Smith and Bob Jones and Carol Lee and Dan Wu and Eve Xu},')
    expect(bib).toContain('url = {https://arxiv.org/abs/2603.09999v1},')
    expect(bib).not.toContain('hijack')
    expect(bib).not.toContain('\x00')

    const tex = libraryPaperLatexEu(sample)
    expect(tex).toContain('A.~Smith \\textit{et al.},')
    expect(tex).toContain('[arXiv:2603.09999v1 [hep-ph]].')

    const ris = libraryPaperRis(sample)
    expect(ris).toContain('TY  - JOUR')
    expect(ris).toContain('AU  - Alice Smith')
    expect(ris).toContain('AU  - Bob Jones')
    expect(ris).toContain('UR  - https://arxiv.org/abs/2603.09999v1')
    expect(ris).not.toContain('hijack')

    expect(libraryBibtex([null, sample])).toBe(bib)
    expect(libraryLatexEu([null, sample])).toBe(tex)
    expect(libraryRis([null, sample])).toBe(ris)
    expect(libraryPaperBibtex(null)).toBe('')
    expect(libraryPaperLatexEu(null)).toBe('')
    expect(libraryPaperRis(null)).toBe('')
  })

  it('sanitizes Markdown links and CSV multiline/leading-space formulas', () => {
    const md = libraryMarkdown([
      sample,
      { id: 8, title: 'Custom Paper', source_url: 'https://example.org/p(1)' },
    ])
    expect(md).toContain('Alice Smith, Bob Jones, Carol Lee et al.')
    expect(md).toContain('(https://arxiv.org/abs/2603.09999v1)')
    expect(md).toContain('(https://example.org/p%281%29)')

    const csv = libraryCsv([
      sample,
      { arxiv_id: '2501.00001', title: '\x00+CMD()', recommend_comment: 'Line1\nLine2' },
    ])
    const rows = csv.split('\n')
    expect(rows).toHaveLength(3)
    expect(rows[1]).toContain('"\'=HYPERLINK(""http://bad"",""Click"")"')
    expect(rows[2]).toContain('"\'+CMD()"')
    expect(rows[2]).toContain('"Line1 Line2"')
  })
})
