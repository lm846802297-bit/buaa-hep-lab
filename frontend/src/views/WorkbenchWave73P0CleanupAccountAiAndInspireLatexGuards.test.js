import { describe, it, expect, beforeEach, vi } from 'vitest'
import fs from 'fs'
import path from 'path'
import { parse, compileScript } from '@vue/compiler-sfc'
import {
  singlePublicationLatexEu,
  singlePublicationLatexUs,
  publicationLatexEu,
  publicationLatexUs,
} from '../utils/publications'
import { hydratePublicPublication } from '../content/publicationHydrate'
import { publicSubpageI18n } from '../content/publicSubpageI18n'

const frontendRoot = path.resolve(__dirname, '../..')

function readFile(rel) {
  return fs.readFileSync(path.join(frontendRoot, rel), 'utf8')
}

describe('Wave 73 P0: dead-code purge, AccountView BYOK AI recovery, and INSPIRE LaTeX (EU/US) export', () => {
  it('removes dead orphaned components and obsolete static wallpaper', () => {
    const removed = [
      'src/components/ArxivPaperCopilot.vue',
      'src/components/ModelSelectPopover.vue',
      'src/components/CosmicBackground.vue',
      'src/components/bits/AnimatedContent.vue',
      'src/components/LatexText.vue',
      'public/assets/forecast/clouds.jpg',
    ]
    for (const rel of removed) {
      expect(fs.existsSync(path.join(frontendRoot, rel)), `${rel} should be removed`).toBe(false)
    }
  })

  it('recovers BYOK AI config in AccountView via lazy AccountAiConfigSection while keeping AssistantView pure web-only', () => {
    const accountSrc = readFile('src/views/AccountView.vue')
    expect(accountSrc).toContain("defineAsyncComponent(() => import('../components/AccountAiConfigSection.vue'))")
    expect(accountSrc).toContain('<AccountAiConfigSection />')

    const sectionSrc = readFile('src/components/AccountAiConfigSection.vue')
    const parsed = parse(sectionSrc)
    const compiled = compileScript(parsed.descriptor, { id: 'test-account-ai-config' })
    expect(compiled.bindings).toBeTruthy()
    expect(sectionSrc).toContain("await import('../services/aiService')")
    expect(sectionSrc).not.toMatch(/^import\s+.*from\s+['"]\.\.\/services\/aiService['"]/m)
    expect(sectionSrc).toContain('saveAiConfig(')
    expect(sectionSrc).toContain('setAiConnectivityPassed(')
    expect(sectionSrc).toContain('handleClearAiConfig')

    const assistantSrc = readFile('src/views/AssistantView.vue')
    expect(assistantSrc).not.toContain('aiService')
    expect(assistantSrc).not.toContain('apiKey')
  })

  it('formats INSPIRE-HEP LaTeX (EU & US) accurately, preserves open-science links, and maintains ZH/EN i18n parity', () => {
    const paper = hydratePublicPublication({
      id: '2508.13276',
      year: '2025',
      category: 'dark',
      tags: ['Dark Matter'],
      title: 'Probing Purely Inelastic Scalar Dark Matter',
      authors: ['Jinhui Guo', 'Jia Liu', 'Chenhao Peng', 'Xiao-Ping Wang'],
      journal: 'Phys.Rev.D 112 (2025) 115014',
      doi: '10.1103/9myr-9xx5',
      summary: '摘要',
      code_url: 'https://github.com/example/inelastic-dm',
      hepdata_url: 'https://www.hepdata.net/record/ins2962219',
    })

    expect(paper.code_url).toBe('https://github.com/example/inelastic-dm')
    expect(paper.hepdata_url).toBe('https://www.hepdata.net/record/ins2962219')
    expect(paper.slides_url).toBeUndefined()

    const eu = singlePublicationLatexEu(paper)
    expect(eu).toContain('%\\cite{Guo:2025_250813276}')
    expect(eu).toContain('\\bibitem{Guo:2025_250813276}')
    expect(eu).toContain('J.~Guo, J.~Liu, C.~Peng and X.-P.~Wang,')
    expect(eu).toContain('Phys.Rev.D \\textbf{112} (2025) 115014')
    expect(eu).toContain('doi:10.1103/9myr-9xx5')
    expect(eu).toContain('[arXiv:2508.13276 [hep-ph]].')

    const us = singlePublicationLatexUs(paper)
    expect(us).toContain('Phys.Rev.D \\textbf{112}, 115014 (2025)')

    const manyAuthorsPaper = {
      ...paper,
      id: '2509.23925',
      authors: ['Qi Bi', 'Jinhui Guo', 'Jian Liao', 'Jia Liu', 'Xiao-Ping Wang'],
    }
    const euMany = singlePublicationLatexEu(manyAuthorsPaper)
    expect(euMany).toContain('Q.~Bi \\textit{et al.},')

    const batchEu = publicationLatexEu([paper, manyAuthorsPaper])
    expect(batchEu).toContain('Guo:2025_250813276')
    expect(batchEu).toContain('Bi:2025_250923925')
    expect(publicationLatexUs([paper])).toContain('115014 (2025)')

    // PublicationsView exposes batch & per-card INSPIRE LaTeX + 3-tab preview + safe https open-science badges
    const pvSrc = readFile('src/views/PublicationsView.vue')
    expect(pvSrc).toContain('downloadLatexEu')
    expect(pvSrc).toContain('copyFilteredLatexEu')
    expect(pvSrc).toContain('copyLatexEu')
    expect(pvSrc).toContain('previewCitationFormat')
    expect(pvSrc).toContain('safeHttpsUrl(paper.code_url)')
    expect(pvSrc).toContain('safeHttpsUrl(paper.hepdata_url)')

    // Strict ZH/EN key parity in publicationsPage
    const zhKeys = Object.keys(publicSubpageI18n.zh.publicationsPage).sort()
    const enKeys = Object.keys(publicSubpageI18n.en.publicationsPage).sort()
    expect(zhKeys).toEqual(enKeys)
  })
})
