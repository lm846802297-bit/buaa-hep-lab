import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildArxivLatexEu, buildArxivLatexEuCollection } from '../utils/arxivDiscoveryPresets'

function readSrc(rel) {
  return readFileSync(resolve(process.cwd(), 'src', rel), 'utf-8')
}

describe('Wave 81: PublicHomeView dead CSS purge, lazy HepPhysicsPlot, and ArxivDiscoveryPanel INSPIRE LaTeX (EU)', () => {
  it('purges unreachable legacy hero-visual mode CSS from PublicHomeView while preserving Worldline theme rules', () => {
    const phv = readSrc('views/PublicHomeView.vue')
    expect(phv).not.toContain('.hero-visual-blueprint')
    expect(phv).not.toContain('.hero-visual-photo')
    expect(phv).not.toContain('.hero-visual-terminal')
    expect(phv).not.toContain('.hero-visual-controls')
    expect(phv).toContain('.lab-public.worldline-theme')
    expect(phv).toContain('.recent-milestones-strip')
  })

  it('lazy-loads HepPhysicsPlot via defineAsyncComponent in ToolsView and ResearchProjectGuideView', () => {
    for (const rel of ['views/ToolsView.vue', 'views/ResearchProjectGuideView.vue']) {
      const src = readSrc(rel)
      expect(src).not.toContain("import HepPhysicsPlot from '../components/HepPhysicsPlot.vue'")
      expect(src).toContain("const HepPhysicsPlot = defineAsyncComponent(() => import('../components/HepPhysicsPlot.vue'))")
    }
  })

  it('formats INSPIRE-HEP LaTeX (EU) references for single and batched discovery papers and cleans up timers', () => {
    expect(buildArxivLatexEu(null)).toBe('')
    expect(buildArxivLatexEuCollection([])).toBe('')
    const sample = {
      arxiv_id: '2602.04123',
      title: 'Dark Sector Portal Benchmarks at Future Colliders',
      authors: ['X.-P. Wang', 'J. Liu'],
      published_date: '2026-02-10',
      primary_category: 'hep-ph',
    }
    const single = buildArxivLatexEu(sample)
    expect(single).toContain('\\bibitem{')
    expect(single).toContain('arXiv:2602.04123')
    expect(single).toContain('hep-ph')

    const batch = buildArxivLatexEuCollection([sample])
    expect(batch).toContain('arXiv:2602.04123')

    const panel = readSrc('components/ArxivDiscoveryPanel.vue')
    expect(panel).toContain('handleCopyLatexEu')
    expect(panel).toContain('handleCopySelectedLatexEu')
    expect(panel).toContain('handleExportSelectedLatexEu')
    expect(panel).toContain('clearTimeout(copiedLatexTimer)')
    expect(panel).toContain('clearTimeout(copiedSelectedLatexTimer)')
  })
})
