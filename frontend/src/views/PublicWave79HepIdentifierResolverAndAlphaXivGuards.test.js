import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { parseArxivInput } from '../utils/hepUnits'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const readSrc = (rel) => fs.readFileSync(path.resolve(__dirname, '..', rel), 'utf8')

describe('Wave 79: Public HEP Identifier Resolver, /tools arXiv Deep-Link & alphaXiv Links', () => {
  describe('parseArxivInput alphaXiv and INSPIRE LaTeX extensions', () => {
    it('parses modern, legacy, and alphaXiv URLs with alphaXivUrl and inspireLatexStub', () => {
      const modern = parseArxivInput('https://www.alphaxiv.org/abs/2405.12345v2')
      expect(modern).toBeTruthy()
      expect(modern.id).toBe('2405.12345v2')
      expect(modern.baseId).toBe('2405.12345')
      expect(modern.alphaXivUrl).toBe('https://www.alphaxiv.org/abs/2405.12345')
      expect(modern.inspireLatexStub).toContain('%\\cite{arxiv_2405_12345}')
      expect(modern.inspireLatexStub).toContain('\\bibitem{arxiv_2405_12345}')
      expect(modern.inspireLatexStub).toContain('[arXiv:2405.12345 [hep-ph]].')

      const legacy = parseArxivInput('arXiv:hep-ph/0501234v1')
      expect(legacy).toBeTruthy()
      expect(legacy.baseId).toBe('hep-ph/0501234')
      expect(legacy.alphaXivUrl).toBe('https://www.alphaxiv.org/abs/hep-ph/0501234')
      expect(legacy.inspireLatexStub).toContain('[arXiv:hep-ph/0501234 [hep-ph]].')
    })
  })

  it('wires bilingual arXiv/DOI direct resolver and INSPIRE/arXiv fallback into PublicSearchModal', () => {
    const psm = readSrc('components/PublicSearchModal.vue')
    expect(psm).toContain("import { extractCommandArxivId, extractCommandDoi } from '../utils/commandPaletteResolver'")
    expect(psm).toContain('public-search-hep-resolver')
    expect(psm).toContain('openDetectedArxivInTools')
    expect(psm).toContain('https://www.alphaxiv.org/abs/')
    expect(psm).toContain('https://inspirehep.net/literature?q=')
    expect(psm).toContain('public-search-external-fallback')
    expect(psm).toContain('Parse in /tools')
    expect(psm).toContain('在 /tools 解析')
  })

  it('supports /tools?tab=arxiv&arxiv=<id> deep-link, alphaXiv link, and INSPIRE LaTeX copy with timer cleanup', () => {
    const tv = readSrc('views/ToolsView.vue')
    expect(tv).toContain("readQueryParam(source, 'arxiv')")
    expect(tv).toContain("params.set('arxiv', parsedNow.id)")
    expect(tv).toContain('parsedArxiv.alphaXivUrl')
    expect(tv).toContain('copyArxivLatexStub')
    expect(tv).toContain('clearTimeout(copiedArxivLatexTimer)')
  })

  it('adds alphaXiv direct link with noopener noreferrer in PublicationsView while preserving preview BibTeX contract', () => {
    const pv = readSrc('views/PublicationsView.vue')
    expect(pv).toContain('https://www.alphaxiv.org/abs/${paper.id}')
    expect(pv).toContain('alphaXiv ↗')
    expect(pv).toContain('class="bibtex-preview-btn"')
  })
})
