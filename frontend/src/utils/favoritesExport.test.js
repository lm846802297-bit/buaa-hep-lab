import { describe, expect, it } from 'vitest'
import {
  favoritesPaperItems,
  favoritesBibtex,
  favoritesRis,
  favoritesLatexEu,
  favoritesMarkdown,
  favoritesCsv,
} from './favoritesExport.js'

describe('favoritesExport direct unit & URL/CSV hardening tests', () => {
  const entries = [
    {
      kind: 'paper',
      target: '2505.00001',
      saved_at: '2026-05-01 09:00:00',
      item: {
        arxiv_id: '2505.00001',
        title: '\x00=SUM(1,2) Neutrino Oscillations',
        authors: '["Alice Smith", "Bob Jones"]',
        primary_category: 'hep-ph',
        published_date: '2025-05-01',
        source_url: 'https://arxiv.org/abs/2505.00001\r\nInject',
      },
    },
    {
      kind: 'book',
      target: '10',
      saved_at: '2026-05-02 10:00:00',
      item: {
        title: '  +Evil Link Book',
        category: '教材',
        download_url: '//evil.example/steal',
      },
    },
    {
      kind: 'book',
      target: '11',
      item: {
        title: 'JS Scheme Book',
        category: '工具',
        tutorial_url: 'javascript:alert(1)',
      },
    },
    {
      kind: 'book',
      target: '12',
      item: {
        title: 'Bare Domain & Relative OK',
        category: '网站',
        download_url: 'inspirehep.net/literature',
      },
    },
    {
      kind: 'book',
      target: '13',
      item: {
        title: 'Local File Path OK',
        category: '讲义',
        download_url: '/api/files/99',
      },
    },
  ]

  it('filters papers and exports BibTeX, RIS, and LaTeX (EU) cleanly', () => {
    expect(favoritesPaperItems(entries)).toHaveLength(1)
    expect(favoritesBibtex(entries)).toContain('eprint = {2505.00001}')
    expect(favoritesRis(entries)).toContain('N1  - arXiv:2505.00001')
    expect(favoritesLatexEu(entries)).toContain('\\bibitem{')
    expect(favoritesPaperItems(null)).toEqual([])
  })

  it('rejects protocol-relative //, javascript:, data:, and CRLF URLs while preserving valid links', () => {
    const md = favoritesMarkdown(entries)
    expect(md).toContain('# 个人收藏清单 (5 项)')
    expect(md).not.toContain('//evil.example')
    expect(md).not.toContain('javascript:alert')
    expect(md).not.toContain('\r\nInject')
    expect(md).toContain('(https://inspirehep.net/literature)')
    expect(md).toContain('(/api/files/99)')
    expect(md).toContain('Alice Smith, Bob Jones')

    const csv = favoritesCsv(entries)
    expect(csv).toContain("'=SUM(1,2) Neutrino Oscillations")
    expect(csv).toContain("'+Evil Link Book")
    expect(csv).not.toContain('//evil.example')
    expect(csv).not.toContain('javascript:alert')
    expect(csv).toContain('https://inspirehep.net/literature')
    expect(csv).toContain('/api/files/99')
  })
})
