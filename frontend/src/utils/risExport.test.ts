import { describe, expect, it, vi, afterEach } from 'vitest'
import { generatePaperRis, downloadRisFile } from './risExport'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('risExport direct unit & RIS-tag injection hardening tests', () => {
  it('blocks CRLF RIS tag injection across all fields and parses JSON-stringified authors', () => {
    const ris = generatePaperRis(
      {
        arxiv_id: 'arXiv:2601.55555v3',
        title: 'Dark Photons &amp; Higgs\r\nER  - \r\nTY  - FAKE',
        authors: '["Alice\\nUR  - https://evil.example", "Bob\\rJones"]',
        published_date: '2026-01-20\r\nDO  - fake',
        journal: 'JHEP\nER  - ',
        doi: '10.1000/test\r\nUR  - https://bad.example',
        abstract: 'Abstract &lt;test&gt;\r\nN1  - forged',
        recommend_comment: 'Great\r\nER  - ',
        recommender: { real_name: 'Prof. Li\r\nN1  - forged', identity: 'teacher' },
      },
      {
        title: '中文标题\r\nER  - ',
        abstract: '中文摘要\nTY  - FAKE',
      }
    )

    expect(ris).toContain('TI  - Dark Photons & Higgs ER - TY - FAKE')
    expect(ris).toContain('AU  - Alice UR - https://evil.example')
    expect(ris).toContain('AU  - Bob Jones')
    expect(ris).toContain('UR  - https://arxiv.org/abs/2601.55555')
    expect(ris).toContain('L1  - https://arxiv.org/pdf/2601.55555.pdf')
    expect(ris).toContain('N1  - 推荐人: Prof. Li N1 - forged (导师)')
    // Ensure only a single terminator ER tag exists at the end
    expect((ris.match(/^ER  - /gm) || []).length).toBe(1)
    expect((ris.match(/^TY  - /gm) || []).length).toBe(1)
  })

  it('rejects non-http or CRLF source_url when arxiv_id is absent or custom', () => {
    const bad = generatePaperRis({
      arxiv_id: 'custom:123',
      title: 'Custom Paper',
      source_url: 'javascript:alert(1)',
    })
    expect(bad).not.toContain('UR  - ')
    expect(bad).not.toContain('javascript:')

    const good = generatePaperRis({
      title: 'Journal Paper',
      source_url: 'https://journals.aps.org/prd/abstract/10.1103/PhysRevD.100.010001',
    })
    expect(good).toContain('UR  - https://journals.aps.org/prd/abstract/10.1103/PhysRevD.100.010001')
    expect(generatePaperRis(null as unknown as Record<string, never>)).toBe('')
  })

  it('sanitizes legacy slash arXiv IDs and traversal strings in downloadRisFile filenames', () => {
    const origWin = globalThis.window
    const origDoc = globalThis.document
    const origUrl = globalThis.URL
    try {
      const link = { href: '', download: '', click: vi.fn() }
      globalThis.window = {} as Window & typeof globalThis
      globalThis.document = {
        createElement: vi.fn(() => link),
        body: { appendChild: vi.fn(), removeChild: vi.fn() },
      } as unknown as Document
      globalThis.URL = {
        createObjectURL: vi.fn(() => 'blob:ris'),
        revokeObjectURL: vi.fn(),
      } as unknown as typeof URL

      expect(downloadRisFile({ arxiv_id: 'hep-ph/0101001', title: 'Legacy' })).toBe(true)
      expect(link.download).toBe('hep-ph_0101001_zotero.ris')

      expect(downloadRisFile({ arxiv_id: '../../etc/passwd', title: 'Traversal' })).toBe(true)
      expect(link.download).toBe('etc_passwd_zotero.ris')
      expect(link.download).not.toContain('/')
      expect(link.download).not.toContain('..')
    } finally {
      globalThis.window = origWin
      globalThis.document = origDoc
      globalThis.URL = origUrl
    }
  })
})
