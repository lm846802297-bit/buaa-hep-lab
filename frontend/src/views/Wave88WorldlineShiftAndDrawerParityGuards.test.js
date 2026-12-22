import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Wave 88: lazy worldline-shift & workbench-collections CSS splits + HepUtilityDrawer/ToolsView arXiv parity', () => {
  const indexCss = readFileSync(resolve(__dirname, '../index.css'), 'utf-8')
  const shiftCss = readFileSync(resolve(__dirname, '../styles/worldlineShiftOverlay.css'), 'utf-8')
  const wbCss = readFileSync(resolve(__dirname, '../styles/workbenchCollections.css'), 'utf-8')
  const worldlineEffects = readFileSync(resolve(__dirname, '../components/WorldlineEffects.vue'), 'utf-8')
  const navbarVue = readFileSync(resolve(__dirname, '../components/Navbar.vue'), 'utf-8')
  const hepDrawer = readFileSync(resolve(__dirname, '../components/HepUtilityDrawer.vue'), 'utf-8')
  const toolsView = readFileSync(resolve(__dirname, './ToolsView.vue'), 'utf-8')

  it('extracts worldline-shift overlay & keyframes into lazy worldlineShiftOverlay.css loaded only on triggerShift()', () => {
    expect(shiftCss).toContain('.worldline-shift-overlay')
    expect(shiftCss).toContain('@keyframes worldline-shift-flash')
    expect(shiftCss).toContain('@keyframes worldline-glitch-a')
    expect(shiftCss).toContain('@keyframes worldline-wave-ring')
    expect(indexCss).not.toContain('.worldline-shift-overlay')
    expect(indexCss).not.toContain('@keyframes worldline-shift-flash')
    expect(indexCss).not.toContain('@keyframes worldline-wave-ring')
    expect(worldlineEffects).toContain("import('../styles/worldlineShiftOverlay.css')")
  })

  it('moves workbench-only collection/account/feedback styles into workbenchCollections.css imported by async Navbar.vue while keeping KaTeX & Markdown in index.css', () => {
    expect(wbCss).toContain('.personal-page')
    expect(wbCss).toContain('.collection-grid')
    expect(wbCss).toContain('.feedback-card')
    expect(wbCss).toContain('.secondary-quick-links')
    expect(indexCss).not.toContain('.collection-grid')
    expect(indexCss).not.toContain('.feedback-card')
    expect(indexCss).toContain('.katex-display')
    expect(indexCss).toContain('.markdown-content')
    expect(navbarVue).toContain("import '../styles/workbenchCollections.css'")
  })

  it('provides full alphaXiv, INSPIRE LaTeX (EU), and Markdown summary parity in HepUtilityDrawer and ToolsView arXiv tabs', () => {
    expect(hepDrawer).toContain('parsedArxiv.alphaXivUrl')
    expect(hepDrawer).toContain('alphaXiv ↗')
    expect(hepDrawer).toContain('copyLatexStub')
    expect(hepDrawer).toContain('复制 INSPIRE LaTeX (EU)')
    expect(hepDrawer).toContain('parsedArxiv.value.inspireLatexStub')
    expect(hepDrawer).toContain("activeTab.value === 'arxiv' && parsedArxiv.value")
    expect(hepDrawer).toContain('clearTimeout(copiedLatexTimer)')
    expect(toolsView).toContain('- alphaXiv: ${parsedArxiv.value.alphaXivUrl}')
  })
})
