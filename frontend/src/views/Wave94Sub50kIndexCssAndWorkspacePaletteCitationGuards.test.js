import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const srcDir = resolve(__dirname, '..')
const read = (rel) => readFileSync(resolve(srcDir, rel), 'utf8')

describe('Wave 94: Sub-50 kB global index.css workbench split & WorkspaceCommandPalette arXiv citation parity', () => {
  it('moves workbench-only markdown, KaTeX, skeleton, dashboard, and unguarded quiet-research rules out of index.css', () => {
    const indexCss = read('index.css')
    const wbCss = read('styles/workbenchCollections.css')
    const qrCss = read('styles/workbenchQuietResearchTheme.css')
    const faVue = read('components/ForecastAtmosphere.vue')
    const qsVue = read('views/QuickShareView.vue')

    expect(indexCss.length).toBeLessThan(46000)

    // Moved workbench-only rules live in lazy workbench stylesheets
    for (const sel of [
      '.markdown-content blockquote',
      '.markdown-content pre',
      '.markdown-content table',
      '.skeleton-list {',
      '.forecast-topline',
      '.next-meeting',
      '.sliding-segmented::-webkit-scrollbar',
      '.app-shell .share-card',
    ]) {
      expect(wbCss).toContain(sel)
      expect(indexCss).not.toContain(sel)
    }

    // Custom background media styling lives in lazy ForecastAtmosphere.vue
    expect(faVue).toContain('.custom-bg-media')
    expect(indexCss).not.toContain('.custom-bg-media')

    // QuickShareView loads workbenchCollections.css for standalone /quick-share rendering
    expect(qsVue).toContain("import '../styles/workbenchCollections.css'")

    // Unguarded quiet-research collapsed-sidebar rules live in lazy workbenchQuietResearchTheme.css
    for (const sel of [
      ':root[data-color-scheme="quiet-research"] .forecast-sidebar.is-collapsed .sidebar-top',
      ':root[data-color-scheme="quiet-research"] .forecast-sidebar.is-collapsed .sidebar-links',
      ':root[data-color-scheme="quiet-research"] .forecast-sidebar.is-floating {',
    ]) {
      expect(qrCss).toContain(sel)
      expect(indexCss).not.toContain(sel)
    }

    // Critical public & test-guarded rules remain in index.css
    expect(indexCss).toContain('.segmented {')
    expect(indexCss).toContain('.katex-display {')
    expect(indexCss).toContain('.forecast-day.today {')
    expect(indexCss).toContain('.atmosphere-shade {')
    expect(indexCss).toContain(':root[data-color-scheme="worldline-console"][data-bg-style="paper"]')
    expect(indexCss).toContain(':root[data-color-scheme="quiet-research"]')
  })

  it('adds 1-click BibTeX, LaTeX (EU), and alphaXiv quick-actions plus WAI-ARIA combobox semantics to WorkspaceCommandPalette', () => {
    const palette = read('components/WorkspaceCommandPalette.vue')

    expect(palette).toContain("extractCommandArxivId")
    expect(palette).toContain("import('../utils/hepUnits')")
    expect(palette).toContain('buildArxivBibtexStub')
    expect(palette).toContain('buildArxivLatexEuStub')
    expect(palette).toContain('ws-palette-arxiv-bar')
    expect(palette).toContain('LaTeX (EU)')
    expect(palette).toContain('alphaXiv ↗')
    expect(palette).toContain('https://www.alphaxiv.org/abs/')
    expect(palette).toContain('clearTimeout(copiedArxivTimer)')

    // WAI-ARIA 1.2 combobox parity
    expect(palette).toContain('role="combobox"')
    expect(palette).toContain('aria-controls="ws-palette-listbox"')
    expect(palette).toContain(':aria-activedescendant="activeOptionId"')
    expect(palette).toContain('id="ws-palette-listbox"')
    expect(palette).toContain(':id="`ws-palette-option-${idx}`"')
  })
})
