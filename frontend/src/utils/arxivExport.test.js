import { describe, expect, it, vi, afterEach } from 'vitest'
import {
  csvCell,
  arxivFeedBibtex,
  arxivFeedInspireLatexEu,
  arxivFeedRis,
  arxivFeedCsv,
  arxivFeedMarkdown,
  triggerTextDownload,
} from './arxivExport.js'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('arxivExport direct unit & security tests', () => {
  it('hardens csvCell against leading whitespace, NUL/C0 prefix bypasses, and quotes', () => {
    expect(csvCell('=SUM(A1)')).toBe('"\'=SUM(A1)"')
    expect(csvCell('  =SUM(A1)')).toBe('"\'  =SUM(A1)"')
    expect(csvCell('\u00a0+1+2')).toBe('"\'\u00a0+1+2"')
    expect(csvCell('\x00=CMD()')).toBe('"\'=CMD()"')
    expect(csvCell('\t@evil')).toBe('"\'\t@evil"')
    expect(csvCell('Line1\r\nLine2 "Q"')).toBe('"Line1 Line2 ""Q"""')
  })

  it('exports CSV, Markdown, BibTeX, LaTeX (EU), and RIS while rejecting unsafe URLs', () => {
    const papers = [
      {
        id: 1,
        arxiv_id: 'arXiv:2601.12345v2',
        title: '  =HYPERLINK("x") \x00Dark Matter\nPortal',
        authors: '["Alice\\nSmith", "Bob Jones", "Carol Lee", "Dan Wu", "Eve Xu"]',
        published_date: '2026-01-15',
        primary_category: 'hep-ph',
        journal: 'JHEP',
        visibility: 'direct',
        is_seminar_today: true,
        recommender: { real_name: 'Prof. Zhang\r\nInject' },
        recommend_comment: '  +Formula\nComment',
        source_url: 'javascript:alert(1)',
        pdf_url: 'https://evil.example/a\r\nb.pdf',
      },
      {
        id: 2,
        arxiv_id: 'hep-ph/0101001',
        title: 'Legacy Preprint',
        authors: ['Solo Author'],
        source_url: 'https://example.org/paper(1)',
      },
    ]

    const csv = arxivFeedCsv(papers)
    expect(csv.startsWith('\uFEFFarxiv_id,title,authors')).toBe(true)
    expect(csv).not.toContain('javascript:')
    expect(csv).toContain('https://arxiv.org/abs/2601.12345v2')
    expect(csv).toContain('https://arxiv.org/pdf/2601.12345v2.pdf')
    expect(csv).toContain('https://arxiv.org/pdf/hep-ph/0101001.pdf')
    expect(csv).toContain('"\'+Formula Comment"')
    expect(csv).toContain('"Prof. Zhang Inject"')

    const md = arxivFeedMarkdown(papers, { heading: 'Title\nInject', scopeLabel: 'hep-ph\r\nscope' })
    expect(md).toContain('# Title Inject')
    expect(md).toContain('视图：hep-ph scope')
    expect(md).toContain('Alice Smith, Bob Jones, Carol Lee, Dan Wu et al.')
    expect(md).toContain('今日组会')
    expect(md).toContain('https://example.org/paper%281%29')
    expect(md).not.toContain('javascript:')
    expect(arxivFeedMarkdown([])).toContain('暂无可导出的推荐文献')

    expect(arxivFeedBibtex(papers)).toContain('2601.12345v2')
    expect(arxivFeedInspireLatexEu(papers)).toContain('\\bibitem{')
    expect(arxivFeedRis(papers)).toContain('TY  - JOUR')
  })

  it('sanitizes download filenames and handles missing DOM cleanly in triggerTextDownload', () => {
    const origDoc = globalThis.document
    const origUrl = globalThis.URL
    try {
      const link = { href: '', download: '', click: vi.fn() }
      globalThis.document = {
        createElement: vi.fn(() => link),
        body: { appendChild: vi.fn(), removeChild: vi.fn() },
      }
      globalThis.URL = { createObjectURL: vi.fn(() => 'blob:test'), revokeObjectURL: vi.fn() }
      vi.useFakeTimers()
      const ok = triggerTextDownload('../../bad/path\r\nname.csv', 'a,b')
      expect(ok).toBe(true)
      expect(link.download).toBe('bad_pathname.csv')
      expect(link.click).toHaveBeenCalledOnce()
      vi.advanceTimersByTime(1100)
      expect(globalThis.URL.revokeObjectURL).toHaveBeenCalledWith('blob:test')
      vi.useRealTimers()

      globalThis.document = undefined
      expect(triggerTextDownload('a.csv', 'x')).toBe(false)
    } finally {
      globalThis.document = origDoc
      globalThis.URL = origUrl
    }
  })
})
