import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { buildPublicSearchCorpus } from '../utils/publicSearch'
import { extractCommandArxivId } from '../utils/commandPaletteResolver'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const frontendDir = path.resolve(__dirname, '../..')
const srcDir = path.resolve(__dirname, '..')

describe('Wave 93 public search citation quick-actions, alphaXiv resolver, and BibTeX edge headers guards', () => {
  it('attaches verified paper objects to publication entries in buildPublicSearchCorpus', () => {
    const corpus = buildPublicSearchCorpus('zh')
    const pubs = corpus.filter((item) => item.group === 'publication')
    expect(pubs.length).toBeGreaterThanOrEqual(29)
    for (const item of pubs.slice(0, 10)) {
      expect(item.paper).toBeTruthy()
      expect(item.paper.id).toBeTruthy()
      expect(item.paper.title).toBe(item.title)
    }
  })

  it('wires lazy BibTeX, INSPIRE LaTeX (EU), and alphaXiv quick-actions into PublicSearchModal results and arXiv resolver', () => {
    const psm = fs.readFileSync(path.join(srcDir, 'components/PublicSearchModal.vue'), 'utf8')
    expect(psm).toContain('async function copySearchPaperCitation(paper, format)')
    expect(psm).toContain("await import('../utils/publications')")
    expect(psm).toContain('singlePublicationLatexEu(paper)')
    expect(psm).toContain('singlePublicationBibtex(paper)')
    expect(psm).toContain('async function copyDetectedArxivStub(format)')
    expect(psm).toContain("await import('../utils/hepUnits')")
    expect(psm).toContain('class="public-search-item-actions"')
    expect(psm).toContain('class="public-search-quick-btn"')
    expect(psm).toContain('clearTimeout(copiedActionTimer)')
  })

  it('extracts both modern and legacy arXiv identifiers from alphaXiv URLs', () => {
    expect(extractCommandArxivId('https://www.alphaxiv.org/abs/2405.12345v2')).toBe('2405.12345')
    expect(extractCommandArxivId('https://www.alphaxiv.org/overview/2501.00421')).toBe('2501.00421')
    expect(extractCommandArxivId('https://www.alphaxiv.org/abs/hep-ph/0601234')).toBe('hep-ph/0601234')
  })

  it('declares explicit MIME and Cache-Control headers for /publications.bib and /robots.txt in _headers', () => {
    const headers = fs.readFileSync(path.join(frontendDir, 'public/_headers'), 'utf8')
    expect(headers).toContain('/publications.bib\n  Content-Type: application/x-bibtex; charset=utf-8\n  Cache-Control: public, max-age=1800')
    expect(headers).toContain('/robots.txt\n  Content-Type: text/plain; charset=utf-8\n  Cache-Control: public, max-age=3600')
  })
})
