import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'
import {
  buildAlphaXivUrl,
  buildArxivRis,
  buildArxivRisCollection,
  buildArxivMarkdownDigest,
} from '../utils/arxivDiscoveryPresets'
import {
  deduplicateTalks,
  computeUpcomingConferences,
  formatHomeConfDateValue,
  getHomeConfDeadlineBadgeValue,
} from '../utils/homeConferences'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../../..')
const readText = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8')

describe('Wave 58: alphaXiv/RIS discovery exports, mailbox LIKE & arXiv 502 hardening, and sub-110 KB workbench split guards', () => {
  it('builds validated alphaXiv URLs, RIS citations, and enriched Markdown digests', () => {
    expect(buildAlphaXivUrl('2602.04118v2')).toBe('https://www.alphaxiv.org/abs/2602.04118')
    expect(buildAlphaXivUrl('hep-ph/0601001v1')).toBe('https://www.alphaxiv.org/abs/hep-ph/0601001')
    expect(buildAlphaXivUrl('doi:10.1103/PhysRevD.100.015001')).toBe('')
    expect(buildAlphaXivUrl('not-valid')).toBe('')

    const paper = {
      arxiv_id: '2602.04118',
      title: 'Dark Photon Haloscope Projections',
      authors: ['Alice Lin', 'Bob Zhang'],
      published_date: '2026-09-19',
      primary_category: 'hep-ph',
      categories: ['hep-ph', 'astro-ph.CO'],
      matched_directions: ['暗物质物理'],
      matched_keywords: ['dark photon'],
      abstract: 'Sensitivity projections across 1-40 GHz.',
      match_score: 94,
    }
    const ris = buildArxivRis(paper)
    expect(ris).toContain('TY  - JOUR')
    expect(ris).toContain('TI  - Dark Photon Haloscope Projections')
    expect(ris).toContain('AU  - Alice Lin')
    expect(ris).toContain('AU  - Bob Zhang')
    expect(ris).toContain('DA  - 2026/09/19')
    expect(ris).toContain('N1  - arXiv:2602.04118')
    expect(ris).toContain('UR  - https://arxiv.org/abs/2602.04118')
    expect(ris).toContain('ER  - ')

    const collection = buildArxivRisCollection([paper, { arxiv_id: '2602.04082', title: 'EWPT GW' }])
    expect(collection.match(/ER {2}- /g)?.length).toBe(2)
    expect(buildArxivRisCollection([])).toBe('')

    const md = buildArxivMarkdownDigest([paper])
    expect(md).toContain('[HTML](https://arxiv.org/html/2602.04118)')
    expect(md).toContain('[alphaXiv](https://www.alphaxiv.org/abs/2602.04118)')
  })

  it('wires alphaXiv links, RIS export buttons, and full unmount timer cleanup in ArxivDiscoveryPanel', () => {
    const src = readText('frontend/src/components/ArxivDiscoveryPanel.vue')
    expect(src).toContain('buildAlphaXivUrl(paper.arxiv_id)')
    expect(src).toContain('buildArxivRisCollection')
    expect(src).toContain('handleExportAllRis')
    expect(src).toContain('handleExportSelectedRis')
    expect(src).toContain('导出 .ris')
    expect(src).toContain('导出选中 .ris')

    const unmountSection = src.slice(src.indexOf('onBeforeUnmount(() => {'))
    expect(unmountSection).toContain('clearTimeout(copiedSelectedIdsTimer)')
    expect(unmountSection).toContain('clearTimeout(copiedSelectedBibtexTimer)')

    const digestFnStart = src.indexOf('async function handleCopySelectedDigest()')
    const digestFnEnd = src.indexOf('function handleDownloadSelectedMarkdownDigest()')
    const digestFn = src.slice(digestFnStart, digestFnEnd)
    expect(digestFn).not.toContain('copiedSelectedIdsTimer')
    expect(digestFn).not.toContain('copiedSelectedBibtexTimer')
  })

  it('escapes LIKE patterns in mailbox orphan cleanup and redacts raw 502 error messages in arxiv routes', () => {
    const mb = readText('frontend/functions/api/routes/mailbox.ts')
    expect(mb).toContain('escapeLikePattern')
    expect(mb).toContain('const fileLike = `%${escapeLikePattern(fileId)}%`')
    const escMatches = mb.match(/LIKE \? ESCAPE '\\\\'/g) || []
    expect(escMatches.length).toBeGreaterThanOrEqual(8)

    const ax = readText('frontend/functions/api/routes/arxiv.ts')
    expect(ax).not.toContain("err?.message || '获取个性化 arXiv 推荐失败，请稍后重试'")
    expect(ax).not.toContain("e.message || 'Failed to fetch markdown'")
    expect(ax).not.toContain("e.message || 'Failed to fetch PDF'")
  })

  it('lazy-splits HomeWeekSection, HomeClassicRightCards, HomeEditModeBarActions, homeConferences, homeGridCloudSync, and publicHeadMeta cleanly', () => {
    const home = readText('frontend/src/views/HomeView.vue')
    expect(home).toContain("defineAsyncComponent(() => import('../components/HomeWeekSection.vue'))")
    expect(home).toContain("defineAsyncComponent(() => import('../components/HomeClassicRightCards.vue'))")
    expect(home).toContain("defineAsyncComponent(() => import('../components/HomeEditModeBarActions.vue'))")
    expect(home).toContain("import('../utils/homeConferences')")

    const router = readText('frontend/src/router/index.js')
    expect(router).toContain("import('../utils/publicHeadMeta')")
    expect(router).not.toMatch(/^import .*publicHeadMeta/m)

    const gridState = readText('frontend/src/composables/homeGridState.js')
    expect(gridState).toContain("import('./homeGridCloudSync')")

    const app = readText('frontend/src/App.vue')
    expect(app).toContain("import('./utils/tutorialEligibility')")

    // Verify conference priority helper parity
    const talks = [
      { id: 1, event_type: 'conference', title: 'Conf A', date: '2026-10-20', end_date: '2026-10-22', abstract_deadline: '2026-10-05' },
      { id: 2, event_type: 'conference', title: 'Conf B', date: '2026-10-12', end_date: '2026-10-14' },
    ]
    const dedup = deduplicateTalks(talks)
    const upcoming = computeUpcomingConferences(dedup, '2026-10-01')
    expect(upcoming.map((c) => c.id)).toEqual([1, 2])
    expect(formatHomeConfDateValue(upcoming[0], '2026-10-01')).toBe('10.20 - 22')
    expect(getHomeConfDeadlineBadgeValue(upcoming[0], '2026-10-01')?.isUrgent).toBe(true)

    for (const rel of [
      'frontend/src/components/HomeWeekSection.vue',
      'frontend/src/components/HomeClassicRightCards.vue',
      'frontend/src/components/HomeEditModeBarActions.vue',
    ]) {
      const sfc = readText(rel)
      const parsed = parse(sfc)
      expect(parsed.errors, `${rel} SFC parse errors`).toHaveLength(0)
      const script = compileScript(parsed.descriptor, { id: rel })
      const tmpl = compileTemplate({
        source: parsed.descriptor.template.content,
        filename: rel,
        id: rel,
        compilerOptions: { bindingMetadata: script.bindings },
      })
      expect(tmpl.errors, `${rel} template compile errors`).toHaveLength(0)
    }
  })
})
