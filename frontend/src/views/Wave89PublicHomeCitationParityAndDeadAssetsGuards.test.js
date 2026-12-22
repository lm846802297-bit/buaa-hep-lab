import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const repoRoot = resolve(process.cwd(), '..')
const publicHomeSrc = readFileSync(
  resolve(process.cwd(), 'src/views/PublicHomeView.vue'),
  'utf8',
)

describe('Wave 89: PublicHomeView citation parity and dead public asset removal guards', () => {
  it('exposes alphaXiv link, 1-click INSPIRE LaTeX (EU) copy, and batch LaTeX (EU) export on the public homepage', () => {
    expect(publicHomeSrc).toContain('function paperAlphaXivUrl(paper)')
    expect(publicHomeSrc).toContain('https://www.alphaxiv.org/abs/${id}')
    expect(publicHomeSrc).toContain('mod.singlePublicationLatexEu(paper)')
    expect(publicHomeSrc).toContain("const copyLatexEu = (paper) => copyPaperField(paper, 'latexEu')")
    expect(publicHomeSrc).toContain('async function downloadLatexEu()')
    expect(publicHomeSrc).toContain('buaa-hep-selected-inspire-eu.tex')
    expect(publicHomeSrc).toContain('alphaXiv ↗')
    expect(publicHomeSrc).toContain('Export LaTeX (EU)')
    expect(publicHomeSrc).toContain('导出 LaTeX (EU)')
    expect(publicHomeSrc).toContain('Copy LaTeX')
    expect(publicHomeSrc).toContain('复制 LaTeX')
  })

  it('keeps ../utils/publications dynamically imported in PublicHomeView so initial homepage payload does not grow', () => {
    expect(publicHomeSrc).not.toMatch(/^import\s+.*from\s+['"]\.\.\/utils\/publications['"]/m)
    expect(publicHomeSrc).toContain("await import('../utils/publications')")
  })

  it('removes confirmed zero-reference unused static files in frontend/public while retaining active zotero icon', () => {
    const removedAssets = [
      'frontend/public/setup-demo.html',
      'frontend/public/web_icon/bot-message-square.svg',
      'frontend/public/web_icon/pdf.svg',
      'frontend/public/web_icon/redo.svg',
      'frontend/public/web_icon/schedule.svg',
      'frontend/public/web_icon/translation.svg',
    ]
    for (const rel of removedAssets) {
      expect(existsSync(resolve(repoRoot, rel)), `${rel} should remain removed`).toBe(false)
    }
    expect(existsSync(resolve(repoRoot, 'frontend/public/web_icon/zotero-color.svg'))).toBe(true)
  })
})
