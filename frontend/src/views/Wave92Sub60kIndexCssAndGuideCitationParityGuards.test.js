import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const srcDir = path.resolve(__dirname, '..')

describe('Wave 92 sub-60k global CSS split and ResearchProjectGuide citation parity guards', () => {
  const indexCss = fs.readFileSync(path.join(srcDir, 'index.css'), 'utf8')
  const publicHomeVue = fs.readFileSync(path.join(srcDir, 'views/PublicHomeView.vue'), 'utf8')
  const publicHomeCss = fs.readFileSync(path.join(srcDir, 'styles/publicHomeWorldline.css'), 'utf8')
  const guideVue = fs.readFileSync(path.join(srcDir, 'views/ResearchProjectGuideView.vue'), 'utf8')

  it('moves 35 homepage-only .lab-public rules out of index.css into publicHomeWorldline.css imported by PublicHomeView', () => {
    expect(publicHomeVue).toContain("import '../styles/publicHomeWorldline.css'")
    const movedSelectors = [
      ':root[data-color-scheme="worldline-console"][data-public-page="true"] .lab-public {',
      ':root[data-color-scheme="worldline-console"] .lab-public .research-strip {',
      ':root[data-color-scheme="worldline-console"] .lab-public .research-tabs button {',
      ':root[data-color-scheme="worldline-console"] .lab-public .publications-section {',
      ':root[data-color-scheme="worldline-console"] .lab-public .public-paper {',
      ':root[data-color-scheme="worldline-console"] .lab-public .hub-module-list > span {',
      ':root[data-color-scheme="worldline-console"] .lab-public .public-footer {',
    ]
    for (const sel of movedSelectors) {
      expect(publicHomeCss).toContain(sel)
      expect(indexCss).not.toContain(sel)
    }
    expect(indexCss).toContain(':root[data-color-scheme="worldline-console"] .lab-public .physics-resource-card:hover::after')
    expect(indexCss.length).toBeLessThan(55000)
  })

  it('provides alphaXiv and INSPIRE LaTeX (EU) 1-click copy parity on ResearchProjectGuideView anchor papers', () => {
    expect(guideVue).toContain("import { singlePublicationBibtex, singlePublicationLatexEu } from '../utils/publications'")
    expect(guideVue).toContain('function paperAlphaXivUrl(paper)')
    expect(guideVue).toContain('https://www.alphaxiv.org/abs/')
    expect(guideVue).toContain('async function copyAnchorLatexEu(paper)')
    expect(guideVue).toContain('singlePublicationLatexEu(paper)')
    expect(guideVue).toContain('LaTeX (EU)')
    expect(guideVue).toContain('alphaXiv ↗')
  })
})
