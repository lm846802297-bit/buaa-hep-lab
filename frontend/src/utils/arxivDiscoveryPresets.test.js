import { describe, expect, it } from 'vitest'
import {
  ARXIV_DIRECTION_PRESETS,
  ARXIV_COMMON_CATEGORIES,
  DEFAULT_ARXIV_INTERESTS,
  DEMO_DISCOVERY_CANDIDATES,
  ARXIV_INTERESTS_PROFILE_SCHEMA,
  ARXIV_DISCOVERY_SAVED_KEY,
  MAX_SAVED_DISCOVERY_PAPERS,
  resolveEffectiveCategories,
  scoreDiscoveryPaper,
  buildArxivBibtex,
  buildArxivBibtexCollection,
  matchesDiscoveryTagFilter,
  isWithinRecencyWindow,
  buildInspireSearchUrl,
  buildArxivHtmlUrl,
  buildAlphaXivUrl,
  buildArxivRis,
  buildArxivRisCollection,
  buildArxivIdsList,
  buildArxivMarkdownDigest,
  highlightMatchedTermsHtml,
  serializeArxivInterestsProfile,
  parseArxivInterestsProfile,
  loadSavedDiscoveryIds,
  saveSavedDiscoveryIds,
  toggleSavedDiscoveryId,
  batchSaveDiscoveryIds,
  batchRemoveSavedDiscoveryIds,
  clearSavedDiscoveryIds,
  buildArxivLatexEu,
  buildArxivLatexEuCollection,
} from './arxivDiscoveryPresets.js'

function createMemStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

describe('arxivDiscoveryPresets', () => {
  it('resolves categories and scores papers against presets, keywords, and exclusions', () => {
    expect(ARXIV_DIRECTION_PRESETS.length).toBeGreaterThan(0)
    expect(ARXIV_COMMON_CATEGORIES.length).toBeGreaterThan(0)
    expect(DEFAULT_ARXIV_INTERESTS.directions.length).toBeGreaterThan(0)

    const firstDirId = ARXIV_DIRECTION_PRESETS[0].id
    const cats = resolveEffectiveCategories({ directions: [firstDirId, 'unknown'], categories: ['hep-ph', 'hep-th'] })
    expect(cats).toContain('hep-ph')
    expect(cats).toContain('hep-th')

    const candidate = DEMO_DISCOVERY_CANDIDATES[0]
    const scored = scoreDiscoveryPaper(candidate, {
      directions: DEFAULT_ARXIV_INTERESTS.directions,
      categories: ['hep-ph'],
      keywords: ['dark'],
      exclude_keywords: ['definitely-absent-keyword'],
    })
    expect(scored.match_score).toBeGreaterThan(0)
    expect(matchesDiscoveryTagFilter(scored, '')).toBe(true)

    const excluded = scoreDiscoveryPaper(
      { ...candidate, title: 'Axion dark matter', abstract: 'forbidden-word study' },
      { directions: [firstDirId], exclude_keywords: ['forbidden-word'] },
    )
    expect(excluded).toBeNull()
  })

  it('rejects control chars and non-canonical IDs in URL builders and scrubs unsafe URLs in RIS/Markdown', () => {
    expect(buildInspireSearchUrl('arXiv:2501.12345v2')).toBe(
      'https://inspirehep.net/literature?q=eprint%3A2501.12345',
    )
    expect(buildArxivHtmlUrl('2501.12345v1')).toBe('https://arxiv.org/html/2501.12345')
    expect(buildAlphaXivUrl('hep-ph/0601001')).toBe('https://www.alphaxiv.org/abs/hep-ph/0601001')

    expect(buildInspireSearchUrl('2501.12345\r\nX-Injected')).toBe('')
    expect(buildArxivHtmlUrl('2501.12345\n')).toBe('')
    expect(buildAlphaXivUrl('2501.12345\u0000')).toBe('')
    expect(buildArxivHtmlUrl('doi:10.1000/test')).toBe('')
    expect(buildAlphaXivUrl('not-an-arxiv-id')).toBe('')

    const unsafePaper = {
      arxiv_id: '2501.12345v2',
      title: 'Dark Matter\r\nTY  - INJECTED',
      authors: ['Alice\nSmith'],
      published_date: '2026-04-10',
      source_url: 'javascript:alert(1)',
      pdf_url: 'data:text/html,<script>alert(1)</script>',
      abstract: 'Line1\r\nER  - forged',
      primary_category: 'hep-ph',
      categories: ['hep-ph'],
    }
    const ris = buildArxivRis(unsafePaper)
    expect(ris).not.toContain('javascript:')
    expect(ris).not.toContain('data:text/html')
    expect(ris).toContain('UR  - https://arxiv.org/abs/2501.12345')
    expect(ris).toContain('L1  - https://arxiv.org/pdf/2501.12345.pdf')
    expect(ris).toContain('TI  - Dark Matter TY - INJECTED')
    expect(ris).not.toMatch(/\nTY  - INJECTED/)

    expect(buildArxivRisCollection([unsafePaper])).toContain('ER  - ')
    expect(buildArxivIdsList([unsafePaper, { arxiv_id: 'doi:10.1/x' }])).toBe('arXiv:2501.12345')

    const md = buildArxivMarkdownDigest([unsafePaper], { heading: 'Digest\n# Injected' })
    expect(md).toContain('# Digest # Injected')
    expect(md).not.toContain('javascript:')
    expect(md).not.toContain('data:text/html')
    expect(md).toContain('https://arxiv.org/abs/2501.12345')
  })

  it('validates recency windows, highlights HTML outside math/tags, and exports BibTeX/LaTeX', () => {
    const ref = Date.UTC(2026, 3, 20)
    expect(isWithinRecencyWindow('2026-04-15', 7, ref)).toBe(true)
    expect(isWithinRecencyWindow('2026-03-01', 7, ref)).toBe(false)
    expect(isWithinRecencyWindow('', 7, ref)).toBe(false)
    expect(isWithinRecencyWindow('2026-01-01', 0, ref)).toBe(true)

    const html = '<p>Search for DM &amp; dark matter <span class="katex">DM</span></p>'
    const highlighted = highlightMatchedTermsHtml(html, ['dark matter', 'DM'])
    expect(highlighted).toContain('<mark class="discovery-hit">DM</mark>')
    expect(highlighted).toContain('<mark class="discovery-hit">dark matter</mark>')
    expect(highlighted).toContain('<span class="katex">DM</span>')

    const p = DEMO_DISCOVERY_CANDIDATES[0]
    expect(buildArxivBibtex(p)).toContain('@article{')
    expect(buildArxivBibtexCollection([p])).toContain('@article{')
    expect(buildArxivLatexEu(p)).toContain('\\cite{')
    expect(buildArxivLatexEuCollection([p])).toContain('\\cite{')
  })

  it('serializes/parses interest profiles and manages saved discovery IDs with control-char rejection', () => {
    const json = serializeArxivInterestsProfile({
      directions: [ARXIV_DIRECTION_PRESETS[0].id, 'invalid-dir'],
      categories: ['hep-ph'],
      keywords: ['axion'],
      exclude_keywords: ['lattice'],
      max_results: 20,
    })
    const parsedObj = JSON.parse(json)
    expect(parsedObj.schema).toBe(ARXIV_INTERESTS_PROFILE_SCHEMA)
    expect(parsedObj.directions).toEqual([ARXIV_DIRECTION_PRESETS[0].id])

    const parsed = parseArxivInterestsProfile(json)
    expect(parsed.ok).toBe(true)
    expect(parsed.profile.max_results).toBe(20)
    expect(parseArxivInterestsProfile('not json').ok).toBe(false)
    expect(parseArxivInterestsProfile('[]').ok).toBe(false)
    expect(parseArxivInterestsProfile('{}').ok).toBe(false)

    const store = createMemStorage()
    const saved = saveSavedDiscoveryIds(['arXiv:2501.12345v2', '2501.12345\n', 'bad', '2501.12345'], store)
    expect(saved).toEqual(['2501.12345'])
    expect(loadSavedDiscoveryIds(store)).toEqual(['2501.12345'])

    const t1 = toggleSavedDiscoveryId(saved, '2502.54321', store)
    expect(t1.saved).toBe(true)
    expect(t1.ids).toEqual(['2502.54321', '2501.12345'])

    const t2 = toggleSavedDiscoveryId(t1.ids, '2502.54321', store)
    expect(t2.saved).toBe(false)
    expect(t2.ids).toEqual(['2501.12345'])

    const bAdd = batchSaveDiscoveryIds(t2.ids, ['2503.00001', '2501.12345', '2503.00002\r'], store)
    expect(bAdd.addedCount).toBe(1)
    expect(bAdd.ids).toEqual(['2503.00001', '2501.12345'])

    const bRem = batchRemoveSavedDiscoveryIds(bAdd.ids, ['2501.12345'], store)
    expect(bRem.removedCount).toBe(1)
    expect(bRem.ids).toEqual(['2503.00001'])

    expect(clearSavedDiscoveryIds(store)).toEqual([])
    expect(store.getItem(ARXIV_DISCOVERY_SAVED_KEY)).toBeNull()
    expect(MAX_SAVED_DISCOVERY_PAPERS).toBe(200)
  })
})
